'use client';

import { useState } from 'react';
import { formatTL } from '@/lib/format';
import { productName, type Lang } from '@/lib/i18n-copy';
import ProductImage from '@/lib/ProductImage';
import type { AffiliateEvent, Order, Product } from '@/lib/types';

type AdminOrder = Order & { commission: AffiliateEvent | null };

const T = {
  tr: {
    commission: { sale_pending: 'Beklemede', confirmed: 'Onaylandı', reversed: 'İptal (iade)' } as Record<AffiliateEvent['status'], string>,
    error: 'Hata',
    resetDone: 'Tüm fiyatlar başlangıç değerine döndü.',
    returnedMsg: 'iade edildi',
    undoneMsg: 'geri alındı',
    confirmedMsg: 'komisyon onaylandı',
    title: 'Fiyat yönetimi',
    resetAll: 'Tüm fiyatları sıfırla',
    introA: 'Kaydırıcıyla fiyatı ayarlayın, sonra ',
    apply: 'Uygula',
    introB: '. Ürün sayfası anında yeni fiyatı gösterir; CashDiff ajanı bir sonraki okumada görür. Depolama: ',
    product: 'Ürün',
    base: 'Başlangıç',
    price: 'Fiyat',
    priceOf: (name: string) => `${name} fiyatı`,
    recent: 'Son siparişler',
    affA: ' ile gelen siparişlerde sahte affiliate ağı %4 komisyonu bekletir. İade süresi (',
    affB: ' dk) dolunca onaylanır, iade edilirse iptal olur. ',
    confirm: 'Onayla',
    affC: ' süreyi beklemeden onaylar. Her değişiklik CashDiff’e ',
    affD: ' olarak gider.',
    noOrders: 'Henüz sipariş yok.',
    orderNo: 'Sipariş no',
    amount: 'Tutar',
    commissionCol: 'Komisyon',
    status: 'Durum',
    endWindow: 'İade süresini şimdi bitir',
    returned: 'İade edildi',
    placed: 'Verildi',
    undo: 'Geri al',
    doReturn: 'İade et',
  },
  en: {
    commission: { sale_pending: 'Pending', confirmed: 'Confirmed', reversed: 'Reversed (returned)' } as Record<AffiliateEvent['status'], string>,
    error: 'Error',
    resetDone: 'All prices are back to their starting values.',
    returnedMsg: 'returned',
    undoneMsg: 'return undone',
    confirmedMsg: 'commission confirmed',
    title: 'Price control',
    resetAll: 'Reset all prices',
    introA: 'Set a price with the slider, then ',
    apply: 'Apply',
    introB: '. The product page shows the new price at once; the CashDiff agent sees it on its next read. Storage: ',
    product: 'Product',
    base: 'Starting',
    price: 'Price',
    priceOf: (name: string) => `Price of ${name}`,
    recent: 'Recent orders',
    affA: ': for orders that came through this link, the mock affiliate network holds a 4% commission. It is confirmed when the return window (',
    affB: ' min) ends, and reversed if the order is returned. ',
    confirm: 'Confirm',
    affC: ' confirms it without waiting. Every change reaches CashDiff as ',
    affD: '.',
    noOrders: 'No orders yet.',
    orderNo: 'Order no',
    amount: 'Amount',
    commissionCol: 'Commission',
    status: 'Status',
    endWindow: 'End the return window now',
    returned: 'Returned',
    placed: 'Placed',
    undo: 'Undo',
    doReturn: 'Return',
  },
};

const STEP = 1000; // 10 TL

