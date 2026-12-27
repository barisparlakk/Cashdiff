import Link from "@/app/SiteLink";
import type { CSSProperties } from "react";
import { formatTry, formatUsdc } from "@/lib/money";
import { demoStoreUrl } from "./[lang]/app/copy";
import { COINGECKO_USDC_URL } from "./home-config";
import DayChart from "./home/DayChart";
import FxChart from "./home/FxChart";
import { homeCopy } from "./home/home-copy";
import Lane from "./home/Lane";
import Steps from "./home/Steps";
import { copy, type Lang } from "./i18n-copy";
import { PhotoHeader } from "./photo/PhotoHeader";
import { AppScreen } from "./photo/screens";
import wall from "./photos/wall.webp";
import { confirmationGap, formatReadAt, type PoolStats } from "./pool-stats";
import SitePage from "./SitePage";
import SiteIcon from "./SiteIcon";
import WaitlistForm from "./WaitlistForm";
import "./home/home.css";
import "./home/how.css";

export default function Landing({ lang, stats }: { lang: Lang; stats: PoolStats | null }) {
  const t = copy[lang];
  const h = homeCopy[lang];
  const { liveGap, isShortDevnetGap } = confirmationGap(stats, lang);
  // The slogan breaks after its first half.
  const cut = t.hero.title.indexOf(lang === "tr" ? "," : "?") + 1;
  const { stores } = h;
  const rows = [
    [stores.demo, stores.protects, stores.protects],
    ["Vatan Bilgisayar", stores.protects, stores.records],
    ["MediaMarkt", stores.protects, stores.records],
    ["Hepsiburada", stores.unsupported, stores.records],
  ];
  // Use the same fee, returns and privacy answers as the FAQ.
  const questions = [h.faq.real, t.faq.items[2], h.faq.amount, h.faq.later, t.faq.items[11], t.faq.items[10]];

  return (
    <SitePage lang={lang} current="home" nav="photo">
      <PhotoHeader photo="hero" className="hm-hero" empty alt={h.heroAlt} screen={<AppScreen screen="hero" lang={lang} live />}>
        <h1>
          {t.hero.title.slice(0, cut)}
          <br />
          {t.hero.title.slice(cut).trim()}
        </h1>
        <p className="hm-intro">{t.hero.lead}</p>
        <div className="acts">
          <Link className="btn" href="/start#seeker">
            <SiteIcon name="seeker" size={21} />
            {t.hero.androidCta}
          </Link>
          <a className="btn q" href={demoStoreUrl(lang)} target="_blank" rel="noreferrer">
            {t.hero.tryDemo}
            <SiteIcon name="external" size={18} />
          </a>
        </div>
        <p className="note">
          <span>{t.hero.devnet}</span>
          <Link href="/start#demo">{t.hero.setup}</Link>
        </p>
      </PhotoHeader>

      <section className="sec hm-how" id="how" style={{ "--hm-wall": `url(${wall.src})` } as CSSProperties}>
        <Steps lang={lang} title={t.how.title} steps={t.how.steps.map(({ title }, i) => ({ title, body: h.stepSummary[i] }))} />
      </section>

      <section className="sec hm-day">
        <DayChart lang={lang} />
      </section>

      <section className="sec hm-why">
        <div className="wrap g">
          <h2>{t.how.why.title}</h2>
          <div>
            <p className="hm-why-lead">{t.how.why.body}</p>
            <div className="hm-lanes">
              <div className="hm-lane">
                <Lane line="M0 14H70V64H330V14H700" />
                <b>{h.lanes.briefly}</b>
                <span>{h.lanes.notPaid}</span>
              </div>
              <div className="hm-lane">
                <Lane line="M0 14H70V64H700" band />
                <b>{h.lanes.held}</b>
                <span className="pay">{h.lanes.paid}</span>
              </div>
            </div>
            <p className="small hm-gap">
              {isShortDevnetGap && liveGap
                ? t.how.why.devnetGap(liveGap)
                : liveGap
                  ? t.how.why.normalGap(liveGap)
                  : t.how.why.offlineGap}
            </p>
          </div>
        </div>
      </section>

      <section className="sec night dark hm-fx">
        <div className="wrap g">
          <div>
            <h2>{h.fx.title}</h2>
            <p className="lead">{h.fx.lead}</p>
            <p className="hm-verdict">{h.fx.verdict}</p>
          </div>
          <div>
            <FxChart t={h.fx} />
            <div className="hm-cap small">
              <span>{h.fx.example}</span>
              <a href={COINGECKO_USDC_URL} target="_blank" rel="noreferrer">
                {t.seeker.coingeckoCredit}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Older app builds link to /#start. */}
      <section className="sec" id="start">
        <div className="wrap g">
          <h2>{stores.title}</h2>
          <div>
            <table className="stack">
              <thead>
                <tr>
                  {stores.cols.map((col) => (
                    <th scope="col" key={col}>
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(([name, ...cells]) => (
                  <tr key={name}>
                    <th scope="row">{name}</th>
                    {cells.map((cell, i) => (
                      <td key={i} data-l={stores.cols[i + 1]} className={cell === stores.protects ? undefined : "no"}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="small hm-after">{stores.note}</p>
            <Link className="link" href="/start">
              {t.teasers.guide}
            </Link>
          </div>
        </div>
        <div className="wrap">
          <Link href="/stores" className="hm-pilot">
            <span className="hm-for"><SiteIcon name="store" size={23} />{t.nav.stores}</span>
            <span className="hm-question">{t.teasers.stores}</span>
            <span className="hm-invite">{t.teasers.storesLink}<SiteIcon name="right" /></span>
          </Link>
        </div>
      </section>

      <section className="sec wall hm-pool">
        <div className="wrap">
          <div className="hm-pool-head">
            <div>
              <h2>{h.pool.title}</h2>
              <p className="lead">{h.pool.lead}</p>
            </div>
            <Link className="link" href="/pool">
              {t.liveStrip.poolLink}
            </Link>
          </div>
          {stats ? (
            <>
              <dl className="figs">
                <div>
                  <dt>{t.liveStrip.reserves}</dt>
                  <dd>{formatUsdc(stats.reserves, lang)}</dd>
                </div>
                <div>
                  <dt>{t.liveStrip.paid}</dt>
                  <dd>{formatUsdc(stats.totalPaid, lang)}</dd>
                </div>
                <div>
                  <dt>{t.liveStrip.active}</dt>
                  <dd>{stats.active}</dd>
                </div>
                <div>
                  <dt>{t.liveStrip.rate}</dt>
                  <dd>{t.numbers.ratePerUsdc(formatTry(stats.kurusPerUsdc, lang))}</dd>
                </div>
              </dl>
              <p className="small hm-pool-note">
                {h.pool.note} {t.numbers.readAt}{" "}
                <time dateTime={stats.readAt}>{formatReadAt(stats.readAt, lang)}</time>
              </p>
            </>
          ) : (
            <p className="hm-offline">{t.liveStrip.offline}</p>
          )}
        </div>
      </section>

      {/* Older Android builds link to /#faq. */}
      <section className="sec hm-faq" id="faq">
        <div className="wrap g">
          <h2>{h.faq.title}</h2>
          <div className="qa">
            {questions.map((item, i) => (
              <details key={item.q} open={i === 0}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
            <Link className="link" href="/faq">
              {t.teasers.faqLink}
            </Link>
          </div>
        </div>
      </section>

      <PhotoHeader photo="eve" id="join" className="hm-join dark" alt="" screen={<AppScreen screen="list" lang={lang} />}>
        <h2>{t.join.title}</h2>
        <p className="hm-join-lead">{t.join.body}</p>
        <WaitlistForm t={t.waitlist} />
      </PhotoHeader>
    </SitePage>
  );
}
