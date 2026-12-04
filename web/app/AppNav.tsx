import Link from "next/link";
import type { Lang } from "./i18n-copy";

const labels = {
  tr: { nav: "Bölümler", app: "Panel", save: "Biriktir", pool: "Havuz", skip: "İçeriğe geç" },
  en: { nav: "Sections", app: "Dashboard", save: "Save", pool: "Pool", skip: "Skip to content" },
};

/** First tab stop on the page: jumps past the header to <main id="main">. */
export function SkipLink({ lang }: { lang: Lang }) {
  return (
    <a className="skip-link" href="#main">
      {labels[lang].skip}
    </a>
  );
}

/** Links between the dashboard, the save page and the pool page, in the app header. */
export default function AppNav({ lang, current }: { lang: Lang; current: "app" | "save" | "pool" }) {
  const l = labels[lang];
  return (
    <nav className="app-nav" aria-label={l.nav}>
      <Link href="/app" aria-current={current === "app" ? "page" : undefined}>
        {l.app}
      </Link>
      <Link href="/app/save" aria-current={current === "save" ? "page" : undefined}>
        {l.save}
      </Link>
      <Link href="/pool" aria-current={current === "pool" ? "page" : undefined}>
        {l.pool}
      </Link>
    </nav>
  );
}
