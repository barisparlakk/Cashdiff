import { discountPercent, formatTL } from './format';

/** Current price; when the admin slider has lowered it, the old price struck through and a badge. */
export default function Price({ price, basePrice, big = false }: { price: number; basePrice: number; big?: boolean }) {
  const off = discountPercent(price, basePrice);
  return (
    <span className={`price-block${big ? ' big' : ''}`}>
      {off > 0 && (
        <span className="old-price">
          <s>{formatTL(basePrice)}</s>
          <span className="badge">%{off} indirim</span>
        </span>
      )}
      <span className={`price${big ? ' big' : ''}${off > 0 ? ' dropped' : ''}`}>{formatTL(price)}</span>
    </span>
  );
}
