import { formatTry } from "@/lib/money";
import { rateChart, type RatePoint } from "@/lib/rate-chart";
import { COINGECKO_USDC_URL } from "../../home-config";
import type { Lang } from "../../i18n-copy";
import type { PoolCopy } from "./copy";

const W = 600;
const H = 160;

/**
 * The live rate over the last 7 days: the agent's readings as a line, the pool's current
 * rate as a dashed line, and a dot for each reading the agent wrote to the pool.
 */
export default function RateHistory({
  points,
  poolRate,
  lang,
  t,
}: {
  points: RatePoint[];
  poolRate: number;
  lang: Lang;
  t: PoolCopy;
}) {
  const r = t.rateHistory;
  const c = rateChart(points, W, H, [poolRate]);
  const tl = (kurus: number) => formatTry(Math.round(kurus), lang);
  const when = (iso: string) =>
    new Date(iso).toLocaleString(lang === "tr" ? "tr-TR" : "en-GB", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Europe/Istanbul",
    });

  return (
    <section className="pool-section" aria-labelledby="rate-title">
      <h2 id="rate-title">{r.title}</h2>
      <p className="pool-lead">{r.lead}</p>
      {!c ? (
        <p className="muted">{r.empty}</p>
      ) : (
        <figure className="rate-history">
          <div className="chart-plot rate-plot" role="img" aria-label={r.chartLabel(tl(c.lo), tl(c.hi))}>
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
              <line x1="0" x2={W} y1={c.y(poolRate)} y2={c.y(poolRate)} className="rate-pool" />
              <path d={c.line} className="rate-line" />
            </svg>
            {c.posted.map((p, i) => (
              <span key={i} className="rate-dot" style={{ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%` }} />
            ))}
            <span className="rate-axis-hi" aria-hidden="true">
              {tl(c.axisHi)}
            </span>
            <span className="rate-axis-lo" aria-hidden="true">
              {tl(c.axisLo)}
            </span>
          </div>
          <div className="chart-axis" aria-hidden="true">
            <span>{when(c.from)}</span>
            <span>{when(c.to)}</span>
          </div>
          <figcaption>
            <span className="rate-key rate-key-line">{r.market}</span>
            <span className="rate-key rate-key-pool">{r.pool(formatTry(poolRate, lang))}</span>
            {c.posted.length > 0 && <span className="rate-key rate-key-posted">{r.posted}</span>}
          </figcaption>
          <p className="rate-summary">
            {r.latest(tl(c.latest.kurus), when(c.latest.at))} {r.range(tl(c.lo), tl(c.hi))}
          </p>
          <p className="rate-credit muted">
            <a href={COINGECKO_USDC_URL} target="_blank" rel="noreferrer">
              {r.credit}
            </a>
          </p>
        </figure>
      )}
    </section>
  );
}
