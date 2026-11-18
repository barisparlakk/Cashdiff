import type { PricePoint } from "@/lib/items";
import { formatTry } from "@/lib/supabase";
import type { DashCopy } from "./copy";

const W = 600;
const H = 140;
const PAD = 8;

/**
 * Step chart of the price since purchase, with the purchase price as a dashed line.
 * Anything below the dashed line is a drop CashDiff can pay back.
 */
export default function PriceChart({
  prices,
  purchasePrice,
  purchasedAt,
  t,
}: {
  prices: PricePoint[];
  purchasePrice: number;
  purchasedAt: string;
  t: DashCopy["chart"];
}) {
  if (prices.length === 0) {
    return <p className="chart-empty">{t.empty}</p>;
  }

  const t0 = Math.min(Date.parse(purchasedAt), Date.parse(prices[0].at));
  const t1 = Math.max(Date.now(), t0 + 1);
  const values = [...prices.map((p) => p.price), purchasePrice];
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || hi * 0.1 || 1;
  const min = lo - span * 0.15;
  const max = hi + span * 0.15;

  const r = (n: number) => Math.round(n * 10) / 10;
  const x = (t: number) => r(PAD + ((t - t0) / (t1 - t0)) * (W - 2 * PAD));
  const y = (v: number) => r(PAD + (1 - (v - min) / (max - min)) * (H - 2 * PAD));

  let d = "";
  prices.forEach((p, i) => {
    const px = x(Math.max(Date.parse(p.at), t0));
    const py = y(p.price);
    d += i === 0 ? `M${px},${py}` : `H${px}V${py}`;
  });
  d += `H${x(t1)}`;
  // The area between the price line and the purchase line, only where the price is lower:
  // fill everything above the price line, clipped to below the purchase line.
  const gain = `${d}V0H${x(t0)}Z`;
  const yPaid = y(purchasePrice);
  const clipId = `below-${purchasePrice}-${prices.length}-${Date.parse(purchasedAt)}`;

  const latest = prices[prices.length - 1].price;
  const lowest = Math.min(...prices.map((p) => p.price));
  const drop = purchasePrice - lowest;

  return (
    <figure className="chart">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={t.aria(formatTry(latest), formatTry(purchasePrice), formatTry(lowest))}
      >
        <defs>
          <clipPath id={clipId}>
            <rect x={0} y={yPaid} width={W} height={H - yPaid} />
          </clipPath>
        </defs>
        <path className="chart-gain" d={gain} clipPath={`url(#${clipId})`} />
        <line
          className="chart-purchase"
          x1={PAD}
          x2={W - PAD}
          y1={yPaid}
          y2={yPaid}
          vectorEffect="non-scaling-stroke"
        />
        <path className="chart-line" d={d} vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption>
        <span>
          {t.now} <b>{formatTry(latest)}</b>
        </span>
        <span>
          {t.paid} <b>{formatTry(purchasePrice)}</b>
        </span>
        <span className={drop > 0 ? "drop" : undefined}>
          {drop > 0 ? (
            <>
              {t.lowest} <b>{formatTry(lowest)}</b> (−{formatTry(drop)})
            </>
          ) : (
            t.noDrop
          )}
        </span>
      </figcaption>
    </figure>
  );
}
