import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { cleanAffiliate, formatTL, jsonLd, schemaPrice } from '@/lib/format';
import { origin } from '@/lib/origin';

// Always render with the current price: the agent reads this page like a real store's.
export const dynamic = 'force-dynamic';

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ aff?: string }>;
}) {
  const { slug } = await params;
  const aff = cleanAffiliate((await searchParams).aff);
  const product = await db().getProduct(slug);
  if (!product) notFound();

  const url = `${await origin()}/products/${product.slug}`;
  // schema.org Product/Offer, the same shape real stores publish (agent/src/jsonld.ts reads it).
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: product.slug,
    brand: { '@type': 'Brand', name: product.brand },
    description: product.description,
    offers: {
      '@type': 'Offer',
      url,
      price: schemaPrice(product.price),
      priceCurrency: 'TRY',
      availability: product.in_stock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@type': 'Organization', name: 'Demo Mağaza' },
    },
  };

  return (
    <article className="product">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <p className="crumbs">
        <Link href={aff ? `/?aff=${aff}` : '/'}>Ürünler</Link> / {product.category}
      </p>
      <div className="product-layout">
        <div className="thumb big" aria-hidden>
          {product.emoji}
        </div>
        <div>
          <span className="brand">{product.brand}</span>
          <h1>{product.name}</h1>
          <p className="price big" data-price-kurus={product.price}>
            {formatTL(product.price)}
          </p>
          <p>{product.description}</p>
          <form action="/api/orders" method="post">
            <input type="hidden" name="slug" value={product.slug} />
            {aff && <input type="hidden" name="aff" value={aff} />}
            <button type="submit" className="buy" disabled={!product.in_stock}>
              {product.in_stock ? 'Satın al (demo)' : 'Stokta yok'}
            </button>
          </form>
          <p className="note">Demo siparişi: ödeme bilgisi istenmez, ürün gönderilmez.</p>
        </div>
      </div>
    </article>
  );
}
