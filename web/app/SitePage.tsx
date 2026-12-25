import Link from "next/link";
import type { ReactNode } from "react";
import { SkipLink } from "./AppNav";
import MobileNav from "./MobileNav";
import { COINGECKO_USDC_URL, REPO_URL, SITE_ROUTES, X_URL } from "./home-config";
import { copy, type Lang } from "./i18n-copy";
import LangSwitch from "./LangSwitch";
import Wordmark from "./Wordmark";

type Route = keyof typeof SITE_ROUTES | "pool" | "app";
type Props = {
  lang: Lang;
  current: Route;
  /** "photo": the header lies over the page's photo. "solid": a white header above the content. */
  nav?: "photo" | "solid";
  children: ReactNode;
};

const ROUTES: Record<Route, string> = { ...SITE_ROUTES, pool: "/pool", app: "/app" };
const HEADER: Route[] = ["how", "start", "faq", "pool", "app"];

const AWARD = {
  tr: "Dev3pack “Best App Overall on Solana” ödülü, Kasım 2026.",
  en: "Best App Overall on Solana at Dev3pack, November 2026.",
};

export default function SitePage({ lang, current, nav = "solid", children }: Props) {
  const t = copy[lang];
  const links = HEADER.map((key) => (
    <Link key={key} href={ROUTES[key]} aria-current={key === current ? "page" : undefined}>
      {t.nav[key]}
    </Link>
  ));
  // The first sentence of the footer line; the award follows on its own line.
  const made = t.footer.made.slice(0, t.footer.made.indexOf(". ") + 1);

  return (
    <>
      <SkipLink lang={lang} label={t.nav.skip} />
      <header className={nav === "solid" ? "nav solid" : "nav"}>
        <div className="wrap">
          <Link href="/" className="mark-link" aria-label="CashDiff">
            <Wordmark />
          </Link>
          <nav className="app-nav" aria-label={t.nav.label}>
            {links}
          </nav>
          <LangSwitch lang={lang} label={t.switchLabel} />
          <MobileNav menu={t.nav.menu}>
            <nav aria-label={t.nav.menu}>{links}</nav>
          </MobileNav>
        </div>
      </header>

      <main id="main">{children}</main>

      <footer className="foot dark">
        <div className="wrap">
          <Link href="/" className="mark-link" aria-label="CashDiff">
            <Wordmark />
          </Link>
          <nav aria-label={t.nav.footerLabel}>
            <ul>
              <li><Link href="/app">{t.footer.app}</Link></li>
              <li><Link href="/pool">{t.footer.pool}</Link></li>
              <li><Link href="/how-it-works">{t.nav.how}</Link></li>
              <li><Link href="/start">{t.nav.start}</Link></li>
              <li><Link href="/faq">{t.nav.faq}</Link></li>
              <li><Link href="/about">{t.nav.about}</Link></li>
              <li><Link href="/faq#feedback">{t.footer.feedback}</Link></li>
              <li>
                <a href={REPO_URL} target="_blank" rel="noreferrer">
                  {t.footer.github}
                </a>
              </li>
              <li>
                <a href={X_URL} target="_blank" rel="noreferrer">
                  X @cashdiffapp
                </a>
              </li>
              <li><Link href="/terms">{t.footer.terms}</Link></li>
              <li><Link href="/privacy">{t.footer.privacy}</Link></li>
            </ul>
          </nav>
          <p className="small">
            {made}
            <br />
            {AWARD[lang]}
            <br />
            <a className="credit" href={COINGECKO_USDC_URL} target="_blank" rel="noreferrer">
              {t.footer.coingecko}
            </a>
          </p>
        </div>
      </footer>
    </>
  );
}
