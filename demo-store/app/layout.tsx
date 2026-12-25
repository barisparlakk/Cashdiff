import type { Metadata } from 'next';
import localFont from 'next/font/local';
import Link from 'next/link';
import { getLang } from '@/lib/i18n';
import { copy } from '@/lib/i18n-copy';
import { SearchIcon } from '@/lib/icons';
import LangSwitch from '@/lib/LangSwitch';
import './globals.css';

const font = localFont({ src: './fonts/cashdiff-sans.woff2', weight: '300 700', display: 'swap' });

export const metadata: Metadata = {
  title: 'Demo Mağaza',
  description: 'CashDiff demo mağazası. Gerçek ödeme alınmaz, ürün gönderilmez.',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const t = copy[lang];
  return (
    <html lang={lang} className={font.className}>
      <body>
        <div className="demo-banner">
          {t.bannerA}
          <strong>{t.bannerStrong}</strong>
          {t.bannerB}
        </div>
        <header className="site-header">
          <div className="header-inner">
            <Link href="/" className="logo">
              <span className="logo-mark" aria-hidden>
                d
              </span>
              <span className="logo-text">
                demo<span>mağaza</span>
              </span>
            </Link>
            <form action="/" method="get" className="search" role="search">
              <input type="search" name="q" placeholder={t.searchPlaceholder} aria-label={t.search} />
              <button type="submit" aria-label={t.search}>
                <SearchIcon />
              </button>
            </form>
            <LangSwitch lang={lang} label={t.switchLabel} />
          </div>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <div className="footer-inner">
            <div>
              <span className="logo-text">
                demo<span>mağaza</span>
              </span>
              <p>{t.footerNote}</p>
            </div>
            <ul>
              {t.footerPerks.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        </footer>
      </body>
    </html>
  );
}
