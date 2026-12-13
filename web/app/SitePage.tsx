import Link from "next/link";
import type { ReactNode } from "react";
import { SkipLink } from "./AppNav";
import MobileNav from "./MobileNav";
import { COINGECKO_USDC_URL, REPO_URL, SITE_ROUTES, X_URL } from "./home-config";
import { copy, type Lang } from "./i18n-copy";
import LangSwitch from "./LangSwitch";
import Wordmark from "./Wordmark";

type Route = keyof typeof SITE_ROUTES;
type Props = { lang: Lang; current: Route; children: ReactNode };

export default function SitePage({ lang, current, children }: Props) {
  const t = copy[lang];
  const renderLinks = () =>
    (Object.keys(SITE_ROUTES) as Route[]).map((key) => (
      <Link key={key} href={SITE_ROUTES[key]} aria-current={key === current ? "page" : undefined}>
        {t.nav[key]}
      </Link>
    ));

  return (
    <div className="home-page" lang={lang}>
      <SkipLink lang={lang} label={t.nav.skip} />
      <header className="home-header">
        <Link href="/" className="wordmark-link" aria-label="CashDiff">
          <Wordmark />
        </Link>
        <nav className="home-nav" aria-label={t.nav.label}>
          {renderLinks()}
        </nav>
        <div className="home-header-controls">
          <LangSwitch lang={lang} label={t.switchLabel} />
        </div>
        <MobileNav menu={t.nav.menu}>
          <nav className="home-mobile-links" aria-label={t.nav.menu}>
            {renderLinks()}
            <Link href="/app">{t.nav.app}</Link>
            <Link href="/pool">{t.nav.pool}</Link>
          </nav>
        </MobileNav>
      </header>

      <main className="home" id="main">
        {children}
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
        <nav className="home-footer-links" aria-label={t.nav.footerLabel}>
          {renderLinks()}
          <Link href="/app">{t.footer.app}</Link>
          <Link href="/pool">{t.footer.pool}</Link>
          <a href={REPO_URL} target="_blank" rel="noreferrer">
            {t.footer.github}
          </a>
          <a href={X_URL} target="_blank" rel="noreferrer">
            X @cashdiffapp
          </a>
          <Link href="/faq#feedback">{t.footer.feedback}</Link>
          <Link href="/terms">{t.footer.terms}</Link>
          <Link href="/privacy">{t.footer.privacy}</Link>
        </nav>
      </footer>
    </div>
  );
}
