import type { SupabaseClient } from "@supabase/supabase-js";
import { Connection, PublicKey } from "@solana/web3.js";
import { decodePolicy } from "./pool";
import {
  findDrop,
  findPayout,
  hasEnded,
  type ChainPolicy,
  type ClaimRow,
  type Drop,
  type OpenAttestation,
  type Payout,
} from "./progress";
import { PROGRAM_ID, RPC_URL } from "./solana";

export { itemName, lowestPrice, payoutPrice } from "./item-display";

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
  prices: PricePoint[]; // since purchase (plus the last reading before it), oldest first
  lowestSeen: number | null; // lowest reading since purchase, from its own query (the history is capped)
  drop: Drop | null; // a lower price the agent is confirming (active policies)
  payout: Payout | null; // what was paid (paid policies)
  paidOnPrice: number | null; // the price the payout used: the higher of its claim's two attested prices
};

const PRICE_HISTORY_DAYS = 45;
/** Readings kept per product for the chart (Supabase returns at most 1000 rows a request). */
const HISTORY_ROWS = 1000;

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
      lowestSeen: null,
      drop: null,
      payout: null,
      paidOnPrice: null,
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
      lowestSeen: null,
      drop: null,
      payout: null,
      paidOnPrice: null,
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

  // One query per product, so a product read every minute can't push the others out of a
  // shared row cap. Newest first, so the cap keeps the latest prices.
  const since = new Date(Date.now() - PRICE_HISTORY_DAYS * 86_400_000).toISOString();
  const history = new Map<string, { price: number; observed_at: string }[]>();
  await Promise.all(
    ids.map(async (id) => {
      const { data, error } = await db
        .from("price_observations")
        .select("price, observed_at")
        .eq("product_id", id)
        .gte("observed_at", since)
        .order("observed_at", { ascending: false })
        .limit(HISTORY_ROWS);
      if (error) throw error;
      history.set(id, [...data].reverse()); // oldest first again
    }),
  );

  for (const item of items) {
    const product = productByUrl.get(item.url);
    if (!product) continue;
    item.title ||= product.title ?? "";
    item.productId ??= product.id;
    // Include the last reading before purchase so the line starts at the left edge.
    const all = history.get(product.id) ?? [];
    const bought = Date.parse(item.purchasedAt);
    const firstAfter = all.findIndex((o) => Date.parse(o.observed_at) >= bought);
    const start = firstAfter === -1 ? Math.max(all.length - 1, 0) : Math.max(firstAfter - 1, 0);
    item.prices = all.slice(start).map((o) => ({ price: o.price, at: o.observed_at }));
  }

  // The lowest price since each purchase, exactly: the capped history may have lost an old drop.
  await Promise.all(
    items.map(async (item) => {
      if (!item.productId) return;
      const { data, error } = await db
        .from("price_observations")
        .select("price")
        .eq("product_id", item.productId)
        .gte("observed_at", new Date(Date.parse(item.purchasedAt)).toISOString())
        .order("price", { ascending: true })
        .limit(1);
      if (error) console.warn("lowest price", error);
      else item.lowestSeen = data[0]?.price ?? null;
    }),
  );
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

  const [{ claims, paidOn }, atts, chain] = await Promise.all([
    readClaims(db, withPolicy.map((i) => i.key)),
    readOpenAttestations(db, productIds),
    readPolicies(pubkeys),
  ]);
  for (const item of items) {
    const onChain = item.policyPubkey ? chain.get(item.policyPubkey) : undefined;
    item.payout = findPayout(claims.get(item.key), onChain);
    item.paidOnPrice = item.payout ? (paidOn.get(item.key) ?? null) : null;
    if (onChain?.status === "paid") item.status = "paid"; // paid on-chain before Supabase caught up
    item.drop = findDrop(item, atts ?? [], onChain?.gapSecs ?? null);
    // Without the sightings we can't tell whether a drop is still waiting to be paid.
    if (atts && hasEnded(item)) item.status = "expired";
  }
}

/**
 * The user's claims by policy id (RLS returns only their own), and for each confirmed claim the
 * price it paid on: the program pays on the higher of its two attested prices (`claim` in
 * program/programs/cashdiff/src/lib.rs), not on the lowest price ever seen.
 */
async function readClaims(
  db: SupabaseClient,
  policyIds: string[],
): Promise<{ claims: Map<string, ClaimRow>; paidOn: Map<string, number> }> {
  const claims = new Map<string, ClaimRow>();
  const paidOn = new Map<string, number>();
  if (policyIds.length === 0) return { claims, paidOn };
  try {
    const { data, error } = await db
      .from("claims")
      .select("policy_id, amount_usdc, tx_signature, status, created_at, attestation_a, attestation_b")
      .in("policy_id", policyIds);
    if (error) throw error;
    for (const c of data) {
      claims.set(c.policy_id, {
        policyId: c.policy_id,
        amountUsdc: Number(c.amount_usdc),
        tx: c.tx_signature,
        status: c.status,
        createdAt: c.created_at,
      });
    }
    // Attestations are public; without their prices the dashboard falls back to the lowest seen.
    const confirmed = data.filter((c) => c.status === "confirmed");
    const ids = [...new Set(confirmed.flatMap((c) => [c.attestation_a, c.attestation_b]))];
    if (ids.length > 0) {
      const att = await db.from("attestations").select("id, price").in("id", ids);
      if (att.error) console.warn("claim attestations", att.error);
      else {
        const price = new Map(att.data.map((a) => [a.id, Number(a.price)]));
        for (const c of confirmed) {
          const a = price.get(c.attestation_a);
          const b = price.get(c.attestation_b);
          if (a !== undefined && b !== undefined) paidOn.set(c.policy_id, Math.max(a, b));
        }
      }
    }
  } catch (e) {
    console.warn("claims", e);
  }
  return { claims, paidOn };
}

/** Attestations still open on-chain for these products (the agent closes them when the price recovers). */
async function readOpenAttestations(db: SupabaseClient, productIds: string[]): Promise<OpenAttestation[] | null> {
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
    return null;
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
