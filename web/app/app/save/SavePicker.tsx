"use client";

import { useEffect, useId, useState } from "react";
import { rateChart } from "@/lib/rate-chart";
import { microUsdcForTry, type RefQuote } from "@/lib/jupiter";
import { formatTry } from "@/lib/money";
import { liquidity, seriesChange, trustNotes, whatIf, type OptionData, type OptionId, type Snapshot } from "@/lib/savings";
import type { Lang } from "../../i18n-copy";
import { saveCopy, type SaveCopy } from "./copy";
import SwapBox from "./SwapBox";

const LOCALE = { tr: "tr-TR", en: "en-GB" } as const;
const DEFAULT_TRY = 200;

const tl = (lira: number, lang: Lang) => formatTry(Math.round(lira * 100), lang);
const pct = (f: number, lang: Lang) => {
  const p = Math.round(f * 1000) / 10 || 0; // one decimal, and never "-0.0%"
  return `${p > 0 ? "+" : ""}${p.toLocaleString(LOCALE[lang], { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`;
};
const usdShort = (usd: number, lang: Lang) =>
  usd.toLocaleString(LOCALE[lang], { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });

/** The amount box and one card per option: price in lira, 30-day chart, what-if, liquidity, trust. */
export default function SavePicker({ snapshot, lang }: { snapshot: Snapshot; lang: Lang }) {
  const t = saveCopy[lang];
  const [raw, setRaw] = useState(String(DEFAULT_TRY));
  // The dashboard links here with the refunds' lira value (?amount=412).
  useEffect(() => {
    const a = Number(new URLSearchParams(window.location.search).get("amount"));
    if (Number.isFinite(a) && a > 0 && a < 1e7) setRaw(String(Math.round(a)));
  }, []);
  // Jupiter's price for each option without a wallet (/api/swap/quotes, cached a minute).
  const [quotes, setQuotes] = useState<Partial<Record<OptionId, RefQuote | null>>>({});
  useEffect(() => {
    fetch("/api/swap/quotes")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => j?.quotes && setQuotes(j.quotes))
      .catch(() => {});
  }, []);
  const amount = Math.max(0, Number(raw.replace(",", ".")) || 0);
  const amountUsd = snapshot.usdcTry ? amount / snapshot.usdcTry : 0;
  // Turkey time on both sides: the server (UTC on Vercel) and the browser must render the same text.
  const when = new Date(snapshot.at).toLocaleString(LOCALE[lang], { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short", timeZone: "Europe/Istanbul" });

  return (
    <>
      <label className="save-amount">
        <span>{t.amountLabel}</span>
        <span className="save-amount-box">
          <span aria-hidden="true">₺</span>
          <input
            inputMode="decimal"
            value={raw}
            onChange={(e) => setRaw(e.target.value.replace(/[^\d.,]/g, "").slice(0, 9))}
            aria-describedby="save-amount-hint"
          />
        </span>
        <small id="save-amount-hint">{t.amountHint}</small>
      </label>

      <ul className="save-options">
        {snapshot.options.map((o) => (
          <OptionCard key={o.id} o={o} refQuote={quotes[o.id] ?? null} amount={amount} amountUsd={amountUsd} microUsdc={microUsdcForTry(amount, snapshot.usdcTry)} lang={lang} t={t} />
        ))}
      </ul>
      <p className="save-updated">{t.updated(when)}</p>
    </>
  );
}

function OptionCard({
  o,
  refQuote,
  amount,
  amountUsd,
  microUsdc,
  lang,
  t,
}: {
  o: OptionData;
  refQuote: RefQuote | null;
  amount: number;
  amountUsd: number;
  microUsdc: number;
  lang: Lang;
  t: SaveCopy;
}) {
  const name = t.names[o.id];
  const change = seriesChange(o.series);
  const value = whatIf(amount, o.series);
  const liq = o.id === "usd" ? null : liquidity(amountUsd, o.reserveUsd);
  const notes = trustNotes(o);

  return (
    <li className={`save-card save-${o.id}`}>
      <h2>
        {name} <span className="save-symbol">{o.symbol}</span>
      </h2>
      <p className="save-price">
        <b>{o.priceTry === null ? "—" : tl(o.priceTry, lang)}</b> <span>{t.perUnit(o.symbol)}</span>
        {o.change24h !== null && (
          <span className={o.change24h >= 0 ? "up" : "down"}>
            {t.change24h} {pct(o.change24h / 100, lang)}
          </span>
        )}
      </p>

      <Spark o={o} name={name} lang={lang} t={t} />

      {value !== null && change !== null ? (
        <p className="save-whatif">
          {t.whatIf(tl(amount, lang), tl(value, lang))}{" "}
          <b className={change >= 0 ? "up" : "down"}>{pct(change, lang)}</b>
        </p>
      ) : (
        <p className="save-whatif">{t.noChart}</p>
      )}

      {o.id === "usd" ? (
        <p className="save-check">{t.keep}</p>
      ) : (
        <div className="save-check">
          <h3>{t.liquidityTitle}</h3>
          <p className={`liq-${liq}`}>{t.liquidity[liq!]}</p>
          {o.reserveUsd !== null && <p className="save-small">{t.poolDepth(usdShort(o.reserveUsd, lang))}</p>}
        </div>
      )}

      {(notes.length > 0 || o.holders !== null) && (
        <div className="save-check">
          <h3>{t.trustTitle}</h3>
          {notes.map((n) => (
            <p key={n}>{t.trust[n]}</p>
          ))}
          {o.holders !== null && <p className="save-small">{t.holders(o.holders.toLocaleString(LOCALE[lang]))}</p>}
        </div>
      )}

      {o.id !== "usd" && <SwapBox o={o} refQuote={refQuote} microUsdc={microUsdc} liraValue={amount} lang={lang} t={t} />}
    </li>
  );
}

function Spark({ o, name, lang, t }: { o: OptionData; name: string; lang: Lang; t: SaveCopy }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const W = 300;
  const H = 70;
  const c = rateChart(
    o.series.map((p) => ({ at: `${p.day}T12:00:00Z`, kurus: p.price * 100, posted: false })),
    W,
    H,
  );
  if (!c || o.series.length < 2) return <div className="save-spark save-spark-empty" />;
  const area = `${c.line} L${W} ${H} L0 ${H} Z`;
  return (
    <svg
      className="save-spark"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={t.chartLabel(name, tl(c.lo / 100, lang), tl(c.hi / 100, lang))}
    >
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.25" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#g${id})`} />
      <path d={c.line} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
