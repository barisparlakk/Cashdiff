// Money is integer kuruş everywhere (docs/INTERFACES.md §1).

export type Product = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  emoji: string;
  description: string;
  price: number; // current price, kuruş
  base_price: number; // starting price, used by "reset"
  in_stock: boolean;
  sort: number;
  updated_at: string;
};

export type OrderStatus = 'placed' | 'returned';

export type Order = {
  id: string;
  order_no: string;
  product_id: string;
  product_slug: string;
  product_name: string;
  price: number; // kuruş, the product's price at checkout
  currency: 'TRY';
  affiliate: string | null; // e.g. "cashdiff" when the buyer came through ?aff=cashdiff
  status: OrderStatus;
  created_at: string;
};

export type CommissionStatus = 'sale_pending' | 'confirmed' | 'reversed';

/** One status change reported by the mock affiliate network (Supabase `affiliate_events`). */
export type AffiliateEvent = {
  order_ref_hash: string; // sha256("demo:" + order no)
  store: 'demo';
  sale_amount: number; // kuruş
  commission: number; // kuruş
  status: CommissionStatus;
  created_at: string;
};
