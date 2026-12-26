import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { loadPool, type PolicySummary, type PoolState } from "@/lib/pool";
import type { RatePoint } from "@/lib/rate-chart";
import { loadRateHistory } from "@/lib/rates";
import RateHistory from "./RateHistory";
import {
  formatDuration,
  formatPercent,
  formatTry,
  formatUnixDate,
  formatUsdc,
} from "@/lib/money";
import { explorerUrl, PROGRAM_ID } from "@/lib/solana";
import { getLang, type LangParams } from "../../i18n";
import { pageMetadata } from "../../seo";
import { copy, type Lang } from "../../i18n-copy";
import { CoverHeader } from "../../photo/PhotoHeader";
import SitePage from "../../SitePage";
import { poolCopy, type PoolCopy } from "./copy";
import "./pool.css";

// Static page, rebuilt in the background at most once a minute: a payout shows up within a
// minute, and visitors never wait on devnet.
export const revalidate = 60;

export async function generateMetadata(props: LangParams): Promise<Metadata> {
  return pageMetadata("pool", await getLang(props));
}

const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;
const RECENT = 8;
const MARK = { active: "", paid: " pd", expired: " off" } as const;
const POOL_TIMEOUT_MS = 8_000; // the public devnet RPC can hang; show the error state instead

export default async function PoolPage(props: LangParams) {
  const lang = await getLang(props);
  const t = poolCopy[lang];

  let data: Awaited<ReturnType<typeof loadPool>> | null = null;
  const historyRead = loadRateHistory(); // in parallel; null if it can't be read
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    data = await Promise.race([
      loadPool(),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => {
          console.error(`pool page: loadPool timed out after ${POOL_TIMEOUT_MS} ms`);
          resolve(null);
        }, POOL_TIMEOUT_MS);
      }),
    ]);
  } catch (e) {
    console.error("pool page:", e);
  } finally {
    clearTimeout(timer);
  }
  const history = await historyRead;

  return (
    <SitePage lang={lang} current="pool" nav="photo">
      {!data ? (
        <CoverHeader photo="pool" alt="" className="po-hero">
          <h1>{t.title}</h1>
          <p className="msg bad po-error" role="alert">
            {t.error}
          </p>
        </CoverHeader>
      ) : (
        <Pool pool={data.pool} policies={data.policies} history={history} lang={lang} t={t} />
      )}
    </SitePage>
  );
}

