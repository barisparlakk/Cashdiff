// 404 for any URL that matches no page. Served as a static file (next.config.ts turns on
// globalNotFound), so stray bot requests start no function. It has no language of its own,
// so it says it in both, Turkish first.
import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import Wordmark from "./Wordmark";
import "./globals.css";
import "./blocks.css";

const outfit = Outfit({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "600", "700"],
  variable: "--font-outfit",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Sayfa bulunamadı / Page not found — CashDiff",
  robots: { index: false },
};

export default function GlobalNotFound() {
  return (
    <html lang="tr" className={outfit.variable}>
      <body>
        <div className="app">
          <header className="app-header">
            {/* Plain links: this page sits outside the app's router. */}
            <a href="/" className="wordmark-link" aria-label="CashDiff">
              <Wordmark />
            </a>
          </header>
          <main className="dash legal" id="main">
            <h1>Sayfa bulunamadı</h1>
            <p>
              Bu adreste bir sayfa yok. <a href="/">Ana sayfaya dönün</a>
            </p>
            <p lang="en">
              This page doesn’t exist. <a href="/">Back to the home page</a>
            </p>
          </main>
        </div>
      </body>
    </html>
  );
}
