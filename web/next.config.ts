import type { NextConfig } from "next";

// Security headers for every route, including /public files such as /.well-known/assetlinks.json
// (headers only; the file body is served unchanged). The CSP sets frame-ancestors only: a full
// policy could break the wallet adapters and the ElevenLabs voice widget.
const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

// Every page is built twice, under app/[lang] (/tr/... and /en/...), and served from the CDN.
// These rewrites keep the public URLs language-free: /pool shows /en/pool when the `lang` cookie
// says en (or, with no cookie, the browser asks for English first) and /tr/pool otherwise. They
// run in Vercel's router, so a page view starts no function. Files, /api and /_next are matched
// before these (afterFiles), and paths that already start with /tr or /en are left alone.
const PAGE = "/:path((?!(?:tr|en)(?:/|$)).*)";
const NO_LANG_COOKIE = { type: "cookie" as const, key: "lang", value: "(?:tr|en)" };

const nextConfig: NextConfig = {
  experimental: {
    // Unknown URLs get the static app/global-not-found.tsx (there is no app/layout.tsx).
    globalNotFound: true,
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async rewrites() {
    return [
      { source: PAGE, has: [{ type: "cookie", key: "lang", value: "en" }], destination: "/en/:path" },
      { source: PAGE, has: [{ type: "cookie", key: "lang", value: "tr" }], destination: "/tr/:path" },
      {
        source: PAGE,
        missing: [NO_LANG_COOKIE],
        has: [{ type: "header", key: "accept-language", value: "\\s*en\\b.*" }],
        destination: "/en/:path",
      },
      { source: PAGE, destination: "/tr/:path" },
    ];
  },
};

export default nextConfig;
