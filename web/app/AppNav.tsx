import Link from "@/app/SiteLink";
import type { ReactNode } from "react";
import { copy, type Lang } from "./i18n-copy";

const labels = {
  tr: { nav: "Bölümler", skip: "İçeriğe geçin" },
  en: { nav: "Sections", skip: "Skip to content" },
};

type Props = { lang: Lang; current: "app" | "pool"; children?: ReactNode };

/** First tab stop on the page: jumps past the header to <main id="main">. */
export function SkipLink({ lang, label = labels[lang].skip }: { lang: Lang; label?: string }) {
  return (
    <a className="skip-link" href="#main">
      {label}
    </a>
  );
}

/** The dashboard's links, for its header and its phone menu. `children` (sign out) comes last. */
export function AppLinks({ lang, current, children }: Props) {
  const t = copy[lang].nav;
  return (
    <>
      <Link href="/app" aria-current={current === "app" ? "page" : undefined}>
        {t.app}
      </Link>
      <Link href="/pool" aria-current={current === "pool" ? "page" : undefined}>
        {t.pool}
      </Link>
      <Link href="/start">{t.start}</Link>
      {children}
    </>
  );
}

/** The links in the app header. */
export default function AppNav(props: Props) {
  return (
    <nav className="app-nav" aria-label={labels[props.lang].nav}>
      <AppLinks {...props} />
    </nav>
  );
}
