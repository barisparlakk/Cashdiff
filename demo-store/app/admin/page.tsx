import { adminConfigured, isAdmin } from '@/lib/auth';
import { returnWindowSecs, syncOrders } from '@/lib/affiliate';
import { db, storageKind } from '@/lib/db';
import AdminPanel from './AdminPanel';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Yönetim · Demo Mağaza', robots: { index: false } };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!adminConfigured()) {
    return (
      <section className="panel">
        <h1>Yönetim</h1>
        <p>
          <code>ADMIN_PASSWORD</code> is not set. Add it to <code>demo-store/.env.local</code> (or the Vercel project) and restart.
        </p>
      </section>
    );
  }

  if (!(await isAdmin())) {
    const failed = (await searchParams).error === '1';
    return (
      <section className="panel narrow">
        <h1>Yönetim girişi</h1>
        <form action="/api/admin/login" method="post" className="login">
          <label>
            Şifre
            <input type="password" name="password" autoComplete="current-password" required autoFocus />
          </label>
          {failed && <p className="error">Şifre yanlış.</p>}
          <button type="submit">Giriş</button>
        </form>
      </section>
    );
  }

  const [products, orders] = await Promise.all([db().listProducts(), db().listOrders(20)]);
  // Opening the admin also lets the mock network confirm commissions whose return window has passed.
  const commissions = Object.fromEntries(await syncOrders(orders));
  return (
    <AdminPanel
      initialProducts={products}
      initialOrders={orders.map((o) => ({ ...o, commission: commissions[o.order_no] ?? null }))}
      storage={storageKind()}
      returnWindowSecs={returnWindowSecs()}
    />
  );
}
