import type { NextConfig } from "next";

// Security headers for every route, including /public files such as /.well-known/assetlinks.json
// (headers only; the file body is served unchanged). The CSP sets frame-ancestors only: a full
// policy could break the wallet adapters and the ElevenLabs voice widget.
const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Turns off only features nothing here uses. The voice assistant needs the microphone, and
  // Pollar the clipboard and passkeys, which keep the browser default. If Pollar's identity
  // check is ever opened, allow its origin for the camera and the microphone.
  {
    key: "Permissions-Policy",
    value:
      "camera=(), geolocation=(), payment=(), usb=(), hid=(), serial=(), bluetooth=(), midi=(), display-capture=(), accelerometer=(), gyroscope=(), magnetometer=(), microphone=(self)",
  },
];

// Every page is built twice, under app/[lang] (/tr/... and /en/...), and served from the CDN.
// These rewrites keep the public URLs language-free: /pool shows /en/pool when the `lang` cookie
// says en (or, with no cookie, the browser asks for English first) and /tr/pool otherwise. They
// run in Vercel's router, so a page view starts no function. Files, /api and /_next are matched
// before these (afterFiles), and paths that already start with /tr or /en are left alone.
const PAGE = "/:path((?!(?:tr|en)(?:/|$)).*)";
const NO_LANG_COOKIE = { type: "cookie" as const, key: "lang", value: "(?:tr|en)" };

const byLanguage = (source: string, path: string) => [
  { source, has: [{ type: "cookie" as const, key: "lang", value: "en" }], destination: `/en${path}` },
  { source, has: [{ type: "cookie" as const, key: "lang", value: "tr" }], destination: `/tr${path}` },
  {
    source,
    missing: [NO_LANG_COOKIE],
    has: [{ type: "header" as const, key: "accept-language", value: "\\s*en\\b.*" }],
    destination: `/en${path}`,
  },
  { source, destination: `/tr${path}` },
];

const nextConfig: NextConfig = {
  experimental: {
    // Unknown URLs get the static app/global-not-found.tsx (there is no app/layout.tsx).
    globalNotFound: true,
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async rewrites() {
    return {
      // The home page is matched first. Vercel turns the router's requests for "/" (a prefetch or
      // a click on the logo) into /index.segments/... and /index.rsc before afterFiles runs, and
      // no page has those names: the prefetch was a 404 and the click reloaded the whole page.
      beforeFiles: byLanguage("/", ""),
      afterFiles: byLanguage(PAGE, "/:path"),
      fallback: [],
    };
  },
};

export default nextConfig;
