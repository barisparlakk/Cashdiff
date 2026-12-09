import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { syncOrders } from '@/lib/affiliate';
import { placeOrder } from '@/lib/db';
import { cleanAffiliate } from '@/lib/format';

// Checkout: the "Satın al" form posts here. The price comes from the database, not the form.
export async function POST(req: Request) {
  const form = await req.formData();
  const slug = String(form.get('slug') ?? '');
  // The tag from the page, else the attribution cookie set by proxy.ts.
  const aff = cleanAffiliate(form.get('aff')) ?? cleanAffiliate((await cookies()).get('aff')?.value);

  const order = /^[a-z0-9-]{1,80}$/.test(slug) ? await placeOrder(slug, aff) : null;
  if (!order) return NextResponse.json({ error: 'Ürün bulunamadı veya stokta yok.' }, { status: 404 });

  // A sale through CashDiff is reported to the mock affiliate network right away (sale_pending), so
  // CashDiff's purchase check can find it as soon as the buyer protects the order (#127). A failure
  // here never blocks the checkout: the admin page reports it again on its next load.
  if (order.affiliate) {
    await syncOrders([order]).catch((e) => console.error('affiliate sync:', e instanceof Error ? e.message : e));
  }

  // 303: the browser follows with a GET to the confirmation page.
  return NextResponse.redirect(new URL(`/orders/${order.order_no}`, req.url), 303);
}
