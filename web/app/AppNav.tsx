import Link from "next/link";
import type { Lang } from "./i18n-copy";

const labels = {
  tr: { nav: "Bölümler", app: "Panel", pool: "Havuz" },
  en: { nav: "Sections", app: "Dashboard", pool: "Pool" },
};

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
