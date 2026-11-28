import type { Item } from "@/lib/items";
import { itemName, lowestPrice } from "@/lib/items";
import { DEFAULT_CAP_USDC, estimatePayout, formatDate, formatTry, formatUsdc, formatWhen } from "@/lib/money";
import type { Drop } from "@/lib/progress";
import { explorerUrl } from "@/lib/solana";
import type { Lang } from "../i18n-copy";
import { DEMO_STORE_URL, type DashCopy, type Reason, type Status } from "./copy";
import PriceChart from "./PriceChart";

type VoiceState = "connecting" | "listening";
/** Why the voice call on one row failed: the microphone was blocked, or voice is unavailable. */
export type VoiceError = { key: string; kind: "mic" | "unavailable" };

export default function Purchases({
  items,
  error,
  justPaid = [],
  rate,
  lang,
  t,
  onAsk,
  activeKey,
  voiceState,
  voiceError,
}: {
  items: Item[] | null;
  error: boolean;
  justPaid?: string[]; // keys of purchases paid while the page was open
  rate?: number; // the pool's live kuruş per USDC, for estimates
  lang: Lang;
  t: DashCopy;
  onAsk?: (key: string) => void;
  activeKey?: string | null;
  voiceState?: VoiceState;
  voiceError?: VoiceError | null;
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
              lang={lang}
              t={t}
              onAsk={onAsk ? () => onAsk(item.key) : undefined}
              active={activeKey === item.key}
              voiceState={voiceState}
              voiceError={voiceError?.key === item.key ? voiceError.kind : null}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

export function Row({
  item,
  justPaid = false,
  rate,
  lang,
  t,
  onAsk,
  active = false,
  voiceState,
  voiceError = null,
}: {
  item: Item;
  justPaid?: boolean;
  rate?: number;
  lang: Lang;
  t: DashCopy;
  onAsk?: () => void;
  active?: boolean;
  voiceState?: VoiceState;
  voiceError?: VoiceError["kind"] | null;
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

      {/* Not on pending rows: accepting one replaces its row, which would end the call. */}
      {!rejected && item.status !== "pending" && onAsk && (
        <div className="row-voice">
          <button type="button" className="btn btn-small btn-ghost" onClick={onAsk} aria-pressed={active}>
            {active ? t.voiceEnd : t.voiceAsk}
          </button>
          {active && (
            <span className="muted" role="status">
              {voiceState === "listening" ? t.voiceListening : t.voiceConnecting}
            </span>
          )}
        </div>
      )}
      {voiceError && (
        <p className="row-note error" role="alert">
          {voiceError === "mic" ? t.voiceMicBlocked : t.voiceUnavailable}
        </p>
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
