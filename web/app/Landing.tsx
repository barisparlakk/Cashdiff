"use client";

import Link from "next/link";
import { useState } from "react";
import { copy, LANG_COOKIE, type Lang } from "./i18n-copy";
import WaitlistForm from "./WaitlistForm";
import Wordmark from "./Wordmark";

const LANGS: Lang[] = ["tr", "en"];

export default function Landing({ initialLang }: { initialLang: Lang }) {
  const [lang, setLang] = useState<Lang>(initialLang);
  const t = copy[lang];

  function choose(next: Lang) {
    setLang(next);
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  }

  return (
    <>
      <nav className="lang-switch" aria-label={t.switchLabel}>
        {LANGS.map((l) => (
          <button key={l} type="button" lang={l} aria-pressed={l === lang} onClick={() => choose(l)}>
            {l.toUpperCase()}
          </button>
        ))}
      </nav>
      <main lang={lang}>
        <h1>
          <Wordmark />
        </h1>
        <p className="slogan">{t.slogan}</p>
        <p>{t.lead}</p>
        <WaitlistForm t={t.waitlist} />
        <Link href="/app" className="app-link">
          {t.appLink}
        </Link>
      </main>
    </>
  );
}
