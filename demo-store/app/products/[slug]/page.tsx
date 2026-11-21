import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Price from '@/lib/Price';
import ProductImage, { productImagePath } from '@/lib/ProductImage';
import { db } from '@/lib/db';
import { cleanAffiliate, jsonLd, schemaPrice, withQuery } from '@/lib/format';
import { origin } from '@/lib/origin';

// Always render with the current price: the agent reads this page like a real store's.
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const product = await db().getProduct((await params).slug);
  if (!product) return { title: 'Demo Mağaza' };
  const image = productImagePath(product.slug);
  return { title: `${product.name} · Demo Mağaza`, openGraph: image ? { images: [image] } : undefined };
}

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

  const base = await origin();
  const url = `${base}/products/${product.slug}`;
  const image = productImagePath(product.slug);
  // schema.org Product/Offer, the same shape real stores publish (agent/src/jsonld.ts reads it).
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: product.slug,
    ...(image && { image: `${base}${image}` }),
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
        <Link href={withQuery('/', { aff })}>Ürünler</Link> /{' '}
        <Link href={withQuery('/', { aff, kategori: product.category })}>{product.category}</Link>
      </p>
      <div className="product-layout">
        <ProductImage slug={product.slug} name={product.name} emoji={product.emoji} size="big" />
        <div>
          <span className="brand">{product.brand}</span>
          <h1>{product.name}</h1>
          <p className="price-row" data-price-kurus={product.price}>
            <Price price={product.price} basePrice={product.base_price} big />
          </p>
          <p className={`stock ${product.in_stock ? 'in' : 'out'}`}>{product.in_stock ? '● Stokta, yarın kargoda' : '● Stokta yok'}</p>
          <p className="desc">{product.description}</p>
          <form action="/api/orders" method="post">
            <input type="hidden" name="slug" value={product.slug} />
            {aff && <input type="hidden" name="aff" value={aff} />}
            <button type="submit" className="buy" disabled={!product.in_stock}>
              {product.in_stock ? 'Satın al (demo)' : 'Stokta yok'}
            </button>
          </form>
          <ul className="perks">
            <li><span aria-hidden>🚚</span>Ücretsiz kargo</li>
            <li><span aria-hidden>↩️</span>14 gün kolay iade</li>
            <li><span aria-hidden>🔒</span>Demo ödeme: kart bilgisi istenmez</li>
          </ul>
        </div>
      </div>
    </article>
  );
}