function Pool({
  pool,
  policies,
  history,
  lang,
  t,
}: {
  pool: PoolState;
  policies: PolicySummary[];
  history: RatePoint[] | null;
  lang: Lang;
  t: PoolCopy;
}) {
  const usdc = (micro: number) => formatUsdc(micro, lang);
  const ratio = pool.maxExposureRatioBps / 10_000;
  const pct = formatPercent(ratio, lang);
  const limit = Math.floor(pool.reserves * ratio);
  const room = Math.max(limit - pool.outstandingExposure, 0);
  const used = limit > 0 ? Math.min(pool.outstandingExposure / limit, 1) : 0;
  const more = pool.capUsdc > 0 ? Math.floor(room / pool.capUsdc) : 0;

  const count = (s: PolicySummary["status"]) => policies.filter((p) => p.status === s).length;
  const [active, paid, expired] = [count("active"), count("paid"), count("expired")];
  const resolved = paid + expired;

  const accounts: [string, string][] = [
    [t.accounts.program, PROGRAM_ID?.toBase58() ?? ""],
    [t.accounts.pool, pool.address],
    [t.accounts.vault, pool.vault],
    [t.accounts.mint, pool.usdcMint],
    [t.accounts.agent, pool.agent],
  ];

  // The live rate's limits and last update, once the pool has them (docs/INTERFACES.md §11).
  const rateRule =
    pool.rateUpdatedTs && pool.maxRateChangeBps && pool.maxRateAgeSecs
      ? {
          label: t.rules.rate.label,
          body: t.rateLive(
            formatPercent(pool.maxRateChangeBps / 10_000, lang),
            formatDuration(pool.maxRateAgeSecs, lang),
            new Date(pool.rateUpdatedTs * 1000).toLocaleString(lang === "tr" ? "tr-TR" : "en-GB", {
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
              timeZone: "Europe/Istanbul",
            }),
          ),
        }
      : t.rules.rate;

  const rules: [string, { label: string; body: string }][] = [
    [t.ratePerUsdc(formatTry(pool.kurusPerUsdc, lang)), rateRule],
    [usdc(pool.capUsdc), t.rules.cap],
    [formatDuration(pool.policyDurationSecs, lang), t.rules.duration],
    [
      formatDuration(pool.minAttestationGapSecs, lang),
      // The gap is shortened on devnet for testing; say so next to the 24h rule on the front page.
      pool.minAttestationGapSecs < 86_400
        ? { ...t.rules.gap, body: `${t.rules.gap.body} ${t.gapDevnet}` }
        : t.rules.gap,
    ],
    [formatDuration(pool.claimGraceSecs, lang), t.rules.grace],
    [pct, t.rules.ratio],
  ];

  const time = new Date().toLocaleTimeString(lang === "tr" ? "tr-TR" : "en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Istanbul",
  });

  const reserves = usdc(pool.reserves);

  return (
    <>
      <CoverHeader
        photo="pool"
        alt=""
        className="po-hero"
        foot={
          <div className="po-foot">
            {/* The figure shrinks with its length, so large reserves stay on one line. */}
            <dl className="po-res" style={{ "--n": reserves.length } as CSSProperties}>
              <dt>{copy[lang].liveStrip.reserves}</dt>
              <dd>{reserves}</dd>
            </dl>
            <p className="po-readat">{t.readAt(time)}</p>
          </div>
        }
      >
        <h1>{t.title}</h1>
        <p>{t.lead}</p>
      </CoverHeader>

      <section className="sec" aria-labelledby="usage-title">
        <div className="wrap g">
          <div>
            <h2 id="usage-title">{t.usageTitle}</h2>
            <p className="body po-intro">{t.usageBody(pct)}</p>
          </div>
          <div>
            <p className="po-pct">{formatPercent(used, lang)}</p>
            <div
              className="po-meter"
              role="meter"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(used * 100)}
              aria-valuetext={formatPercent(used, lang)}
              aria-label={t.usageTitle}
            >
              <i style={{ width: `${Math.max(used * 100, used > 0 ? 1.5 : 0)}%` }} />
            </div>
            <p className="small">{t.usageOf(usdc(pool.outstandingExposure), usdc(limit))}</p>
            <dl className="rows kv po-led">
              <div>
                <dt>{t.limit(pct)}</dt>
                <dd>{usdc(limit)}</dd>
              </div>
              <div>
                <dt>{t.promised}</dt>
                <dd>
                  <span aria-hidden="true">− </span>
                  {usdc(pool.outstandingExposure)}
                </dd>
              </div>
              <div>
                <dt>{t.room}</dt>
                <dd>{usdc(room)}</dd>
              </div>
            </dl>
            <p className="small">
              {pool.capUsdc > 0 && more === 0 ? t.roomFull : t.roomCaption(more, usdc(pool.capUsdc))}
            </p>
          </div>
        </div>
      </section>

      {history && <RateHistory points={history} poolRate={pool.kurusPerUsdc} lang={lang} t={t} />}

      <section className="sec wall" aria-labelledby="rules-title">
        <div className="wrap">
          <h2 id="rules-title">{t.rulesTitle}</h2>
          <dl className="po-rules">
            {rules.map(([value, rule]) => (
              <div key={rule.label}>
                <dt>{rule.label}</dt>
                <dd className="po-val">{value}</dd>
                <dd className="body">{rule.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="sec" aria-labelledby="numbers-title">
        <div className="wrap g">
          <h2 id="numbers-title">{t.numbersTitle}</h2>
          <dl className="figs po-figs">
            <div>
              <dt>{t.totalPolicies}</dt>
              <dd>{pool.policyCount}</dd>
            </div>
            <div>
              <dt>{t.active}</dt>
              <dd>{active}</dd>
            </div>
            <div>
              <dt>{t.paid}</dt>
              <dd>{paid}</dd>
            </div>
            <div>
              <dt>{t.expired}</dt>
              <dd>{expired}</dd>
            </div>
            <div>
              <dt>{t.totalPaid}</dt>
              <dd>{usdc(pool.totalPaid)}</dd>
            </div>
            <div>
              <dt>{t.dropRate}</dt>
              <dd>{resolved > 0 ? formatPercent(paid / resolved, lang) : "—"}</dd>
              <dd className="po-figure-note">{resolved > 0 ? t.dropRateNote : t.dropRateNone}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="sec po-recent" aria-labelledby="recent-title">
        <div className="wrap">
          <h2 id="recent-title">{t.recentTitle}</h2>
          {policies.length === 0 ? (
            <p className="body po-intro">{t.noPolicies}</p>
          ) : (
            <table className="stack po-tab">
              <thead>
                <tr>
                  <th scope="col">{t.col.date}</th>
                  <th scope="col" className="po-num">
                    {t.col.price}
                  </th>
                  <th scope="col" className="po-num">
                    {t.col.cap}
                  </th>
                  <th scope="col">{t.col.status}</th>
                  <th scope="col" className="po-num">
                    {t.col.payout}
                  </th>
                  <th scope="col">{t.col.link}</th>
                </tr>
              </thead>
              <tbody>
                {policies.slice(0, RECENT).map((p) => (
                  <tr key={p.address}>
                    <th scope="row">{formatUnixDate(p.startTs, lang, "Europe/Istanbul")}</th>
                    <td className="po-num" data-l={t.col.price}>
                      {formatTry(p.purchasePrice, lang)}
                    </td>
                    <td className="po-num" data-l={t.col.cap}>
                      {usdc(p.capUsdc)}
                    </td>
                    <td data-l={t.col.status}>
                      <span className={`stat${MARK[p.status]}`}>{t.status[p.status]}</span>
                    </td>
                    <td className={p.payoutUsdc > 0 ? "po-num po-paid" : "po-num no"} data-l={t.col.payout}>
                      {p.payoutUsdc > 0 ? usdc(p.payoutUsdc) : "—"}
                    </td>
                    <td data-l={t.col.link}>
                      <a
                        className="po-acct"
                        href={explorerUrl("address", p.address)}
                        target="_blank"
                        rel="noreferrer"
                        translate="no"
                      >
                        {short(p.address)}
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section className="sec night dark po-chain" aria-labelledby="chain-title">
        <div className="wrap g">
          <div>
            <h2 id="chain-title">{t.chainTitle}</h2>
            <p className="body po-intro">{t.chainBody}</p>
          </div>
          <div>
            <dl className="rows kv">
              {accounts.map(([label, address]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>
                    <a
                      className="po-acct"
                      href={explorerUrl("address", address)}
                      target="_blank"
                      rel="noreferrer"
                      translate="no"
                    >
                      {short(address)}
                    </a>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="small po-intro">{t.readAt(time)}</p>
          </div>
        </div>
      </section>
    </>
  );
}
