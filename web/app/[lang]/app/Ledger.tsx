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

  return (
    <figure className="ledger">
      <dl>
        <div className="ledger-row">
          <dt>{t.paid}</dt>
          <dd>{paidText}</dd>
        </div>
        <div className="ledger-row">
          <dt>{t.basis}</dt>
          <dd>
            <span className="ledger-op" aria-hidden="true">
              −
            </span>
            {lowestText}
          </dd>
        </div>
        <div className="ledger-row ledger-total">
          <dt>
            {t.diff}
            <span className="tri" aria-hidden="true" />
          </dt>
          <dd>{diffText}</dd>
        </div>
      </dl>
      <figcaption>
        {paidOut > 0 && <span className="ledger-usdc">{t.paidOut(formatUsdc(paidOut, lang))}</span>}
        {(paidOut === 0 || payout > 0) && (
          <span className={paidOut > 0 ? undefined : "ledger-usdc"}>
            {t.estimate(formatUsdc(payout, lang))}
          </span>
        )}
        <span>{caption}</span>
        {note && <span>{note}</span>}
      </figcaption>
    </figure>
  );
}
