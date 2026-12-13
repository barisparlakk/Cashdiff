import Link from "next/link";
import { formatTry, formatUsdc } from "@/lib/money";
import DropRuleChart from "../../DropRuleChart";
import { TESTER_COUNT } from "../../home-config";
import { confirmationGap, poolStats } from "../../pool-stats";
import { getLang, type LangParams } from "../../i18n";
import { copy } from "../../i18n-copy";
import { pageMetadata } from "../../seo";
import SitePage from "../../SitePage";

export const revalidate = 60;

export async function generateMetadata(props: LangParams) {
  return pageMetadata("how-it-works", await getLang(props));
}

export default async function HowItWorks(props: LangParams) {
  const [lang, stats] = await Promise.all([getLang(props), poolStats()]);
  const t = copy[lang];
  const { liveGap, isShortDevnetGap } = confirmationGap(stats, lang);

  return (
    <SitePage lang={lang} current="how">
      <section className="home-section" id="how" aria-labelledby="how-title">
        <h1 id="how-title">{t.how.title}</h1>
        <ol className="home-steps">
          {t.how.steps.map((s) => (
            <li key={s.title}>
              <h2>{s.title}</h2>
              <p>{s.body}</p>
            </li>
          ))}
        </ol>
        <div className="drop-rule">
          <DropRuleChart t={t.how.chart} />
          <div>
            <h2>{t.how.why.title}</h2>
            <p>{t.how.why.body}</p>
            <p className="drop-rule-note">
              {liveGap ? (
                isShortDevnetGap ? t.how.why.devnetGap(liveGap) : t.how.why.normalGap(liveGap)
              ) : (
                <>
                  {t.how.why.offlineGap}{" "}
                  <Link href="/pool">{t.how.why.poolLink}</Link>
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      <section className="home-section" id="numbers" aria-labelledby="numbers-title">
        <h2 id="numbers-title">{t.numbers.title}</h2>
        <div className="home-numbers">
          <div>
            <h3>{t.numbers.dataTitle}</h3>
            <dl className="home-ledger">
              {t.numbers.facts.map(([label, value]) => (
                <div className="ledger-row" key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <p className="home-note">{t.numbers.dataNote}</p>
          </div>
          <div>
            <h3>{t.numbers.liveTitle}</h3>
            {stats ? (
              <>
                <dl className="home-ledger">
                  <div className="ledger-row">
                    <dt>{t.numbers.live.reserves}</dt>
                    <dd>{formatUsdc(stats.reserves, lang)}</dd>
                  </div>
                  <div className="ledger-row">
                    <dt>{t.numbers.live.active}</dt>
                    <dd>{stats.active}</dd>
                  </div>
                  <div className="ledger-row">
                    <dt>{t.numbers.live.paid}</dt>
                    <dd>{formatUsdc(stats.totalPaid, lang)}</dd>
                  </div>
                  <div className="ledger-row">
                    <dt>{t.numbers.live.rate}</dt>
                    <dd>{t.numbers.ratePerUsdc(formatTry(stats.kurusPerUsdc, lang))}</dd>
                  </div>
                  {liveGap && (
                    <div className="ledger-row">
                      <dt>{t.numbers.live.gap}</dt>
                      <dd>{liveGap}</dd>
                    </div>
                  )}
                  <div className="ledger-row">
                    <dt>{t.numbers.live.cap}</dt>
                    <dd>{t.numbers.capValue}</dd>
                  </div>
                  {TESTER_COUNT !== null && (
                    <div className="ledger-row">
                      <dt>{t.numbers.live.testers}</dt>
                      <dd>{TESTER_COUNT}</dd>
                    </div>
                  )}
                </dl>
                <p className="home-note">
                  {t.numbers.liveNote} <Link href="/pool">{t.numbers.poolLink}</Link>
                </p>
              </>
            ) : (
              <>
                <dl className="home-ledger">
                  {t.numbers.offlineRules.map(([label, value]) => (
                    <div className="ledger-row" key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
                <p className="home-note">
                  {t.numbers.offlineBody} <Link href="/pool">{t.numbers.poolLink}</Link>
                </p>
              </>
            )}
          </div>
        </div>
      </section>
    </SitePage>
  );
}
