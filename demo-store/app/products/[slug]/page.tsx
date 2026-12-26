import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Price from '@/lib/Price';
import ProductImage, { productImagePath } from '@/lib/ProductImage';
import { db } from '@/lib/db';
import { cleanAffiliate, jsonLd, schemaPrice, withQuery } from '@/lib/format';
import { getLang } from '@/lib/i18n';
import { categoryName, copy, productDescription, productName } from '@/lib/i18n-copy';
import { origin } from '@/lib/origin';

// Always render with the current price: the agent reads this page like a real store's.
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const product = await db().getProduct((await params).slug);
  const lang = await getLang();
  if (!product) return { title: copy[lang].storeName };
  const image = productImagePath(product.slug);
  return { title: `${productName(lang, product.slug, product.name)} · ${copy[lang].storeName}`, openGraph: image ? { images: [image] } : undefined };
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
  const lang = await getLang();
  const t = copy[lang];
  const name = productName(lang, product.slug, product.name);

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
        <Link href={withQuery('/', { aff })}>{t.products}</Link> /{' '}
        <Link href={withQuery('/', { aff, kategori: product.category })}>{categoryName(lang, product.category)}</Link>
      </p>
      <div className="product-layout">
        <div className="gallery">
          <ProductImage slug={product.slug} name={name} emoji={product.emoji} size="big" />
        </div>
        <div className="buy-box">
          <Link href={withQuery('/', { aff, q: product.brand })} className="brand">
            {product.brand}
          </Link>
          <h1>{name}</h1>
          <p className="price-row" data-price-kurus={product.price}>
            <Price price={product.price} basePrice={product.base_price} lang={lang} big />
          </p>
          <p className={`stock ${product.in_stock ? 'in' : 'out'}`}>{product.in_stock ? t.inStock : t.outOfStock}</p>
          <form action="/api/orders" method="post">
            <input type="hidden" name="slug" value={product.slug} />
            {aff && <input type="hidden" name="aff" value={aff} />}
            <button type="submit" className="buy" disabled={!product.in_stock}>
              {product.in_stock ? t.buy : t.outOfStock}
            </button>
          </form>
          <ul className="perks">
            {t.perks.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      </div>
      <section className="details">
        <h2>{t.description}</h2>
        <div>
          <p>{productDescription(lang, product.slug, product.description)}</p>
          <dl className="specs">
            <div>
              <dt>{t.brand}</dt>
              <dd>{product.brand}</dd>
            </div>
            <div>
              <dt>{t.category}</dt>
              <dd>{categoryName(lang, product.category)}</dd>
            </div>
            <div>
              <dt>{t.sku}</dt>
              <dd className="mono">{product.slug}</dd>
            </div>
            <div>
              <dt>{t.seller}</dt>
              <dd>{t.storeName}</dd>
            </div>
          </dl>
        </div>
      </section>
    </article>
  );
}
