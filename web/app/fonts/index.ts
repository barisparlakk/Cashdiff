// The two brand fonts, served from this app. CashDiff Sans is our cut of Mona Sans; the Outfit
// file holds only the letters of the wordmark. Licence: OFL.txt.
import localFont from "next/font/local";

const sans = localFont({
  src: "./cashdiff-sans.woff2",
  weight: "300 700",
  variable: "--font-cashdiff",
  display: "swap",
});

const wordmark = localFont({
  src: "./outfit-wordmark.woff2",
  weight: "700",
  variable: "--font-wordmark",
  display: "block",
  adjustFontFallback: false,
});

/** Class names for <html>: they define the two font variables. */
export const fontVariables = `${sans.variable} ${wordmark.variable}`;
