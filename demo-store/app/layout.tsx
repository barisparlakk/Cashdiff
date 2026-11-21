import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import Link from 'next/link';
import { SearchIcon } from '@/lib/icons';
import './globals.css';

const font = Plus_Jakarta_Sans({ subsets: ['latin', 'latin-ext'], display: 'swap' });

export const metadata: Metadata = {
  title: 'Demo Mağaza',
  description: 'CashDiff demo mağazası. Gerçek ödeme alınmaz, ürün gönderilmez.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={font.className}>
      <body>
        <div className="demo-banner">
          Bu bir <strong>CashDiff demo mağazasıdır</strong>. Gerçek ödeme alınmaz, ürün gönderilmez.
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
              <input type="search" name="q" placeholder="Ürün, marka veya kategori ara" aria-label="Ara" />
              <button type="submit" aria-label="Ara">
                <SearchIcon />
              </button>
            </form>
          </div>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <div className="footer-inner">
            <div>
              <span className="logo-text">
                demo<span>mağaza</span>
              </span>
              <p>CashDiff hackathon demosu için kurgusal bir mağaza. Markalar ve ürünler gerçek değildir.</p>
            </div>
            <ul>
              <li>Ücretsiz kargo</li>
              <li>14 gün kolay iade</li>
              <li>Demo ödeme: kart bilgisi istenmez</li>
            </ul>
          </div>
        </footer>
      </body>
    </html>
  );
}
