// Shared layout for /terms and /privacy: the app header, a title, the date, and plain sections.
// The text lives in each page's copy.ts, in Turkish and English (Turkish is the default).
import Link from "next/link";
import type { ReactNode } from "react";
import { SkipLink } from "../AppNav";
import type { Lang } from "../i18n-copy";
import LangSwitch from "../pool/LangSwitch";
import Wordmark from "../Wordmark";

export type LegalSection = { id: string; title: string; body: ReactNode };

export type LegalCopy = {
  title: string;
  updated: string;
  intro: ReactNode;
  sections: LegalSection[];
};

const labels = {
  tr: { lang: "Dil", toc: "Bu sayfada", terms: "Kullanım koşulları", privacy: "Gizlilik", home: "Ana sayfa" },
  en: { lang: "Language", toc: "On this page", terms: "Terms", privacy: "Privacy", home: "Home" },
};

export default function LegalPage({ lang, copy, current }: { lang: Lang; copy: LegalCopy; current: "terms" | "privacy" }) {
  const l = labels[lang];
  return (
    <div className="app" lang={lang}>
      <SkipLink lang={lang} />
      <header className="app-header">
        <Link href="/" className="wordmark-link" aria-label="CashDiff">
          <Wordmark />
        </Link>
        <nav className="app-nav" aria-label={l.toc}>
          <Link href="/terms" aria-current={current === "terms" ? "page" : undefined}>
            {l.terms}
          </Link>
          <Link href="/privacy" aria-current={current === "privacy" ? "page" : undefined}>
            {l.privacy}
          </Link>
        </nav>
        <div className="spacer" />
        <LangSwitch lang={lang} label={l.lang} />
      </header>

      <main className="dash legal" id="main">
        <h1>{copy.title}</h1>
        <p className="legal-updated">{copy.updated}</p>
        <div className="legal-intro">{copy.intro}</div>

        <nav className="legal-toc" aria-label={l.toc}>
          <ol>
            {copy.sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`}>{s.title}</a>
              </li>
            ))}
          </ol>
        </nav>

        {copy.sections.map((s) => (
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`}>
            <h2 id={`${s.id}-title`}>{s.title}</h2>
            {s.body}
          </section>
        ))}

        <p className="legal-back">
          <Link href="/">{l.home}</Link>
        </p>
      </main>
    </div>
  );
}
