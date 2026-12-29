import type { MetadataRoute } from "next";
import { PAGE_KEYS, pageLanguages, pagePath, SITE_URL } from "./seo.ts";

// Home canonical is SITE_URL with no trailing slash; every other path starts with "/".
function absoluteUrl(path: string): string {
  return path === "/" ? SITE_URL : `${SITE_URL}${path}`;
}

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGE_KEYS.flatMap((page) => {
    const langs = pageLanguages(page);
    const languages = {
      tr: absoluteUrl(langs.tr),
      en: absoluteUrl(langs.en),
      "x-default": absoluteUrl(langs["x-default"]),
    };
    return [
      { url: absoluteUrl(pagePath(page, "tr")), alternates: { languages } },
      { url: absoluteUrl(pagePath(page, "en")), alternates: { languages } },
    ];
  });
}
