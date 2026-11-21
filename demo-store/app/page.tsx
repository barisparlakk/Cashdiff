import Link from 'next/link';
import Price from '@/lib/Price';
import ProductImage from '@/lib/ProductImage';
import { db } from '@/lib/db';
import { cleanAffiliate, discountPercent, formatTL, withQuery } from '@/lib/format';
import { BoltIcon, ReturnIcon, ShieldIcon, TruckIcon } from '@/lib/icons';
import type { Product } from '@/lib/types';

export const dynamic = 'force-dynamic';

const fold = (s: string) => s.toLocaleLowerCase('tr-TR');
const matches = (p: Product, q: string) => [p.name, p.brand, p.category].some((s) => fold(s).includes(fold(q)));

export default async function Home({ searchParams }: { searchParams: Promise<{ aff?: string; kategori?: string; q?: string }> }) {
  const sp = await searchParams;
  const aff = cleanAffiliate(sp.aff);
  const q = (sp.q ?? '').trim().slice(0, 60);
  const all = await db().listProducts();
  const categories = [...new Set(all.map((p) => p.category))];
  const active = categories.includes(sp.kategori ?? '') ? sp.kategori! : null;
  const products = all.filter((p) => (!active || p.category === active) && (!q || matches(p, q)));
  // The hero shows the biggest discount right now (the demo's price drop), or the first product.
  const featured = [...all].sort((a, b) => discountPercent(b.price, b.base_price) - discountPercent(a.price, a.base_price))[0];
  const featuredOff = featured ? discountPercent(featured.price, featured.base_price) : 0;

  return (
    <>
      <nav className="cat-bar" aria-label="Kategoriler">
        <Link href={withQuery('/', { aff })} aria-current={active || q ? undefined : 'page'}>
          Tüm ürünler
        </Link>
        {categories.map((c) => (
          <Link key={c} href={withQuery('/', { aff, kategori: c })} aria-current={c === active ? 'page' : undefined}>
            {c}
          </Link>
        ))}
      </nav>

      {!active && !q && featured && (
        <section className="hero">
          <div className="hero-copy">
            <p className="hero-kicker">{featuredOff > 0 ? `Fiyatı düştü · %${featuredOff} indirim` : 'Kasım fırsatları'}</p>
            <h1>Teknolojide haftanın fiyatları</h1>
            <p className="hero-sub">
              {featured.name}
              {featuredOff > 0 ? (
                <>
                  {' '}
                  <s>{formatTL(featured.base_price)}</s> <strong>{formatTL(featured.price)}</strong>
                </>
              ) : (
                <> şimdi {formatTL(featured.price)}</>
              )}
            </p>
            <Link href={withQuery(`/products/${featured.slug}`, { aff })} className="hero-cta">
              Ürünü incele
            </Link>
          </div>
          <div className="hero-art">
            <ProductImage slug={featured.slug} name={featured.name} emoji={featured.emoji} size="big" />
          </div>
        </section>
      )}

      {!active && !q && (
        <ul className="trust">
          <li><TruckIcon /><span><strong>Ücretsiz kargo</strong>Tüm siparişlerde</span></li>
          <li><BoltIcon /><span><strong>Yarın kargoda</strong>Stoktaki ürünler</span></li>
          <li><ReturnIcon /><span><strong>14 gün iade</strong>Koşulsuz, ücretsiz</span></li>
          <li><ShieldIcon /><span><strong>Güvenli alışveriş</strong>Demo ödeme</span></li>
        </ul>
      )}

      <div className="section-head">
        <h2>{q ? `“${q}” için sonuçlar` : (active ?? 'Haftanın ürünleri')}</h2>
        <span className="note">{products.length} ürün</span>
      </div>

      {products.length === 0 ? (
        <p className="empty">
          Aradığınız ürün bulunamadı. <Link href={withQuery('/', { aff })}>Tüm ürünlere dön</Link>
        </p>
      ) : (
        <ul className="grid">
          {products.map((p) => {
            const off = discountPercent(p.price, p.base_price);
            return (
              <li key={p.id} className={`card${p.in_stock ? '' : ' sold-out'}`}>
                <Link href={withQuery(`/products/${p.slug}`, { aff })}>
                  <div className="card-media">
                    <ProductImage slug={p.slug} name={p.name} emoji={p.emoji} />
                    {off > 0 && <span className="corner-badge">%{off}</span>}
                    {!p.in_stock && <span className="corner-badge muted">Tükendi</span>}
                  </div>
                  <div className="card-body">
                    <span className="name">
                      <strong>{p.brand}</strong> {p.name.startsWith(p.brand) ? p.name.slice(p.brand.length).trim() : p.name}
                    </span>
                    <Price price={p.price} basePrice={p.base_price} />
                    <span className="tag">{p.in_stock ? 'Kargo bedava' : 'Stokta yok'}</span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
