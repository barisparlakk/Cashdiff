"use client";

import { switchLang, type Lang } from "./i18n-copy";
import SiteIcon from "./SiteIcon";

/**
 * One button that shows the other language. By default it saves the cookie and loads this page in
 * that language; pass `onSwitch` to change the language without a reload.
 */
export default function LangSwitch({
  lang,
  label,
  onSwitch = switchLang,
}: {
  lang: Lang;
  label?: string;
  onSwitch?: (lang: Lang) => void;
}) {
  const other: Lang = lang === "tr" ? "en" : "tr";
  return (
    <button
      type="button"
      className="lng"
      lang={other}
      aria-label={other === "tr" ? "TR, Türkçe" : "EN, English"}
      title={label}
      onClick={() => {
        onSwitch(other);
      }}
    >
      <SiteIcon name="globe" size={17} />
      {other.toUpperCase()}
    </button>
  );
}
