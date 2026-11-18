import type { PricePoint } from "@/lib/items";
import { formatTry } from "@/lib/supabase";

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
}: {
  prices: PricePoint[];
  purchasePrice: number;
  purchasedAt: string;
}) {
  if (prices.length === 0) {
    return <p className="chart-empty">No price readings yet. The agent checks prices daily.</p>;
  }

  const t0 = Math.min(Date.parse(purchasedAt), Date.parse(prices[0].at));
  const t1 = Math.max(Date.now(), t0 + 1);
  const values = [...prices.map((p) => p.price), purchasePrice];
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || hi * 0.1 || 1;
  const min = lo - span * 0.15;
  const max = hi + span * 0.15;

  const x = (t: number) => PAD + ((t - t0) / (t1 - t0)) * (W - 2 * PAD);
  const y = (v: number) => PAD + (1 - (v - min) / (max - min)) * (H - 2 * PAD);

  let d = "";
  prices.forEach((p, i) => {
    const px = x(Math.max(Date.parse(p.at), t0));
    const py = y(p.price);
    d += i === 0 ? `M${px},${py}` : `H${px}V${py}`;
  });
  d += `H${x(t1)}`;

  const latest = prices[prices.length - 1].price;
  const lowest = Math.min(...prices.map((p) => p.price));
  const drop = purchasePrice - lowest;

  return (
    <figure className="chart">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`Price now ${formatTry(latest)}, bought at ${formatTry(purchasePrice)}, lowest ${formatTry(lowest)}`}
      >
        <line
          className="chart-purchase"
          x1={PAD}
          x2={W - PAD}
          y1={y(purchasePrice)}
          y2={y(purchasePrice)}
          vectorEffect="non-scaling-stroke"
        />
        <path className="chart-line" d={d} vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption>
        <span>
          Now <b>{formatTry(latest)}</b>
        </span>
        <span>
          Paid <b>{formatTry(purchasePrice)}</b>
        </span>
        <span className={drop > 0 ? "drop" : undefined}>
          {drop > 0 ? (
            <>
              Lowest <b>{formatTry(lowest)}</b> (−{formatTry(drop)})
            </>
          ) : (
            "No drop yet"
          )}
        </span>
      </figcaption>
    </figure>
  );
}
