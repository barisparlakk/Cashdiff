import type { SupabaseClient } from "@supabase/supabase-js";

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
  expiresAt: string | null;
  capUsdc: number | null;
  policyPubkey: string | null;
  createTx: string | null;
  prices: PricePoint[]; // since purchase, oldest first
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
        "id, product_id, store, order_ref_hash, purchase_price, purchased_at, expires_at, cap_usdc, status, policy_pubkey, create_tx, products(url, title, product_hash)",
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
      expiresAt: null,
      capUsdc: null,
      policyPubkey: null,
      createTx: null,
      prices: [],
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
      expiresAt: p.expires_at,
      capUsdc: p.cap_usdc,
      policyPubkey: p.policy_pubkey,
      createTx: p.create_tx,
      prices: [],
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
        .order("observed_at", { ascending: true })
        .limit(5000)
    : { data: [], error: null };
  if (obsRes.error) throw obsRes.error;

  for (const item of items) {
    const product = productByUrl.get(item.url);
    if (!product) continue;
    item.title ||= product.title ?? "";
    // Include the last reading before purchase so the line starts at the left edge.
    const all = obsRes.data.filter((o) => o.product_id === product.id);
    const firstAfter = all.findIndex((o) => o.observed_at >= item.purchasedAt);
    const start = firstAfter === -1 ? Math.max(all.length - 1, 0) : Math.max(firstAfter - 1, 0);
    item.prices = all.slice(start).map((o) => ({ price: o.price, at: o.observed_at }));
  }
  return items;
}

/** Lowest price seen since purchase; the purchase price when there are no readings yet. */
export const lowestPrice = (item: Item) =>
  item.prices.length ? Math.min(...item.prices.map((p) => p.price)) : item.purchasePrice;
