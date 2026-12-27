import Link from "@/app/SiteLink";
import { formatTry, formatUsdc } from "@/lib/money";
import DropRuleChart from "../../DropRuleChart";
import { REPO_URL, TESTER_COUNT } from "../../home-config";
import { confirmationGap, formatReadAt, poolStats } from "../../pool-stats";
import { getLang, type LangParams } from "../../i18n";
import { copy } from "../../i18n-copy";
import PhonePanel from "../../pages/PhonePanel";
import { PhotoHeader } from "../../photo/PhotoHeader";
import { AppScreen, PhoneFrame } from "../../photo/screens";
import { pageMetadata } from "../../seo";
import SitePage from "../../SitePage";
import "../../pages/how.css";

export const revalidate = 60;

const ALT = {
  tr: "Güneş alan bir rafta, korunan bir alışverişi gösteren telefon",
  en: "A phone on a sunlit shelf showing a protected purchase in CashDiff",
};

// One phone screen per step, in the order of t.how.steps.
const SCREENS = ["track", "watch", "hero"] as const;

export async function generateMetadata(props: LangParams) {
  return pageMetadata("how-it-works", await getLang(props));
}

function Figures({ rows }: { rows: (readonly [string, string | number])[] }) {
  return (
    <dl className="figs hw-figs">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default async function HowItWorks(props: LangParams) {
  const [lang, stats] = await Promise.all([getLang(props), poolStats()]);
  const t = copy[lang];
  const { liveGap, isShortDevnetGap } = confirmationGap(stats, lang);
  // The first sentence of the reason is set large, the rest as body text.
  const first = t.how.why.body.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? t.how.why.body;
  const rest = t.how.why.body.slice(first.length).trim();

  const live: [string, string | number][] = stats
    ? [
        [t.numbers.live.reserves, formatUsdc(stats.reserves, lang)],
        [t.numbers.live.paid, formatUsdc(stats.totalPaid, lang)],
        [t.numbers.live.active, stats.active],
        [t.numbers.live.rate, t.numbers.ratePerUsdc(formatTry(stats.kurusPerUsdc, lang))],
        ...(liveGap ? [[t.numbers.live.gap, liveGap] as [string, string]] : []),
        [t.numbers.live.cap, t.numbers.capValue],
        ...(TESTER_COUNT !== null ? [[t.numbers.live.testers, TESTER_COUNT] as [string, number]] : []),
      ]
    : [];

  return (
    <SitePage lang={lang} current="how" nav="photo">
      <PhotoHeader photo="how" size="sub" alt={ALT[lang]} screen={<AppScreen screen="watch" lang={lang} />}>
        <h1>{t.how.title}</h1>
        <p>{t.hero.lead}</p>
      </PhotoHeader>

      <section className="sec hw-steps" id="how">
        {t.how.steps.map((step, i) => (
          <div className="wrap g" key={step.title}>
            <div>
              <h2>{step.title}</h2>
              <p className="body">{step.body}</p>
            </div>
            <PhonePanel crop={SCREENS[i]}>
              <PhoneFrame>
                <AppScreen screen={SCREENS[i]} lang={lang} />
              </PhoneFrame>
            </PhonePanel>
          </div>
        ))}
      </section>

      <section className="sec wall hw-why" aria-labelledby="why-title">
        <div className="wrap">
          <div className="g">
            <h2 id="why-title">{t.how.why.title}</h2>
            <div>
              <p className="big">{first}</p>
              <p className="body">{rest}</p>
            </div>
          </div>
          <DropRuleChart t={t.how.chart} />
          <p className="small hw-gap">
            {liveGap
              ? isShortDevnetGap ? t.how.why.devnetGap(liveGap) : t.how.why.normalGap(liveGap)
              : t.how.why.offlineGap}
          </p>
          <Link className="link" href="/pool">{t.how.why.poolLink}</Link>
        </div>
      </section>

      <section className="sec" id="numbers" aria-labelledby="numbers-title">
        <div className="wrap">
          <h2 id="numbers-title">{t.numbers.dataTitle}</h2>
          <Figures rows={[...t.numbers.facts]} />
          <p className="small hw-note">{t.numbers.dataNote}</p>
          <a className="link" href={`${REPO_URL}/blob/main/docs/DROP_ANALYSIS.md`} target="_blank" rel="noreferrer">
            {lang === "tr" ? "Yöntemi ve sonuçları inceleyin" : "Read the method and results"}
          </a>
        </div>
      </section>

      <section className="sec night dark" aria-labelledby="live-title">
        <div className="wrap">
          <h2 id="live-title">{t.numbers.liveTitle}</h2>
          <Figures rows={stats ? live : [...t.numbers.offlineRules]} />
          <p className="small hw-note">
            {stats ? <>
              {t.numbers.liveNote} {t.numbers.readAt}{" "}
              <time dateTime={stats.readAt}>{formatReadAt(stats.readAt, lang)}</time>
            </> : t.numbers.offlineBody}
          </p>
          <Link className="link" href="/pool">{t.numbers.poolLink}</Link>
        </div>
      </section>
    </SitePage>
  );
}
