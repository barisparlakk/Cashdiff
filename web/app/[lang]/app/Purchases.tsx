import type { Item } from "@/lib/items";
import { itemName, lowestPrice, payoutPrice } from "@/lib/items";
import {
  DEFAULT_CAP_USDC,
  estimatePayout,
  formatDate,
  formatPrice,
  formatUsdCents,
  formatUsdc,
  formatWhen,
  kurusToUsdCents,
} from "@/lib/money";
import type { Drop } from "@/lib/progress";
import { explorerUrl } from "@/lib/solana";
import type { Lang } from "../../i18n-copy";
import { demoStoreUrl, type DashCopy, type Reason, type Status } from "./copy";
import PriceChart from "./PriceChart";

export default function Purchases({
  items,
  error,
  justPaid = [],
  rate,
  lang,
  t,
}: {
  items: Item[] | null;
  error: boolean;
  justPaid?: string[]; // keys of purchases paid while the page was open
  rate?: number; // the pool's live kuruş per USDC, for estimates
  lang: Lang;
  t: DashCopy;
}) {
  return (
    <section className="sec da-buys" aria-labelledby="purchases-title">
      <div className="wrap">
        <h2 id="purchases-title">
          {t.purchases}
          {items && items.length > 0 && <span className="da-count">{items.length}</span>}
        </h2>
        {error && (
          <p className="msg bad da-state" role="alert">
            {t.loadError}
          </p>
        )}
        {items === null ? (
          !error && <p className="body da-state">{t.loading}</p>
        ) : items.length === 0 ? (
          <div className="da-empty">
            <p className="da-empty-title">{t.emptyTitle}</p>
            <p className="body">{t.emptyBody}</p>
            <a className="btn" href={demoStoreUrl(lang)} target="_blank" rel="noreferrer">
              {t.openDemo}
            </a>
          </div>
        ) : (
          <ul className="da-list">
            {items.map((item) => (
              <Row
                key={item.key}
                item={item}
                justPaid={justPaid.includes(item.key)}
                rate={rate}
                lang={lang}
                t={t}
              />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export function Row({
  item,
  justPaid = false,
  rate,
  lang,
  t,
}: {
  item: Item;
  justPaid?: boolean;
  rate?: number;
  lang: Lang;
  t: DashCopy;
}) {
  const name = itemName(item, lang);
  const rejected = item.status === "rejected";
  const lowest = lowestPrice(item); // for the chart
  const basis = payoutPrice(item); // what the program pays against
  const diff = Math.max(item.purchasePrice - basis, 0);
  const cap = item.capUsdc ?? DEFAULT_CAP_USDC;
  const hasChart = !rejected && item.prices.length > 0;
  const shown: Status = item.status === "active" && item.drop ? "confirming" : item.status;
  const mark = shown === "paid" ? " pd" : shown === "active" || shown === "confirming" ? "" : " off";

  let paidText: string;
  let basisText: string;
  let diffText: string;
  if (lang === "tr") {
    paidText = formatPrice(item.purchasePrice, lang, rate);
    basisText = formatPrice(basis, lang, rate);
    diffText = formatPrice(diff, lang, rate);
  } else {
    const paidCents = kurusToUsdCents(item.purchasePrice, rate);
    const basisCents = kurusToUsdCents(basis, rate);
    paidText = formatUsdCents(paidCents);
    basisText = formatUsdCents(basisCents);
    diffText = formatUsdCents(Math.max(paidCents - basisCents, 0));
  }

  // Under the figures: what was paid, what is estimated, or the most that can be paid.
  const under = item.payout
    ? t.paidOut(formatUsdc(item.payout.amountUsdc, lang))
    : item.status === "paid"
      ? null // paid, but the amount couldn't be read: show none rather than a guess
      : item.status === "active" && item.drop
        ? // Only a drop the agent is confirming: a dip that recovered pays nothing.
          t.estimate(formatUsdc(estimatePayout(item.purchasePrice - item.drop.price, cap, rate), lang))
        : t.cap(formatUsdc(cap, lang));

  return (
    <li className={justPaid ? "da-row da-justpaid" : "da-row"}>
      <div className="da-info">
        <h3>
          <a href={item.url} target="_blank" rel="noreferrer">
            {name}
          </a>
        </h3>
        <p className="da-facts">
          <span>{t.store(item.store)}</span>
          {/* With a chart, the dates are on its axis. */}
          {!hasChart && (
            <span>
              {t.bought} {formatDate(item.purchasedAt, lang)}
            </span>
          )}
        </p>
        <span className={`stat${mark}`}>{t.status[shown]}</span>

        {rejected ? (
          <p className="body da-why">{item.reason ? t.reason[item.reason as Reason] : null}</p>
        ) : !hasChart ? (
          <p className="body da-why">{t.noReadings}</p>
        ) : (
          <>
            <dl className="da-sum">
              <div>
                <dt>{t.paid}</dt>
                <dd>{paidText}</dd>
              </div>
              <div>
                <dt>{t.basis}</dt>
                <dd>{basisText}</dd>
              </div>
              <div>
                <dt>{t.diff}</dt>
                <dd className={diff > 0 ? "pay" : undefined}>{diffText}</dd>
              </div>
            </dl>
            {under && <p className="small da-under">{under}</p>}
          </>
        )}

        {shown === "confirming" && item.drop && <p className="da-drop">{dropNote(item.drop, rate, lang, t)}</p>}

        {(item.policyPubkey || item.createTx) && (
          <p className="da-links">
            {item.policyPubkey && (
              <a className="link" href={explorerUrl("address", item.policyPubkey)} target="_blank" rel="noreferrer">
                {t.policyLink}
              </a>
            )}
            {item.createTx && (
              <a className="link" href={explorerUrl("tx", item.createTx)} target="_blank" rel="noreferrer">
                {t.txLink}
              </a>
            )}
            {item.payout?.tx && (
              <a className="link" href={explorerUrl("tx", item.payout.tx)} target="_blank" rel="noreferrer">
                {t.payoutLink}
              </a>
            )}
          </p>
        )}
      </div>

      {hasChart && (
        <PriceChart
          prices={item.prices}
          purchasePrice={item.purchasePrice}
          lowest={lowest}
          purchasedAt={item.purchasedAt}
          expiresAt={item.expiresAt}
          rate={rate}
          lang={lang}
          t={t}
        />
      )}
    </li>
  );
}

/** Where a drop being confirmed stands: when we saw it, and when the payout is due. */
function dropNote(drop: Drop, rate: number | undefined, lang: Lang, t: DashCopy) {
  const price = formatPrice(drop.price, lang, rate);
  const seen = formatWhen(drop.seenAt, lang);
  if (!drop.payableAt) return t.dropSeenNoGap(price, seen);
  if (Date.now() >= Date.parse(drop.payableAt)) return t.dropHeld;
  return t.dropSeen(price, seen, formatWhen(drop.payableAt, lang));
}
