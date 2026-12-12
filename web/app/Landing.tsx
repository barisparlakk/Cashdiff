"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { DEFAULT_CAP_USDC, formatDuration, formatTry, formatUsdc } from "@/lib/money";
import { demoStoreUrl } from "./app/copy";
import { SkipLink } from "./AppNav";
import DropRuleChart from "./DropRuleChart";
import {
  COINGECKO_USDC_URL,
  DEMO_VIDEO_URL,
  EXTENSION_URL,
  MOBILE_README_URL,
  RELEASES_URL,
  REPO_URL,
  TESTER_COUNT,
  X_URL,
} from "./home-config";
import FeedbackForm from "./FeedbackForm";
import { copy, LANG_COOKIE, type Lang } from "./i18n-copy";
import { pageTitle } from "./seo";
import WaitlistForm from "./WaitlistForm";
import Wordmark from "./Wordmark";

/** Live numbers from the devnet pool, read on the server (page.tsx). */
export type PoolStats = {
  reserves: number; // micro-USDC
  active: number;
  totalPaid: number; // micro-USDC
  kurusPerUsdc: number;
  minAttestationGapSecs: number;
};

const LANGS: Lang[] = ["tr", "en"];

// The hero's example: ₺1.299 headphones with a first qualifying drop to ₺1.149.
const EXAMPLE = { paid: 129_900, qualifying: 114_900 };
const FALLBACK_RATE = 5_075; // until the pool's live rate is known
const NORMAL_GAP_SECS = 86_400;

/**
 * The front page (cashdiff.com). Seeker/Android-first, preserving the receipt layout:
 * what you paid, minus the first qualifying lower price, is what comes back.
 */