export default function AdminPanel({
  initialProducts,
  initialOrders,
  storage,
  returnWindowSecs,
  lang,
}: {
  initialProducts: Product[];
  initialOrders: AdminOrder[];
  storage: 'supabase' | 'file';
  returnWindowSecs: number;
  lang: Lang;
}) {
  const t = T[lang];
  const tl = (kurus: number) => formatTL(kurus, lang);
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
    if (!res.ok) return setMessage(`${t.error}: ${(await res.json().catch(() => ({}))).error ?? res.status}`);
    const updated: Product = await res.json();
    setProducts((list) => list.map((x) => (x.id === updated.id ? updated : x)));
    setDraft(({ [p.id]: _, ...rest }) => rest);
    setMessage(`${productName(lang, updated.slug, updated.name)}: ${tl(updated.price)}`);
  }

  async function resetAll() {
    setBusy('reset');
    const res = await fetch('/api/admin/reset', { method: 'POST' });
    setBusy(null);
    if (!res.ok) return setMessage(`${t.error}: ${res.status}`);
    setProducts(await res.json());
    setDraft({});
    setMessage(t.resetDone);
  }

  async function patchOrder(o: Order, body: object, done: (u: AdminOrder) => string) {
    setBusy(o.order_no);
    const res = await fetch(`/api/admin/orders/${o.order_no}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    setBusy(null);
    if (!res.ok) return setMessage(`${t.error}: ${res.status}`);
    const updated: AdminOrder = await res.json();
    setOrders((list) => list.map((x) => (x.order_no === updated.order_no ? updated : x)));
    setMessage(done(updated));
  }

  const setStatus = (o: Order, status: Order['status']) =>
    patchOrder(o, { status }, (u) => `${u.order_no}: ${status === 'returned' ? t.returnedMsg : t.undoneMsg}`);
  const confirmNow = (o: Order) => patchOrder(o, { confirm: true }, (u) => `${u.order_no}: ${t.confirmedMsg}`);

  return (
    <section className="panel">
      <div className="panel-head">
        <h1>{t.title}</h1>
        <button onClick={resetAll} disabled={busy !== null} className="secondary">
          {t.resetAll}
        </button>
      </div>
      <p className="note">
        {t.introA}
        <strong>{t.apply}</strong>
        {t.introB}
        <code>{storage}</code>
      </p>
      {message && (
        <p className="toast" role="status">
          {message}
        </p>
      )}

      <table className="admin">
        <thead>
          <tr>
            <th>{t.product}</th>
            <th>{t.base}</th>
            <th>{t.price}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {products.map((p) => {
            const value = draft[p.id] ?? p.price;
            const min = Math.max(STEP, Math.round((p.base_price * 0.3) / STEP) * STEP);
            const max = Math.round((p.base_price * 1.2) / STEP) * STEP;
            const name = productName(lang, p.slug, p.name);
            const change = p.base_price ? Math.round(((value - p.base_price) / p.base_price) * 100) : 0;
            return (
              <tr key={p.id}>
                <td className="item">
                  <ProductImage slug={p.slug} name="" emoji={p.emoji} size="small" />
                  {name}
                </td>
                <td data-label={t.base}>{tl(p.base_price)}</td>
                <td className="slide">
                  <input
                    type="range"
                    min={min}
                    max={max}
                    step={STEP}
                    value={value}
                    aria-label={t.priceOf(name)}
                    onChange={(e) => setDraft((d) => ({ ...d, [p.id]: Number(e.target.value) }))}
                  />
                  <span className={`${value < p.base_price ? 'down' : value > p.base_price ? 'up' : ''}`}>
                    {tl(value)} {change !== 0 && `(${change > 0 ? '+' : ''}${change}%)`}
                  </span>
                </td>
                <td>
                  <button onClick={() => applyPrice(p)} disabled={busy !== null || value === p.price}>
                    {busy === p.id ? '…' : t.apply}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <h2>{t.recent}</h2>
      <p className="note">
        <code>?aff=cashdiff</code>
        {t.affA}
        {Math.round(returnWindowSecs / 60)}
        {t.affB}
        <strong>{t.confirm}</strong>
        {t.affC}
        <code>affiliate_events</code>
        {t.affD}
      </p>
      {orders.length === 0 ? (
        <p className="note">{t.noOrders}</p>
      ) : (
        <table className="admin orders">
          <thead>
            <tr>
              <th>{t.orderNo}</th>
              <th>{t.product}</th>
              <th>Tutar</th>
              <th>Affiliate</th>
              <th>{t.commissionCol}</th>
              <th>{t.status}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.order_no}>
                <td data-label={t.orderNo}>{o.order_no}</td>
                <td data-label={t.product}>{productName(lang, o.product_slug, o.product_name)}</td>
                <td data-label={t.amount}>{tl(o.price)}</td>
                <td data-label="Affiliate">{o.affiliate ?? '—'}</td>
                <td data-label={t.commissionCol}>
                  {o.commission ? (
                    <>
                      <span>{tl(o.commission.commission)}</span> · {t.commission[o.commission.status]}
                      {o.commission.status === 'sale_pending' && o.status === 'placed' && (
                        <button className="secondary small" disabled={busy !== null} onClick={() => confirmNow(o)} title={t.endWindow}>
                          {t.confirm}
                        </button>
                      )}
                    </>
                  ) : (
                    '—'
                  )}
                </td>
                <td data-label={t.status}>{o.status === 'returned' ? t.returned : t.placed}</td>
                <td>
                  <button className="secondary" disabled={busy !== null} onClick={() => setStatus(o, o.status === 'returned' ? 'placed' : 'returned')}>
                    {o.status === 'returned' ? t.undo : t.doReturn}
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
