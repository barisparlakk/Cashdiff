"use client";

import Link from "next/link";
import { useState } from "react";
import { DEFAULT_CAP_USDC, formatTry, formatUsdc } from "@/lib/money";
import { DEMO_STORE_URL } from "./app/copy";
import { SkipLink } from "./AppNav";
import DropRuleChart from "./DropRuleChart";
import { DEMO_VIDEO_URL, EXTENSION_URL, REPO_URL, TESTER_COUNT, X_URL } from "./home-config";
import FeedbackForm from "./FeedbackForm";
import { copy, LANG_COOKIE, type Lang } from "./i18n-copy";
import WaitlistForm from "./WaitlistForm";
import Wordmark from "./Wordmark";

/** Live numbers from the devnet pool, read on the server (page.tsx). */
export type PoolStats = {
  reserves: number; // micro-USDC
  active: number;
  totalPaid: number; // micro-USDC
  kurusPerUsdc: number;
};

const LANGS: Lang[] = ["tr", "en"];

// The hero's example: ₺1.299 headphones that dropped to ₺1.149.
const EXAMPLE = { paid: 129_900, lowest: 114_900 };
const FALLBACK_RATE = 5_075; // until the pool's live rate is known

/**
 * The front page (cashdiff.com), the first thing the judges open. It reads like the receipt
 * CashDiff pays out: what you paid, minus the lowest price since, is what comes back.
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
  const t = copy[lang];

  function choose(next: Lang) {
    setLang(next);
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  }

  const diff = EXAMPLE.paid - EXAMPLE.lowest;
  const rate = stats?.kurusPerUsdc ?? FALLBACK_RATE;
  const payout = Math.min(Math.floor((diff * 1e6) / rate), DEFAULT_CAP_USDC);

  const tryIt = [
    { ...t.tryIt.demo, href: DEMO_STORE_URL, external: true },
    { ...t.tryIt.extension, href: EXTENSION_URL, external: true },
    { ...t.tryIt.app, href: "/app", external: false },
    { ...t.tryIt.pool, href: "/pool", external: false },
  ];

  return (
    <div className="home-page" lang={lang}>
      <SkipLink lang={lang} />
      <header className="home-header">
        <Link href="/" className="wordmark-link" aria-label="CashDiff">
          <Wordmark />
        </Link>
        <nav className="home-nav" aria-label={t.nav.label}>
          <a href="#how">{t.nav.how}</a>
          <a href="#try">{t.nav.try}</a>
          <a href="#numbers">{t.nav.numbers}</a>
          <a href="#faq">{t.nav.faq}</a>
          <a href="#judges">{t.nav.judges}</a>
        </nav>
        <nav className="lang-switch inline" aria-label={t.switchLabel}>
          {LANGS.map((l) => (
            <button key={l} type="button" lang={l} aria-pressed={l === lang} onClick={() => choose(l)}>
              {l.toUpperCase()}
            </button>
          ))}
        </nav>
      </header>

      <main className="home" id="main">
        <section className="home-hero">
          <div>
            <h1>{t.hero.title}</h1>
            <p className="home-lead">{t.hero.lead}</p>
            <div className="home-actions">
              <a className="btn" href={DEMO_STORE_URL} target="_blank" rel="noreferrer">
                {t.hero.tryDemo}
              </a>
              <Link className="btn btn-quiet" href="/app">
                {t.hero.openApp}
              </Link>
            </div>
            <p className="home-note">{t.hero.devnet}</p>
          </div>
          <figure className="ledger home-receipt">
            <dl>
              <div className="ledger-row">
                <dt>{t.hero.receipt.paid}</dt>
                <dd>{formatTry(EXAMPLE.paid, lang)}</dd>
              </div>
              <div className="ledger-row">
                <dt>{t.hero.receipt.lowest}</dt>
                <dd>
                  <span className="ledger-op" aria-hidden="true">
                    −
                  </span>
                  {formatTry(EXAMPLE.lowest, lang)}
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
            </div>
          </div>
        </section>

        <section className="home-section" id="video" aria-labelledby="video-title">
          <h2 id="video-title">{t.video.title}</h2>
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
            {stats && (
              <div>
                <h3>{t.numbers.liveTitle}</h3>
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
              </div>
            )}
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
        <Wordmark />
        <p>{t.footer.made}</p>
        <nav className="home-footer-links">
          <a href={X_URL} target="_blank" rel="noreferrer">
            X @cashdiffapp
          </a>
          <a href={REPO_URL} target="_blank" rel="noreferrer">
            {t.footer.code}
          </a>
          <a href="#feedback">{t.footer.feedback}</a>
        </nav>
      </footer>
    </div>
  );
}
