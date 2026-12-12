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

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