export default function Landing({
  initialLang,
  stats,
  programId,
}: {
  initialLang: Lang;
  stats: PoolStats | null;
  programId: string | null;
}) {
  const [lang, setLang] = useState<Lang>(initialLang);
  const mobileNavRef = useRef<HTMLDetailsElement>(null);
  const t = copy[lang];
  const storeUrl = demoStoreUrl(lang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = pageTitle("home", lang);
  }, [lang]);

  function choose(next: Lang) {
    setLang(next);
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  }

  function closeMobileNav() {
    if (mobileNavRef.current) mobileNavRef.current.open = false;
  }

  const diff = EXAMPLE.paid - EXAMPLE.qualifying;
  const rate = stats?.kurusPerUsdc ?? FALLBACK_RATE;
  const payout = Math.min(Math.floor((diff * 1e6) / rate), DEFAULT_CAP_USDC);

  const liveGap = stats ? formatDuration(stats.minAttestationGapSecs, lang) : null;
  const isShortDevnetGap = stats ? stats.minAttestationGapSecs < NORMAL_GAP_SECS : false;

  const sectionLinks = [
    { href: "#seeker", label: t.nav.seeker },
    { href: "#how", label: t.nav.how },
    { href: "#try", label: t.nav.try },
    { href: "#numbers", label: t.nav.numbers },
    { href: "#faq", label: t.nav.faq },
    { href: "#judges", label: t.nav.judges },
  ];

  const tryIt = [
    { ...t.tryIt.mobile, href: MOBILE_README_URL, external: true },
    { ...t.tryIt.demo, href: storeUrl, external: true },
    { ...t.tryIt.app, href: "/app", external: false },
    { ...t.tryIt.extension, href: EXTENSION_URL, external: true },
  ];

  return (
    <div className="home-page" lang={lang}>
      <SkipLink lang={lang} />
      <header className="home-header">
        <Link href="/" className="wordmark-link" aria-label="CashDiff">
          <Wordmark />
        </Link>
        <nav className="home-nav" aria-label={t.nav.label}>
          {sectionLinks.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ))}
        </nav>
        <div className="home-header-controls">
          <nav className="lang-switch inline" aria-label={t.switchLabel}>
            {LANGS.map((l) => (
              <button key={l} type="button" lang={l} aria-pressed={l === lang} onClick={() => choose(l)}>
                {l.toUpperCase()}
              </button>
            ))}
          </nav>
        </div>
        <details ref={mobileNavRef} className="home-mobile-nav">
          <summary>{t.nav.menu}</summary>
          <nav className="home-mobile-links" aria-label={t.nav.label}>
            {sectionLinks.map((item) => (
              <a key={item.href} href={item.href} onClick={closeMobileNav}>
                {item.label}
              </a>
            ))}
            <Link href="/app" onClick={closeMobileNav}>
              {t.nav.app}
            </Link>
            <Link href="/pool" onClick={closeMobileNav}>
              {t.nav.pool}
            </Link>
          </nav>
        </details>
      </header>

      <main className="home" id="main">
        <section className="home-hero">
          <div>
            <p className="home-eyebrow">{t.hero.eyebrow}</p>
            <h1>{t.hero.title}</h1>
            <p className="home-lead">{t.hero.lead}</p>
            <div className="home-actions">
              <a className="btn" href="#seeker">
                {t.hero.androidCta}
              </a>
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
                <dd>{formatTry(EXAMPLE.paid, lang)}</dd>
              </div>
              <div className="ledger-row">
                <dt>{t.hero.receipt.qualifying}</dt>
                <dd>
                  <span className="ledger-op" aria-hidden="true">
                    −
                  </span>
                  {formatTry(EXAMPLE.qualifying, lang)}
                </dd>
              </div>
              <div className="ledger-row ledger-total">
                <dt>
                  {t.hero.receipt.diff}
                  <span className="tri" aria-hidden="true" />
                </dt>
                <dd>{formatTry(diff, lang)}</dd>
              </div>
            </dl>
            <figcaption>
              <span className="ledger-usdc">{t.hero.receipt.usdc(formatUsdc(payout, lang))}</span>
              <span>{t.hero.receipt.caption}</span>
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
              <p>{t.liveStrip.offline}</p>
              <Link href="/pool">{t.liveStrip.poolLink}</Link>
            </div>
          )}
        </section>

        <section className="home-section" id="seeker" aria-labelledby="seeker-title">
          <h2 id="seeker-title">{t.seeker.title}</h2>
          <p className="home-section-lead">{t.seeker.lead}</p>
          <ul className="seeker-grid">
            {t.seeker.features.map((item, idx) => (
              <li key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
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
          <div className="seeker-setup">
            <div>
              <h3>{t.seeker.setup.title}</h3>
              <p>{t.seeker.setup.body}</p>
            </div>
            <div className="seeker-setup-actions">
              <a className="btn" href={MOBILE_README_URL} target="_blank" rel="noreferrer">
                {t.seeker.setup.readmeLink}
              </a>
              <a className="btn btn-quiet" href={RELEASES_URL} target="_blank" rel="noreferrer">
                {t.seeker.setup.releasesLink}
              </a>
              <a className="seeker-setup-link" href={storeUrl} target="_blank" rel="noreferrer">
                {t.seeker.setup.demoLink}
              </a>
              <Link className="seeker-setup-link" href="/app">
                {t.seeker.setup.webLink}
              </Link>
            </div>
          </div>
        </section>

        <section className="home-section" id="how" aria-labelledby="how-title">
          <h2 id="how-title">{t.how.title}</h2>
          <ol className="home-steps">
            {t.how.steps.map((s) => (
              <li key={s.title}>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
          <div className="drop-rule">
            <DropRuleChart t={t.how.chart} />
            <div>
              <h3>{t.how.why.title}</h3>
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

        <section className="home-section" id="video" aria-labelledby="video-title">
          <h2 id="video-title">{t.video.title}</h2>
          <p className="home-section-lead">{t.video.note}</p>
          <div className={DEMO_VIDEO_URL ? "home-video" : "home-video home-video-soon"}>
            {!DEMO_VIDEO_URL ? (
              <p>{t.video.soon}</p>
            ) : DEMO_VIDEO_URL.endsWith(".mp4") ? (
              <video src={DEMO_VIDEO_URL} controls preload="metadata" title={t.video.frameTitle} />
            ) : (
              <iframe
                src={DEMO_VIDEO_URL}
                title={t.video.frameTitle}
                loading="lazy"
                allow="encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
              />
            )}
          </div>
        </section>

        <section className="home-section" id="try" aria-labelledby="try-title">
          <h2 id="try-title">{t.tryIt.title}</h2>
          <ul className="home-lines">
            {tryIt.map((item) => (
              <li key={item.name}>
                <h3>{item.name}</h3>
                <p>{item.body}</p>
                {item.external ? (
                  <a href={item.href} target="_blank" rel="noreferrer">
                    {item.link}
                  </a>
                ) : (
                  <Link href={item.href}>{item.link}</Link>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="home-section" id="numbers" aria-labelledby="numbers-title">
          <h2 id="numbers-title">{t.numbers.title}</h2>
          <div className="home-numbers">
            <div>
              <h3>{t.numbers.dataTitle}</h3>
              <dl className="home-ledger">
                {t.numbers.data.map(([label, value]) => (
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

        <section className="home-section" id="judges" aria-labelledby="judges-title">
          <h2 id="judges-title">{t.judges.title}</h2>
          <div className="home-judges">
            <div>
              <h3>{t.judges.model.title}</h3>
              <p>{t.judges.model.body}</p>
            </div>
            <div>
              <h3>{t.judges.solana.title}</h3>
              <p>{t.judges.solana.body}</p>
              {programId && (
                <p className="home-program">
                  <span>{t.judges.solana.program}</span>
                  <code translate="no">{programId}</code>
                  <a
                    href={`https://explorer.solana.com/address/${programId}?cluster=devnet`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t.judges.solana.explorer}
                  </a>
                </p>
              )}
            </div>
            <div>
              <h3>{t.judges.team.title}</h3>
              <ul className="home-team">
                {t.judges.team.members.map((m) => (
                  <li key={m.name}>
                    <b>{m.name}</b>
                    <span>{m.role}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="home-section" id="faq" aria-labelledby="faq-title">
          <h2 id="faq-title">{t.faq.title}</h2>
          <div className="home-faq">
            <div className="faq-list">
              {t.faq.items.map((item, i) => (
                // Native disclosure: works without JavaScript, by keyboard and with screen readers.
                <details key={item.q} className="faq-item" open={i === 0}>
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
            <aside className="feedback-card" id="feedback" aria-labelledby="feedback-title">
              <h3 id="feedback-title">{t.feedback.title}</h3>
              <p>{t.feedback.body}</p>
              <FeedbackForm t={t.feedback} lang={lang} />
            </aside>
          </div>
        </section>

        <section className="home-section home-join" id="join" aria-labelledby="join-title">
          <h2 id="join-title">{t.join.title}</h2>
          <p>{t.join.body}</p>
          <WaitlistForm t={t.waitlist} />
        </section>
      </main>

      <footer className="home-footer">
        <div className="home-footer-brand">
          <Wordmark />
          <p>
            {t.footer.made}{" "}
            <a href={COINGECKO_USDC_URL} target="_blank" rel="noreferrer">
              {t.footer.coingecko}
            </a>
          </p>
        </div>
        <nav className="home-footer-links" aria-label={t.nav.label}>
          <Link href="/app">{t.footer.app}</Link>
          <Link href="/pool">{t.footer.pool}</Link>
          <a href={REPO_URL} target="_blank" rel="noreferrer">
            {t.footer.github}
          </a>
          <a href={X_URL} target="_blank" rel="noreferrer">
            X @cashdiffapp
          </a>
          <a href="#feedback">{t.footer.feedback}</a>
          <Link href="/terms">{t.footer.terms}</Link>
          <Link href="/privacy">{t.footer.privacy}</Link>
        </nav>
      </footer>
    </div>
  );
}
