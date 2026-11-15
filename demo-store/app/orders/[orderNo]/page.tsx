import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { formatTL, jsonLd, schemaPrice } from '@/lib/format';
import { origin } from '@/lib/origin';

export const dynamic = 'force-dynamic';

// Order confirmation. The CashDiff extension detects this page (docs/INTERFACES.md §5):
// it reads the schema.org Order JSON-LD below, or the data-cashdiff-* attributes.
export default async function OrderPage({ params }: { params: Promise<{ orderNo: string }> }) {
  const { orderNo } = await params;
  const order = await db().getOrder(orderNo);
  if (!order) notFound();

  const productUrl = `${await origin()}/products/${order.product_slug}`;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Order',
    orderNumber: order.order_no,
    orderDate: order.created_at,
    orderStatus: order.status === 'returned' ? 'https://schema.org/OrderReturned' : 'https://schema.org/OrderProcessing',
    seller: { '@type': 'Organization', name: 'Demo Mağaza' },
    acceptedOffer: {
      '@type': 'Offer',
      price: schemaPrice(order.price),
      priceCurrency: order.currency,
      itemOffered: { '@type': 'Product', name: order.product_name, url: productUrl },
    },
  };
  const date = new Date(order.created_at).toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Istanbul' });

  return (
    <section
      className="confirmation"
      data-cashdiff-order={order.order_no}
      data-cashdiff-product-url={productUrl}
      data-cashdiff-price-kurus={order.price}
      data-cashdiff-currency={order.currency}
      data-cashdiff-ordered-at={order.created_at}
    >
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <h1>{order.status === 'returned' ? 'Sipariş iade edildi' : 'Siparişiniz alındı 🎉'}</h1>
      <dl>
        <dt>Sipariş no</dt>
        <dd className="mono">{order.order_no}</dd>
        <dt>Ürün</dt>
        <dd>
          <Link href={`/products/${order.product_slug}`}>{order.product_name}</Link>
        </dd>
        <dt>Tutar</dt>
        <dd>{formatTL(order.price)}</dd>
        <dt>Tarih</dt>
        <dd>{date}</dd>
      </dl>
      <p className="note">Demo siparişi: ödeme alınmadı, ürün gönderilmeyecek.</p>
    </section>
  );
}
