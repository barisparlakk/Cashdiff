import type { MetadataRoute } from "next";
import { SITE_URL } from "./seo.ts";

// Allow indexing of all public pages; keep internal API routes out of crawl budgets.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: "/api/",
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
