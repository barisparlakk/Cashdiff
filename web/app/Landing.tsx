import Link from "next/link";
import { formatTry, formatUsdc } from "@/lib/money";
import { demoStoreUrl } from "./[lang]/app/copy";
import { COINGECKO_USDC_URL, exampleRateLabel, exampleReceipt } from "./home-config";
import { copy, type Lang } from "./i18n-copy";
import { confirmationGap, formatReadAt, type PoolStats } from "./pool-stats";
import SitePage from "./SitePage";
import StepPictures from "./StepPictures";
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
          <p className="home-hero-devnet">{t.hero.devnet}</p>
          <p className="home-hero-sub">
            <Link className="home-hero-link" href="/app">
              {t.hero.openApp}
            </Link>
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

      <section className="home-section home-story" aria-labelledby="how-title">
        <h2 id="how-title">{t.homeHow.title}</h2>
        <ol className="story-steps">
          {t.homeHow.steps.map((step, idx) => (
            <li key={step.title}>
              <StepPictures
                step={idx as 0 | 1 | 2}
                lang={lang}
                example={example}
                t={t.homeHow.picture}
                label={step.pictureLabel}
              />
              <div className="story-step-copy">
                <h3>
                  <span className="story-step-num" aria-hidden="true">
                    {idx + 1}
                  </span>
                  <span>{step.title}</span>
                </h3>
                <p>{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="story-foot">
          <p>{t.homeHow.note}</p>
          <Link href="/how-it-works">{t.teasers.rules}</Link>
        </div>
      </section>

      <section className="home-today" aria-labelledby="today-title">
        <h2 id="today-title">{t.today.title}</h2>
        <div className="home-today-grid">
          <div>
            <h3>{t.today.liveTitle}</h3>
            <ul className="today-list today-list-live">
              {t.today.live.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3>{t.today.nextTitle}</h3>
            <ul className="today-list today-list-next">
              {t.today.next.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <div className="home-app-stores">
        <div className="home-card home-seeker-card">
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
          <Link className="home-card-cta" href="/start#seeker">
            {t.teasers.setup}
          </Link>
        </div>

        <div className="home-card home-stores-card">
          <h2>{t.homeStores.title}</h2>
          <p>{t.homeStores.body}</p>
          <Link className="btn" href="/faq#feedback">
            {t.homeStores.button}
          </Link>
        </div>
      </div>

      <section className="home-strip" aria-labelledby="live-numbers-title">
        <div className="home-strip-head">
          <h2 id="live-numbers-title">{t.liveStrip.heading}</h2>
          {stats && <span className="home-strip-read">{t.liveStrip.readAt(formatReadAt(stats.readAt, lang))}</span>}
        </div>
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
            <p>
              {t.liveStrip.offline} <Link href="/how-it-works">{t.teasers.rules}</Link>
            </p>
            <Link href="/pool">{t.liveStrip.poolLink}</Link>
          </div>
        )}
      </section>

      {/* Keep id="start" and id="faq" for bookmarks and older Android builds linking to /#faq. */}
      <nav className="home-links-card" id="start" aria-label={t.teasers.moreLabel}>
        <Link className="btn" href="/start">
          {t.teasers.guide}
        </Link>
        <Link className="home-links-item" id="faq" href="/faq">
          {t.teasers.faqLink}
        </Link>
        <Link className="home-links-item" href="/about">
          {t.judges.title}
        </Link>
      </nav>

      <section className="home-section home-join" id="join" aria-labelledby="join-title">
        <h2 id="join-title">{t.join.title}</h2>
        <p>{t.join.body}</p>
        <WaitlistForm t={t.waitlist} />
      </section>
    </SitePage>
  );
}
