import Link from 'next/link';
import { db } from '@/lib/db';
import { cleanAffiliate, formatTL } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function Home({ searchParams }: { searchParams: Promise<{ aff?: string }> }) {
  const aff = cleanAffiliate((await searchParams).aff);
  const products = await db().listProducts();
  const q = aff ? `?aff=${aff}` : '';

  return (
    <>
      <h1>Ürünler</h1>
      <ul className="grid">
        {products.map((p) => (
          <li key={p.id} className="card">
            <Link href={`/products/${p.slug}${q}`}>
              <div className="thumb" aria-hidden>
                {p.emoji}
              </div>
              <div className="card-body">
                <span className="brand">{p.brand}</span>
                <span className="name">{p.name}</span>
                <span className="price">{formatTL(p.price)}</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
