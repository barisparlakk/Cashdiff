import Link from "next/link";
import type { Lang } from "./i18n-copy";

const labels = {
  tr: { nav: "Bölümler", app: "Panel", pool: "Havuz", skip: "İçeriğe geç" },
  en: { nav: "Sections", app: "Dashboard", pool: "Pool", skip: "Skip to content" },
};

/** First tab stop on the page: jumps past the header to <main id="main">. */
export function SkipLink({ lang, label = labels[lang].skip }: { lang: Lang; label?: string }) {
  return (
    <a className="skip-link" href="#main">
      {label}
    </a>
  );
}

/** Links between the dashboard and the pool page, in the app header. */
export default function AppNav({ lang, current }: { lang: Lang; current: "app" | "pool" }) {
  const l = labels[lang];
  return (
    <nav className="app-nav" aria-label={l.nav}>
      <Link href="/app" aria-current={current === "app" ? "page" : undefined}>
        {l.app}
      </Link>
      <Link href="/pool" aria-current={current === "pool" ? "page" : undefined}>
        {l.pool}
      </Link>
    </nav>
  );
}
