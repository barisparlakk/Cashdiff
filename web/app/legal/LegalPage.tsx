// Shared layout for /terms and /privacy: the site header, a title, the date, the contents and
// plain sections. The text lives in each page's copy.ts, in Turkish and English (Turkish is the
// default).
import Link from "@/app/SiteLink";
import type { ReactNode } from "react";
import type { Lang } from "../i18n-copy";
import LegalToc from "../pages/LegalToc";
import SitePage from "../SitePage";
import "../pages/legal.css";

export type LegalSection = { id: string; title: string; body: ReactNode };

export type LegalCopy = {
  title: string;
  updated: string;
  intro: ReactNode;
  sections: LegalSection[];
};

const labels = {
  tr: { toc: "Bu sayfada", home: "Ana sayfa" },
  en: { toc: "On this page", home: "Home" },
};

export default function LegalPage({
  lang,
  copy,
  aliasIds,
}: {
  lang: Lang;
  copy: LegalCopy;
  aliasIds: string[];
}) {
  const l = labels[lang];
  return (
    // "home" is not in the header, so no link is marked as the current page.
    <SitePage lang={lang} current="home">
      <div className="wrap head lg-head">
        <h1>{copy.title}</h1>
        <p className="small">{copy.updated}</p>
      </div>

      <div className="wrap lg-body">
        <LegalToc label={l.toc} items={copy.sections.map(({ id, title }) => ({ id, title }))} />

        <div className="lg-text">
          {copy.intro}

          {copy.sections.map((s, i) => {
            const alias = aliasIds[i];
            return (
              <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`}>
                {/* Keep #hash links working after a language switch without client JS. */}
                {alias && alias !== s.id && <span id={alias} className="lg-alias" />}
                <h2 id={`${s.id}-title`}>{s.title}</h2>
                {s.body}
              </section>
            );
          })}

          <p className="lg-back">
            <Link href="/">{l.home}</Link>
          </p>
        </div>
      </div>
    </SitePage>
  );
}
