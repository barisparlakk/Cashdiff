import type { Item } from "@/lib/items";
import { lowestPrice } from "@/lib/items";
import { DEFAULT_CAP_USDC, estimatePayout, formatDate, formatTry, formatUsdc } from "@/lib/money";
import { explorerUrl } from "@/lib/solana";
import type { Lang } from "../i18n-copy";
import { DEMO_STORE_URL, type DashCopy, type Reason } from "./copy";
import PriceChart from "./PriceChart";

export default function Purchases({
  items,
  error,
  lang,
  t,
}: {
  items: Item[] | null;
  error: boolean;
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
            <Row key={item.key} item={item} lang={lang} t={t} />
          ))}
        </ul>
      )}
    </section>
  );
}

export function Row({ item, lang, t }: { item: Item; lang: Lang; t: DashCopy }) {
  const name = item.title || item.url.replace(/^https?:\/\//, "");
  const rejected = item.status === "rejected";
  const lowest = lowestPrice(item);
  const diff = Math.max(item.purchasePrice - lowest, 0);
  const cap = item.capUsdc ?? DEFAULT_CAP_USDC;
  const hasChart = !rejected && item.prices.length > 0;

  return (
    <li className={`row row-${item.status}`}>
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
        <span className={`status status-${item.status}`}>{t.status[item.status]}</span>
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
                {diff > 0 && <span className="tri" aria-hidden="true" />}
              </dt>
              <dd>
                {formatTry(diff, lang)}
                <small>
                  {diff > 0
                    ? t.estimate(formatUsdc(estimatePayout(diff, cap), lang))
                    : t.cap(formatUsdc(cap, lang))}
                </small>
              </dd>
            </div>
          </dl>
        </>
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
        </p>
      )}
    </li>
  );
}
