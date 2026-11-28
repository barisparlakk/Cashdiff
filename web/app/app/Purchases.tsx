import type { ReactNode } from "react";
import type { Item } from "@/lib/items";
import { itemName, lowestPrice } from "@/lib/items";
import { DEFAULT_CAP_USDC, estimatePayout, formatDate, formatTry, formatUsdc, formatWhen } from "@/lib/money";
import type { Drop } from "@/lib/progress";
import { explorerUrl } from "@/lib/solana";
import type { Lang } from "../i18n-copy";
import { DEMO_STORE_URL, type DashCopy, type Reason, type Status } from "./copy";
import PriceChart from "./PriceChart";

export default function Purchases({
  items,
  error,
  justPaid = [],
  rate,
  ask = null,
  lang,
  t,
}: {
  items: Item[] | null;
  error: boolean;
  justPaid?: string[]; // keys of purchases paid while the page was open
  rate?: number; // the pool's live kuruş per USDC, for estimates
  ask?: AskProps | null; // "Ask CashDiff", when the voice agent is configured
  lang: Lang;
  t: DashCopy;
}) {
  return (
    <section className="purchases" aria-labelledby="purchases-title">
      <h2 id="purchases-title">
        {t.purchases}
        {items && items.length > 0 && <span className="count">{items.length}</span>}
      </h2>
      {error && (
        <p className="error" role="alert">
          {t.loadError}
        </p>
      )}
      {items === null ? (
        !error && <p className="muted">{t.loading}</p>
      ) : items.length === 0 ? (
        <div className="empty">
          <p className="empty-title">{t.emptyTitle}</p>
          <p>{t.emptyBody}</p>
          <a className="btn" href={DEMO_STORE_URL} target="_blank" rel="noreferrer">
            {t.openDemo}
          </a>
        </div>
      ) : (
        <ul className="rows">
          {items.map((item) => (
            <Row
              key={item.key}
              item={item}
              justPaid={justPaid.includes(item.key)}
              rate={rate}
              onAsk={ask ? () => ask.onAsk(item.key) : undefined}
              askPanel={ask && ask.activeKey === item.key ? ask.panel : null}
              lang={lang}
              t={t}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

/** "Ask CashDiff": which row it's open for, how to open it, and the open panel. */
export type AskProps = { activeKey: string | null; onAsk: (key: string) => void; panel: ReactNode };

export function Row({
  item,
  justPaid = false,
  rate,
  onAsk,
  askPanel = null,
  lang,
  t,
}: {
  item: Item;
  justPaid?: boolean;
  rate?: number;
  onAsk?: () => void;
  askPanel?: ReactNode;
  lang: Lang;
  t: DashCopy;
}) {
  const name = itemName(item);
  const rejected = item.status === "rejected";
  const lowest = lowestPrice(item);
  const diff = Math.max(item.purchasePrice - lowest, 0);
  const cap = item.capUsdc ?? DEFAULT_CAP_USDC;
  const hasChart = !rejected && item.prices.length > 0;
  const shown: Status = item.status === "active" && item.drop ? "confirming" : item.status;

  return (
    <li className={`row row-${shown}`}>
      <div className="row-head">
        <div className="row-name">
          <h3>
            <a href={item.url} target="_blank" rel="noreferrer">
              {name}
            </a>
          </h3>
          <p className="row-facts">
            <span>{t.store(item.store)}</span>
            {/* With a chart, the dates are on its axis. */}
            {!hasChart && (
              <span>
                <span className="muted">{t.bought}</span> {formatDate(item.purchasedAt, lang)}
              </span>
            )}
          </p>
        </div>
        <span className={`status status-${shown}`}>{t.status[shown]}</span>
      </div>

      {rejected ? (
        <p className="row-note">{item.reason ? t.reason[item.reason as Reason] : null}</p>
      ) : !hasChart ? (
        <p className="row-note">{t.noReadings}</p>
      ) : (
        <>
          <PriceChart
            prices={item.prices}
            purchasePrice={item.purchasePrice}
            lowest={lowest}
            purchasedAt={item.purchasedAt}
            expiresAt={item.expiresAt}
            lang={lang}
            t={t}
          />
          <dl className="row-sum">
            <div>
              <dt>{t.paid}</dt>
              <dd>{formatTry(item.purchasePrice, lang)}</dd>
            </div>
            <div>
              <dt>{t.lowest}</dt>
              <dd>{formatTry(lowest, lang)}</dd>
            </div>
            <div className={diff > 0 ? "row-diff has-diff" : "row-diff"}>
              <dt>
                {t.diff}
                {diff > 0 && <span className={justPaid ? "tri tri-drop" : "tri"} aria-hidden="true" />}
              </dt>
              <dd>
                {formatTry(diff, lang)}
                <small>
                  {item.payout
                    ? t.paidOut(formatUsdc(item.payout.amountUsdc, lang))
                    : item.status === "paid"
                      ? null // paid, but the amount couldn't be read: show none rather than a guess
                      : item.status === "active" && item.drop
                        ? // Only a drop the agent is confirming: a dip that recovered pays nothing.
                          t.estimate(
                            formatUsdc(estimatePayout(item.purchasePrice - item.drop.price, cap, rate), lang),
                          )
                        : t.cap(formatUsdc(cap, lang))}
                </small>
              </dd>
            </div>
          </dl>
        </>
      )}

      {shown === "confirming" && item.drop && (
        <p className="row-progress">{dropNote(item.drop, lang, t)}</p>
      )}

      {(item.policyPubkey || item.createTx) && (
        <p className="row-links">
          {item.policyPubkey && (
            <a href={explorerUrl("address", item.policyPubkey)} target="_blank" rel="noreferrer">
              {t.policyLink}
            </a>
          )}
          {item.createTx && (
            <a href={explorerUrl("tx", item.createTx)} target="_blank" rel="noreferrer">
              {t.txLink}
            </a>
          )}
          {item.payout?.tx && (
            <a href={explorerUrl("tx", item.payout.tx)} target="_blank" rel="noreferrer">
              {t.payoutLink}
            </a>
          )}
        </p>
      )}

      {onAsk && !askPanel && item.status !== "rejected" && item.status !== "pending" && (
        <button type="button" className="link-button ask-button" onClick={onAsk}>
          {t.askButton}
        </button>
      )}
      {askPanel}
    </li>
  );
}

/** Where a drop being confirmed stands: when we saw it, and when the payout is due. */
function dropNote(drop: Drop, lang: Lang, t: DashCopy) {
  const price = formatTry(drop.price, lang);
  const seen = formatWhen(drop.seenAt, lang);
  if (!drop.payableAt) return t.dropSeenNoGap(price, seen);
  if (Date.now() >= Date.parse(drop.payableAt)) return t.dropHeld;
  return t.dropSeen(price, seen, formatWhen(drop.payableAt, lang));
}
