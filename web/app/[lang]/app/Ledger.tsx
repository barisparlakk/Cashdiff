import type { CSSProperties, ReactNode } from "react";
import { formatPrice, formatUsdCents, formatUsdc, kurusToUsdCents, KURUS_PER_USDC } from "@/lib/money";
import type { Lang } from "../../i18n-copy";
import type { DashCopy } from "./copy";

/**
 * The product in one sum: what you paid, minus the price the payout is based on (the drop that
 * held, see payoutPrice in lib/item-display.ts), is the difference CashDiff pays back. Written out
 * like a receipt.
 */
export default function Ledger({
  paid,
  lowest,
  payout,
  paidOut = 0,
  rate = KURUS_PER_USDC,
  caption,
  note,
  lang,
  t,
  children,
}: {
  paid: number; // kuruş
  lowest: number; // kuruş: the payout price, summed
  payout: number; // micro-USDC, estimated for what isn't paid yet
  paidOut?: number; // micro-USDC already paid
  rate?: number; // kuruş per USDC for English USD display
  caption: string;
  note?: string | null;
  lang: Lang;
  t: DashCopy;
  children: ReactNode; // the heading above the big figure
}) {
  // On EN, subtract the rounded cents so the three dollar lines add up exactly.
  let paidText: string;
  let lowestText: string;
  let diffText: string;
  if (lang === "tr") {
    paidText = formatPrice(paid, lang, rate);
    lowestText = formatPrice(lowest, lang, rate);
    diffText = formatPrice(Math.max(paid - lowest, 0), lang, rate);
  } else {
    const paidCents = kurusToUsdCents(paid, rate);
    const lowestCents = kurusToUsdCents(lowest, rate);
    paidText = formatUsdCents(paidCents);
    lowestText = formatUsdCents(lowestCents);
    diffText = formatUsdCents(Math.max(paidCents - lowestCents, 0));
  }

  const owed = paid > lowest;
  // The big figure shrinks with its length, so long sums stay inside their column.
  const size = { "--n": diffText.length } as CSSProperties;

  return (
    <div className="wrap g da-top">
      <div className="da-lead">
        {children}
        <p className="da-fig" style={size}>
          {diffText}
        </p>
        <p className="da-line">
          {paidOut > 0 && <span className="da-strong">{t.paidOut(formatUsdc(paidOut, lang))}</span>}
          {(paidOut === 0 || payout > 0) && (
            <span className={paidOut > 0 ? undefined : "da-strong"}>{t.estimate(formatUsdc(payout, lang))}</span>
          )}
          <span className="da-caption">{caption}</span>
        </p>
      </div>
      <div>
        <dl className="rows kv">
          <div>
            <dt>{t.paid}</dt>
            <dd>{paidText}</dd>
          </div>
          <div>
            <dt>{t.basis}</dt>
            <dd>
              <span aria-hidden="true">− </span>
              {lowestText}
            </dd>
          </div>
          <div>
            <dt>{t.diff}</dt>
            <dd className={owed ? "pay" : undefined}>{diffText}</dd>
          </div>
        </dl>
        {note && <p className="small da-note">{note}</p>}
      </div>
    </div>
  );
}
