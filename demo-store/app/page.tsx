import Link from 'next/link';
import Price from '@/lib/Price';
import ProductImage from '@/lib/ProductImage';
import { db } from '@/lib/db';
import { cleanAffiliate, withQuery } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function Home({ searchParams }: { searchParams: Promise<{ aff?: string; kategori?: string }> }) {
  const sp = await searchParams;
  const aff = cleanAffiliate(sp.aff);
  const all = await db().listProducts();
  const categories = [...new Set(all.map((p) => p.category))];
  const active = categories.includes(sp.kategori ?? '') ? sp.kategori! : null;
  const products = active ? all.filter((p) => p.category === active) : all;

  return (
    <>
      <section className="hero">
        <div>
          <p className="hero-kicker">Kasım fırsatları</p>
          <h1>Teknolojide haftanın fiyatları</h1>
          <p>Kulaklık, akıllı saat, ev elektroniği. Ücretsiz kargo ve 14 gün kolay iade.</p>
        </div>
        <span className="hero-art" aria-hidden>
          🛍️
        </span>
      </section>

      <nav className="chips" aria-label="Kategoriler">
        <Link href={withQuery('/', { aff })} aria-current={active ? undefined : 'page'}>
          Tümü
        </Link>
        {categories.map((c) => (
          <Link key={c} href={withQuery('/', { aff, kategori: c })} aria-current={c === active ? 'page' : undefined}>
            {c}
          </Link>
        ))}
      </nav>

      <ul className="grid">
        {products.map((p) => (
          <li key={p.id} className="card">
            <Link href={withQuery(`/products/${p.slug}`, { aff })}>
              <ProductImage slug={p.slug} name={p.name} emoji={p.emoji} />
              <div className="card-body">
                <span className="brand">{p.brand}</span>
                <span className="name">{p.name}</span>
                <Price price={p.price} basePrice={p.base_price} />
                {!p.in_stock && <span className="stock out">Stokta yok</span>}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
