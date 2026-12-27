import Link from "@/app/SiteLink";
import type { ReactNode } from "react";
import { SkipLink } from "./AppNav";
import MobileNav from "./MobileNav";
import { COINGECKO_USDC_URL, REPO_URL, SITE_ROUTES, X_URL } from "./home-config";
import { copy, type Lang } from "./i18n-copy";
import LangSwitch from "./LangSwitch";
import Wordmark from "./Wordmark";
import SiteIcon from "./SiteIcon";

type Route = keyof typeof SITE_ROUTES | "pool" | "app";
type Props = {
  lang: Lang;
  current: Route;
  /** "photo": the header lies over the page's photo. "solid": a white header above the content. */
  nav?: "photo" | "solid";
  children: ReactNode;
};

const ROUTES: Record<Route, string> = { ...SITE_ROUTES, pool: "/pool", app: "/app" };
const HEADER: Route[] = ["how", "start", "stores", "faq", "pool", "app"];

const AWARD = {
  tr: "Dev3pack “Best App Overall on Solana” ödülü, Kasım 2026.",
  en: "Best App Overall on Solana at Dev3pack, November 2026.",
};

export default function SitePage({ lang, current, nav = "solid", children }: Props) {
  const t = copy[lang];
  const links = HEADER.map((key) => (
    <Link key={key} href={ROUTES[key]} className={key === "app" ? "nav-app" : undefined} aria-current={key === current ? "page" : undefined}>
      {t.nav[key]}
      {key === "app" && <SiteIcon name="right" size={17} />}
    </Link>
  ));
  // The first sentence of the footer line; the award follows on its own line.
  const made = t.footer.made.slice(0, t.footer.made.indexOf(". ") + 1);

  return (
    <>
      <SkipLink lang={lang} label={t.nav.skip} />
      <header id="top" className={nav === "solid" ? "nav solid" : "nav"}>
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
        <div className="wrap foot-site">
          <div className="foot-brand">
            <Link href="/" className="mark-link" aria-label="CashDiff">
              <Wordmark />
            </Link>
            <p className="small">{made}</p>
          </div>
          <nav className="foot-links" aria-label={t.nav.footerLabel}>
            <ul>
              <li className="foot-heading">{lang === "tr" ? "Ürün" : "Product"}</li>
              <li><Link href="/how-it-works">{t.nav.how}</Link></li>
              <li><Link href="/start">{t.nav.start}</Link></li>
              <li><Link href="/app">{t.footer.app}</Link></li>
              <li><Link href="/pool">{t.footer.pool}</Link></li>
            </ul>
            <ul>
              <li className="foot-heading">CashDiff</li>
              <li><Link href="/about">{t.nav.about}</Link></li>
              <li><Link href="/stores">{t.nav.stores}</Link></li>
              <li><Link href="/faq">{t.nav.faq}</Link></li>
              <li><Link href="/faq#feedback">{t.footer.feedback}</Link></li>
            </ul>
            <ul>
              <li className="foot-heading">{lang === "tr" ? "Bağlantılar" : "Links"}</li>
              <li><a href={REPO_URL} target="_blank" rel="noreferrer">{t.footer.github}<SiteIcon name="external" size={15} /></a></li>
              <li><a href={X_URL} target="_blank" rel="noreferrer">X @cashdiffapp<SiteIcon name="external" size={15} /></a></li>
              <li><a href={COINGECKO_USDC_URL} target="_blank" rel="noreferrer">{t.footer.coingecko}<SiteIcon name="external" size={15} /></a></li>
            </ul>
          </nav>
          <div className="foot-bottom small">
            <span>{AWARD[lang]}</span>
            <Link href="/terms">{t.footer.terms}</Link>
            <Link href="/privacy">{t.footer.privacy}</Link>
            <a className="foot-top" href="#top" aria-label={lang === "tr" ? "Başa dön" : "Back to top"}>
              <SiteIcon name="up" />
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
