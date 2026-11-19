import type { SupabaseClient } from "@supabase/supabase-js";
import { Connection, PublicKey } from "@solana/web3.js";
import { decodePolicy } from "./pool";
import {
  findDrop,
  findPayout,
  type ChainPolicy,
  type ClaimRow,
  type Drop,
  type OpenAttestation,
  type Payout,
} from "./progress";
import { PROGRAM_ID, RPC_URL } from "./solana";

export type PricePoint = { price: number; at: string };

/** One purchase on the dashboard: a policy request, and its policy once the agent accepts it. */
export type Item = {
  key: string;
  title: string;
  url: string;
  store: string;
  purchasePrice: number; // kuruş
  purchasedAt: string;
  status: "pending" | "rejected" | "active" | "paid" | "expired" | "cancelled";
  reason: string | null; // rejection reason
  productId: string | null;
  startsAt: string | null;
  expiresAt: string | null;
  capUsdc: number | null;
  policyPubkey: string | null;
  createTx: string | null;
  prices: PricePoint[]; // since purchase, oldest first
  drop: Drop | null; // a lower price the agent is confirming (active policies)
  payout: Payout | null; // what was paid (paid policies)
};

const PRICE_HISTORY_DAYS = 45;

/** Loads the signed-in user's purchases with their price history. */
export async function loadItems(db: SupabaseClient): Promise<Item[]> {
  const [reqRes, polRes] = await Promise.all([
    db
      .from("policy_requests")
      .select(
        "id, store, product_url, product_hash, order_ref_hash, claimed_price, purchased_at, status, reason, policy_id",
      )
      .order("created_at", { ascending: false }),
    db
      .from("policies")
      .select(
        "id, product_id, store, order_ref_hash, purchase_price, purchased_at, starts_at, expires_at, cap_usdc, status, policy_pubkey, create_tx, products(url, title, product_hash)",
      )
      .order("purchased_at", { ascending: false }),
  ]);
  if (reqRes.error) throw reqRes.error;
  if (polRes.error) throw polRes.error;

  type ProductRef = { url: string; title: string | null; product_hash: string };
  const policies = polRes.data.map((p) => ({
    ...p,
    product: (Array.isArray(p.products) ? p.products[0] : p.products) as ProductRef | null,
  }));
  const policyByOrder = new Map(policies.map((p) => [p.order_ref_hash, p]));

  const items: Item[] = [];
  for (const r of reqRes.data) {
    if (policyByOrder.has(r.order_ref_hash)) continue; // shown from its policy below
    items.push({
      key: r.id,
      title: "",
      url: r.product_url,
      store: r.store,
      purchasePrice: r.claimed_price,
      purchasedAt: r.purchased_at,
      status: r.status === "rejected" ? "rejected" : "pending",
      reason: r.reason,
      productId: null,
      startsAt: null,
      expiresAt: null,
      capUsdc: null,
      policyPubkey: null,
      createTx: null,
      prices: [],
      drop: null,
      payout: null,
    });
  }
  for (const p of policies) {
    items.push({
      key: p.id,
      title: p.product?.title ?? "",
      url: p.product?.url ?? "",
      store: p.store,
      purchasePrice: p.purchase_price,
      purchasedAt: p.purchased_at,
      status: p.status,
      reason: null,
      productId: p.product_id,
      startsAt: p.starts_at,
      expiresAt: p.expires_at,
      capUsdc: p.cap_usdc,
      policyPubkey: p.policy_pubkey,
      createTx: p.create_tx,
      prices: [],
      drop: null,
      payout: null,
    });
  }

  // Products and prices are public. Pending requests only know the hash, so look up by hash.
  const hashes = [
    ...reqRes.data.map((r) => r.product_hash),
    ...policies.map((p) => p.product?.product_hash).filter(Boolean),
  ] as string[];
  if (hashes.length === 0) return items;
  const prodRes = await db
    .from("products")
    .select("id, url, title")
    .in("product_hash", [...new Set(hashes)]);
  if (prodRes.error) throw prodRes.error;
  const productByUrl = new Map(prodRes.data.map((p) => [p.url, p]));
  const ids = prodRes.data.map((p) => p.id);

  const since = new Date(Date.now() - PRICE_HISTORY_DAYS * 86_400_000).toISOString();
  const obsRes = ids.length
    ? await db
        .from("price_observations")
        .select("product_id, price, observed_at")
        .in("product_id", ids)
        .gte("observed_at", since)
        // Newest first, so the cap keeps the latest prices (and any drop): the agent reads
        // demo-store products every 20 s, which is thousands of rows a day.
        .order("observed_at", { ascending: false })
        .limit(5000)
    : { data: [], error: null };
  if (obsRes.error) throw obsRes.error;
  const readings = [...obsRes.data].reverse(); // oldest first again

  for (const item of items) {
    const product = productByUrl.get(item.url);
    if (!product) continue;
    item.title ||= product.title ?? "";
    item.productId ??= product.id;
    // Include the last reading before purchase so the line starts at the left edge.
    const all = readings.filter((o) => o.product_id === product.id);
    const firstAfter = all.findIndex((o) => o.observed_at >= item.purchasedAt);
    const start = firstAfter === -1 ? Math.max(all.length - 1, 0) : Math.max(firstAfter - 1, 0);
    item.prices = all.slice(start).map((o) => ({ price: o.price, at: o.observed_at }));
  }
  await attachProgress(db, items);
  return items;
}

