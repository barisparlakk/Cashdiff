import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";

// Brand font for the wordmark, headings and the dashboard (docs/PRODUCT.md, "Brand").
const outfit = Outfit({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-outfit",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CashDiff – Get Paid When Prices Drop After You Buy",
  description:
    "Buy something, and if the price drops within 30 days, CashDiff pays you the difference in USDC on Solana.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={outfit.variable}>
      <body>{children}</body>
    </html>
  );
}
