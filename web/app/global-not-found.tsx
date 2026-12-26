// 404 for any URL that matches no page. Served as a static file (next.config.ts turns on
// globalNotFound), so stray bot requests start no function. It has no language of its own,
// so it says it in both, Turkish first.
import type { Metadata } from "next";
import { fontVariables } from "./fonts";
import { copy } from "./i18n-copy";
import MobileNav from "./MobileNav";
import Wordmark from "./Wordmark";
import "./styles/base.css";
import "./pages/legal.css";

export const metadata: Metadata = {
  title: "Sayfa bulunamadı / Page not found — CashDiff",
  robots: { index: false },
};

const t = copy.tr;

// Plain links: this page sits outside the app's router.
const links = (
  <>
    <a href="/how-it-works">{t.nav.how}</a>
    <a href="/start">{t.nav.start}</a>
    <a href="/faq">{t.nav.faq}</a>
    <a href="/pool">{t.nav.pool}</a>
    <a href="/app">{t.nav.app}</a>
  </>
);

export default function GlobalNotFound() {
  return (
    <html lang="tr" className={fontVariables}>
      <body>
        <header className="nav solid lg-nf-head">
          <div className="wrap">
            <a href="/" className="mark-link" aria-label="CashDiff">
              <Wordmark />
            </a>
            <nav className="app-nav" aria-label={t.nav.label}>
              {links}
            </nav>
            <MobileNav menu={t.nav.menu}>
              <nav aria-label={t.nav.menu}>{links}</nav>
            </MobileNav>
          </div>
        </header>

        <main className="wrap g head lg-nf" id="main">
          <h1>Sayfa bulunamadı</h1>
          <div>
            <p className="big">
              Bu adreste bir sayfa yok. <a href="/">Ana sayfaya dönün</a>
            </p>
            <p className="big" lang="en">
              This page doesn’t exist. <a href="/">Back to the home page</a>
            </p>
          </div>
        </main>

        <footer className="foot dark">
          <div className="wrap">
            <a href="/" className="mark-link" aria-label="CashDiff">
              <Wordmark />
            </a>
            <nav aria-label={t.nav.footerLabel}>
              <ul>
                <li><a href="/about">{t.nav.about}</a></li>
                <li><a href="/terms">{t.footer.terms}</a></li>
                <li><a href="/privacy">{t.footer.privacy}</a></li>
              </ul>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
