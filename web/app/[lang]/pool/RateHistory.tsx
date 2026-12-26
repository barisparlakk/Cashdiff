import { formatTry } from "@/lib/money";
import { rateChart, type RatePoint } from "@/lib/rate-chart";
import { COINGECKO_USDC_URL } from "../../home-config";
import type { Lang } from "../../i18n-copy";
import type { PoolCopy } from "./copy";

const W = 600;
const H = 160;

/**
 * The live rate over the last 7 days: the agent's readings as a line, the pool's current
 * rate as a dashed line, and a tick for each reading the agent wrote to the pool.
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
    <section className="sec po-rate" aria-labelledby="rate-title">
      <div className="wrap">
        <div className="g">
          <h2 id="rate-title">{r.title}</h2>
          <p className="body">{r.lead}</p>
        </div>
        {!c ? (
          <p className="body po-intro">{r.empty}</p>
        ) : (
          <figure className="po-fig">
            <div role="img" aria-label={r.chartLabel(tl(c.lo), tl(c.hi))}>
              <div className="po-plot" aria-hidden="true">
                <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
                  <line x1="0" x2={W} y1={c.y(poolRate)} y2={c.y(poolRate)} className="po-poolline" />
                  <path d={c.line} className="po-line" />
                </svg>
                <span className="po-hi">{tl(c.axisHi)}</span>
                <span className="po-lo">{tl(c.axisLo)}</span>
              </div>
              <svg className="po-ticks" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
                {c.posted.map((p, i) => (
                  <line key={i} x1={(p.x / W) * 100} x2={(p.x / W) * 100} y1="0" y2="10" />
                ))}
              </svg>
              <div className="po-axis" aria-hidden="true">
                <span>{when(c.from)}</span>
                <span>{when(c.to)}</span>
              </div>
            </div>
            <figcaption>
              <ul className="po-keys">
                <li>
                  <i aria-hidden="true" />
                  {r.market}
                </li>
                <li>
                  <i className="po-dash" aria-hidden="true" />
                  {r.pool(formatTry(poolRate, lang))}
                </li>
                {c.posted.length > 0 && (
                  <li>
                    <i className="po-tick" aria-hidden="true" />
                    {r.posted}
                  </li>
                )}
              </ul>
              <p className="po-sum">
                {r.latest(tl(c.latest.kurus), when(c.latest.at))} {r.range(tl(c.lo), tl(c.hi))}
              </p>
              <a className="link" href={COINGECKO_USDC_URL} target="_blank" rel="noreferrer">
                {r.credit}
              </a>
            </figcaption>
          </figure>
        )}
      </div>
    </section>
  );
}
