import { NextResponse } from 'next/server';
import { placeOrder } from '@/lib/db';
import { cleanAffiliate } from '@/lib/format';

// Checkout: the "Satın al" form posts here. The price comes from the database, not the form.
export async function POST(req: Request) {
  const form = await req.formData();
  const slug = String(form.get('slug') ?? '');
  const aff = cleanAffiliate(form.get('aff'));

  const order = /^[a-z0-9-]{1,80}$/.test(slug) ? await placeOrder(slug, aff) : null;
  if (!order) return NextResponse.json({ error: 'Ürün bulunamadı veya stokta yok.' }, { status: 404 });

  // 303: the browser follows with a GET to the confirmation page.
  return NextResponse.redirect(new URL(`/orders/${order.order_no}`, req.url), 303);
}
