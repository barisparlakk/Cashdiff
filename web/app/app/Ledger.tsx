import { formatTry, formatUsdc } from "@/lib/money";
import type { Lang } from "../i18n-copy";
import type { DashCopy } from "./copy";

/**
 * The product in one sum: what you paid, minus the lowest price since, is the difference
 * CashDiff pays back. Written out like a receipt.
 */
export default function Ledger({
  paid,
  lowest,
  payout,
  paidOut = 0,
  caption,
  lang,
  t,
}: {
  paid: number; // kuruş
  lowest: number; // kuruş
  payout: number; // micro-USDC, estimated for what isn't paid yet
  paidOut?: number; // micro-USDC already paid
  caption: string;
  lang: Lang;
  t: DashCopy;
}) {
  const diff = Math.max(paid - lowest, 0);
  return (
    <figure className="ledger">
      <dl>
        <div className="ledger-row">
          <dt>{t.paid}</dt>
          <dd>{formatTry(paid, lang)}</dd>
        </div>
        <div className="ledger-row">
          <dt>{t.lowest}</dt>
          <dd>
            <span className="ledger-op" aria-hidden="true">
              −
            </span>
            {formatTry(lowest, lang)}
          </dd>
        </div>
        <div className="ledger-row ledger-total">
          <dt>
            {t.diff}
            <span className="tri" aria-hidden="true" />
          </dt>
          <dd>{formatTry(diff, lang)}</dd>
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
      </figcaption>
    </figure>
  );
}
