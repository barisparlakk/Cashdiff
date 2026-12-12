"use client";

import { switchLang, type Lang } from "./i18n-copy";

const LANGS: Lang[] = ["tr", "en"];

/** TR/EN for server-rendered pages: saves the cookie and loads this page in that language. */
export default function LangSwitch({ lang, label }: { lang: Lang; label: string }) {
  return (
    <nav className="lang-switch inline" aria-label={label}>
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={l === lang}
          onClick={() => {
            switchLang(l);
          }}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </nav>
  );
}