/**
 * Adds each purchase's drop progress and payout (lib/progress.ts). Claims, open attestations
 * and the policy accounts on devnet are read separately; if one fails, that part just isn't
 * shown and the list still loads.
 */
async function attachProgress(db: SupabaseClient, items: Item[]): Promise<void> {
  const withPolicy = items.filter((i) => i.policyPubkey);
  const productIds = [
    ...new Set(items.filter((i) => i.status === "active" && i.productId).map((i) => i.productId!)),
  ];
  const pubkeys = withPolicy
    .filter((i) => i.status === "active" || i.status === "paid")
    .map((i) => i.policyPubkey!);

  const [claims, atts, chain] = await Promise.all([
    readClaims(db, withPolicy.map((i) => i.key)),
    readOpenAttestations(db, productIds),
    readPolicies(pubkeys),
  ]);
  for (const item of items) {
    const onChain = item.policyPubkey ? chain.get(item.policyPubkey) : undefined;
    item.payout = findPayout(claims.get(item.key), onChain);
    if (onChain?.status === "paid") item.status = "paid"; // paid on-chain before Supabase caught up
    item.drop = findDrop(item, atts, onChain?.gapSecs ?? null);
  }
}

/** The user's claims by policy id (RLS returns only their own). */
async function readClaims(db: SupabaseClient, policyIds: string[]): Promise<Map<string, ClaimRow>> {
  if (policyIds.length === 0) return new Map();
  try {
    const { data, error } = await db
      .from("claims")
      .select("policy_id, amount_usdc, tx_signature, status, created_at")
      .in("policy_id", policyIds);
    if (error) throw error;
    return new Map(
      data.map((c) => [
        c.policy_id,
        {
          policyId: c.policy_id,
          amountUsdc: Number(c.amount_usdc),
          tx: c.tx_signature,
          status: c.status,
          createdAt: c.created_at,
        },
      ]),
    );
  } catch (e) {
    console.warn("claims", e);
    return new Map();
  }
}

/** Attestations still open on-chain for these products (the agent closes them when the price recovers). */
async function readOpenAttestations(db: SupabaseClient, productIds: string[]): Promise<OpenAttestation[]> {
  if (productIds.length === 0) return [];
  try {
    const { data, error } = await db
      .from("attestations")
      .select("product_id, price, observed_at")
      .in("product_id", productIds)
      .is("closed_at", null)
      .limit(500);
    if (error) throw error;
    return data.map((a) => ({ productId: a.product_id, price: a.price, observedAt: a.observed_at }));
  } catch (e) {
    console.warn("attestations", e);
    return [];
  }
}

/** The policy accounts on devnet: each one's gap, status and payout. */
async function readPolicies(pubkeys: string[]): Promise<Map<string, ChainPolicy>> {
  const out = new Map<string, ChainPolicy>();
  if (pubkeys.length === 0 || !PROGRAM_ID) return out;
  try {
    const keys = pubkeys.map((k) => new PublicKey(k));
    const infos = await new Connection(RPC_URL, "confirmed").getMultipleAccountsInfo(keys);
    infos.forEach((info, i) => {
      if (!info || !info.owner.equals(PROGRAM_ID!)) return;
      const p = decodePolicy(keys[i], info.data);
      if (p) out.set(pubkeys[i], { gapSecs: p.gapSecs, status: p.status, payoutUsdc: p.payoutUsdc });
    });
  } catch (e) {
    console.warn("policy accounts", e);
  }
  return out;
}

/** The product title, or its URL until the agent has read one. */
export const itemName = (item: Item) => item.title || item.url.replace(/^https?:\/\//, "");

/** Lowest price seen since purchase; the purchase price when there are no readings yet. */
export const lowestPrice = (item: Item) =>
  item.prices.length ? Math.min(...item.prices.map((p) => p.price)) : item.purchasePrice;
