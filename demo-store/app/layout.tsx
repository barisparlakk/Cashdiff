import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'Demo Mağaza',
  description: 'CashDiff demo mağazası. Gerçek ödeme alınmaz, ürün gönderilmez.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>
        <div className="demo-banner">
          Bu bir <strong>CashDiff demo mağazasıdır</strong>. Gerçek ödeme alınmaz, ürün gönderilmez.
        </div>
        <header className="site-header">
          <Link href="/" className="logo">
            <span className="logo-mark" aria-hidden>
              D
            </span>
            <span className="logo-text">
              demo<span>mağaza</span>
            </span>
          </Link>
          <nav>
            <Link href="/">Ürünler</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <p>Ücretsiz kargo · 14 gün kolay iade · Güvenli alışveriş</p>
          <p>Demo Mağaza, CashDiff hackathon demosu için kurgusal bir mağazadır. Markalar ve ürünler gerçek değildir.</p>
        </footer>
      </body>
    </html>
  );
}
