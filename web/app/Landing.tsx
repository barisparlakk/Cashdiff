import Link from "next/link";
import { formatTry, formatUsdc } from "@/lib/money";
import { demoStoreUrl } from "./[lang]/app/copy";
import { COINGECKO_USDC_URL, exampleRateLabel, exampleReceipt } from "./home-config";
import { copy, type Lang } from "./i18n-copy";
import { confirmationGap, type PoolStats } from "./pool-stats";
import SitePage from "./SitePage";
import WaitlistForm from "./WaitlistForm";

export default function Landing({ lang, stats }: { lang: Lang; stats: PoolStats | null }) {
  const t = copy[lang];
  const storeUrl = demoStoreUrl(lang);
  const example = exampleReceipt(lang, stats?.kurusPerUsdc);
  const { liveGap, isShortDevnetGap } = confirmationGap(stats, lang);

  return (
    <SitePage lang={lang} current="home">
      <section className="home-hero">
        <div>
          <h1>{t.hero.title}</h1>
          <p className="home-lead">{t.hero.lead}</p>
          <div className="home-actions">
            <Link className="btn" href="/start#seeker">
              {t.hero.androidCta}
            </Link>
            <a className="btn btn-quiet" href={storeUrl} target="_blank" rel="noreferrer">
              {t.hero.tryDemo}
            </a>
          </div>
          <p className="home-hero-sub">
            <Link className="home-hero-link" href="/app">
              {t.hero.openApp}
            </Link>
            <span aria-hidden="true">·</span>
            <span>{t.hero.devnet}</span>
          </p>
        </div>
        <figure className="ledger home-receipt">
          <dl>
            <div className="ledger-row">
              <dt>{t.hero.receipt.paid}</dt>
              <dd>{example.paid}</dd>
            </div>
            <div className="ledger-row">
              <dt>{t.hero.receipt.qualifying}</dt>
              <dd>
                <span className="ledger-op" aria-hidden="true">
                  −
                </span>
                {example.qualifying}
              </dd>
            </div>
            <div className="ledger-row ledger-total">
              <dt>
                {t.hero.receipt.diff}
                <span className="tri" aria-hidden="true" />
              </dt>
              <dd>{example.diff}</dd>
            </div>
          </dl>
          <figcaption>
            <span className="ledger-usdc">{t.hero.receipt.usdc(formatUsdc(example.payout, lang))}</span>
            <span>{t.hero.receipt.caption(exampleRateLabel())}</span>
          </figcaption>
        </figure>
      </section>

      <section className="home-strip" aria-label={t.liveStrip.label}>
        {stats ? (
          <>
            <dl className="home-strip-stats">
              <div>
                <dt>{t.liveStrip.reserves}</dt>
                <dd>{formatUsdc(stats.reserves, lang)}</dd>
              </div>
              <div>
                <dt>{t.liveStrip.active}</dt>
                <dd>{stats.active}</dd>
              </div>
              <div>
                <dt>{t.liveStrip.paid}</dt>
                <dd>{formatUsdc(stats.totalPaid, lang)}</dd>
              </div>
              <div>
                <dt>{t.liveStrip.rate}</dt>
                <dd>{t.numbers.ratePerUsdc(formatTry(stats.kurusPerUsdc, lang))}</dd>
              </div>
            </dl>
            <div className="home-strip-meta">
              <span>
                {isShortDevnetGap && liveGap
                  ? t.liveStrip.devnetGap(liveGap)
                  : liveGap
                    ? t.liveStrip.normalGap(liveGap)
                    : null}
              </span>
              <Link href="/pool">{t.liveStrip.poolLink}</Link>
            </div>
          </>
        ) : (
          <div className="home-strip-offline">
            <p>{t.liveStrip.offline} <Link href="/how-it-works">{t.teasers.rules}</Link></p>
            <Link href="/pool">{t.liveStrip.poolLink}</Link>
          </div>
        )}
      </section>

      <ul className="home-lines home-teasers">
        <li>
          <h2>{t.how.title}</h2>
          <ol className="guide-steps">
            {t.how.steps.map((step) => <li key={step.title}>{step.title}</li>)}
          </ol>
          <Link href="/how-it-works">{t.teasers.rules}</Link>
        </li>
        <li>
          <h2>{t.seeker.title}</h2>
          <ul className="seeker-grid">
            {t.seeker.features.map((item, idx) => (
              <li key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.short}</p>
                {idx === 2 && (
                  <p className="seeker-credit">
                    <a href={COINGECKO_USDC_URL} target="_blank" rel="noreferrer">
                      {t.seeker.coingeckoCredit}
                    </a>
                  </p>
                )}
              </li>
            ))}
          </ul>
          <Link href="/start#seeker">{t.teasers.setup}</Link>
        </li>
      </ul>
      <section className="seeker-setup" id="start">
        <h2>{t.nav.start}</h2>
        <p>{t.teasers.start}</p>
        {/* Older Android builds still link to /#faq. */}
        <p id="faq">
          {t.teasers.questions}{" "}
          <Link className="seeker-setup-link" href="/faq">{t.teasers.faqLink}</Link>
        </p>
        <p>
          {t.teasers.stores}{" "}
          <Link className="seeker-setup-link" href="/faq#feedback">{t.teasers.storesLink}</Link>
        </p>
        <div className="seeker-setup-actions">
          <Link className="btn" href="/start">{t.teasers.guide}</Link>
          <Link className="seeker-setup-link" href="/about">{t.judges.title}</Link>
        </div>
      </section>

      <section className="home-section home-join" id="join" aria-labelledby="join-title">
        <h2 id="join-title">{t.join.title}</h2>
        <p>{t.join.body}</p>
        <WaitlistForm t={t.waitlist} />
      </section>
    </SitePage>
  );
}
