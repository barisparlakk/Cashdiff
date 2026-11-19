'use client';

import { useState } from 'react';
import { formatTL } from '@/lib/format';
import type { AffiliateEvent, Order, Product } from '@/lib/types';

type AdminOrder = Order & { commission: AffiliateEvent | null };

const COMMISSION_LABEL: Record<AffiliateEvent['status'], string> = {
  sale_pending: 'Beklemede',
  confirmed: 'Onaylandı',
  reversed: 'İptal (iade)',
};

const STEP = 1000; // 10 TL

export default function AdminPanel({
  initialProducts,
  initialOrders,
  storage,
  returnWindowSecs,
}: {
  initialProducts: Product[];
  initialOrders: AdminOrder[];
  storage: 'supabase' | 'file';
  returnWindowSecs: number;
}) {
  const [products, setProducts] = useState(initialProducts);
  const [orders, setOrders] = useState(initialOrders);
  const [draft, setDraft] = useState<Record<string, number>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function applyPrice(p: Product) {
    const price = draft[p.id] ?? p.price;
    setBusy(p.id);
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price }),
    });
    setBusy(null);
    if (!res.ok) return setMessage(`Hata: ${(await res.json().catch(() => ({}))).error ?? res.status}`);
    const updated: Product = await res.json();
    setProducts((list) => list.map((x) => (x.id === updated.id ? updated : x)));
    setDraft(({ [p.id]: _, ...rest }) => rest);
    setMessage(`${updated.name}: ${formatTL(updated.price)}`);
  }

  async function resetAll() {
    setBusy('reset');
    const res = await fetch('/api/admin/reset', { method: 'POST' });
    setBusy(null);
    if (!res.ok) return setMessage(`Hata: ${res.status}`);
    setProducts(await res.json());
    setDraft({});
    setMessage('Tüm fiyatlar başlangıç değerine döndü.');
  }

  async function patchOrder(o: Order, body: object, done: (u: AdminOrder) => string) {
    setBusy(o.order_no);
    const res = await fetch(`/api/admin/orders/${o.order_no}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    setBusy(null);
    if (!res.ok) return setMessage(`Hata: ${res.status}`);
    const updated: AdminOrder = await res.json();
    setOrders((list) => list.map((x) => (x.order_no === updated.order_no ? updated : x)));
    setMessage(done(updated));
  }

  const setStatus = (o: Order, status: Order['status']) =>
    patchOrder(o, { status }, (u) => `${u.order_no}: ${status === 'returned' ? 'iade edildi' : 'geri alındı'}`);
  const confirmNow = (o: Order) => patchOrder(o, { confirm: true }, (u) => `${u.order_no}: komisyon onaylandı`);

  return (
    <section className="panel">
      <div className="panel-head">
        <h1>Fiyat yönetimi</h1>
        <button onClick={resetAll} disabled={busy !== null} className="secondary">
          Tüm fiyatları sıfırla
        </button>
      </div>
      <p className="note">
        Kaydırıcıyla fiyatı ayarlayın, sonra <strong>Uygula</strong>. Ürün sayfası anında yeni fiyatı gösterir; CashDiff ajanı bir sonraki okumada görür.
        Depolama: <code>{storage}</code>
      </p>
      {message && (
        <p className="toast" role="status">
          {message}
        </p>
      )}

      <table className="admin">
        <thead>
          <tr>
            <th>Ürün</th>
            <th>Başlangıç</th>
            <th>Fiyat</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {products.map((p) => {
            const value = draft[p.id] ?? p.price;
            const min = Math.max(STEP, Math.round((p.base_price * 0.3) / STEP) * STEP);
            const max = Math.round((p.base_price * 1.2) / STEP) * STEP;
            const change = p.base_price ? Math.round(((value - p.base_price) / p.base_price) * 100) : 0;
            return (
              <tr key={p.id}>
                <td>
                  <span aria-hidden>{p.emoji}</span> {p.name}
                </td>
                <td className="mono">{formatTL(p.base_price)}</td>
                <td>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    step={STEP}
                    value={value}
                    aria-label={`${p.name} fiyatı`}
                    onChange={(e) => setDraft((d) => ({ ...d, [p.id]: Number(e.target.value) }))}
                  />
                  <span className={`mono ${value < p.base_price ? 'down' : value > p.base_price ? 'up' : ''}`}>
                    {formatTL(value)} {change !== 0 && `(${change > 0 ? '+' : ''}${change}%)`}
                  </span>
                </td>
                <td>
                  <button onClick={() => applyPrice(p)} disabled={busy !== null || value === p.price}>
                    {busy === p.id ? '…' : 'Uygula'}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <h2>Son siparişler</h2>
      <p className="note">
        <code>?aff=cashdiff</code> ile gelen siparişlerde sahte affiliate ağı %4 komisyonu bekletir. İade süresi ({Math.round(returnWindowSecs / 60)} dk) dolunca
        onaylanır, iade edilirse iptal olur. <strong>Onayla</strong> süreyi beklemeden onaylar. Her değişiklik CashDiff&apos;e <code>affiliate_events</code> olarak gider.
      </p>
      {orders.length === 0 ? (
        <p className="note">Henüz sipariş yok.</p>
      ) : (
        <table className="admin">
          <thead>
            <tr>
              <th>Sipariş no</th>
              <th>Ürün</th>
              <th>Tutar</th>
              <th>Affiliate</th>
              <th>Komisyon</th>
              <th>Durum</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.order_no}>
                <td className="mono">{o.order_no}</td>
                <td>{o.product_name}</td>
                <td className="mono">{formatTL(o.price)}</td>
                <td>{o.affiliate ?? '—'}</td>
                <td>
                  {o.commission ? (
                    <>
                      <span className="mono">{formatTL(o.commission.commission)}</span> · {COMMISSION_LABEL[o.commission.status]}
                      {o.commission.status === 'sale_pending' && o.status === 'placed' && (
                        <button className="secondary small" disabled={busy !== null} onClick={() => confirmNow(o)} title="İade süresini şimdi bitir">
                          Onayla
                        </button>
                      )}
                    </>
                  ) : (
                    '—'
                  )}
                </td>
                <td>{o.status === 'returned' ? 'İade edildi' : 'Verildi'}</td>
                <td>
                  <button className="secondary" disabled={busy !== null} onClick={() => setStatus(o, o.status === 'returned' ? 'placed' : 'returned')}>
                    {o.status === 'returned' ? 'Geri al' : 'İade et'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
