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
            Demo<span>Mağaza</span>
          </Link>
          <nav>
            <Link href="/">Ürünler</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="site-footer">Demo Mağaza · CashDiff hackathon demosu</footer>
      </body>
    </html>
  );
}
