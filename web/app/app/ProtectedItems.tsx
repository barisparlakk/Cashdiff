"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { explorerUrl } from "@/lib/solana";
import { loadItems, type Item } from "@/lib/items";
import { formatTry, formatUsdc, supabase } from "@/lib/supabase";
import type { Lang } from "../i18n-copy";
import { locale, type DashCopy, type Reason } from "./copy";
import PriceChart from "./PriceChart";

const REFRESH_MS = 30_000;

type Props = { wallet: string | null; lang: Lang; t: DashCopy };

export default function ProtectedItems(props: Props) {
  const db = supabase();
  const { t } = props;
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    if (!db) return;
    db.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = db.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [db]);

  if (!db) {
    return (
      <div className="panel">
        <h2>{t.purchases}</h2>
        <p className="error">{t.noSupabase}</p>
      </div>
    );
  }
  if (session === undefined) {
    return (
      <div className="panel">
        <h2>{t.purchases}</h2>
        <p>{t.loading}</p>
      </div>
    );
  }
  if (!session) return <SignIn t={t} />;
  return <Items session={session} {...props} />;
}

/** Email one-time code, same flow as the extension (docs/INTERFACES.md §7). */
function SignIn({ t }: { t: DashCopy }) {
  const db = supabase()!;
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = sent
      ? await db.auth.verifyOtp({ email, token: code.trim(), type: "email" })
      : await db.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
    setBusy(false);
    if (error) setError(error.message);
    else if (!sent) setSent(true);
  };

  return (
    <div className="panel">
      <h2>{t.purchases}</h2>
      <p>{sent ? t.codeSent : t.signInBody}</p>
      <form className="signin" onSubmit={submit}>
        {!sent ? (
          <input
            key="email"
            type="email"
            required
            autoComplete="email"
            placeholder={t.emailPlaceholder}
            aria-label={t.emailLabel}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        ) : (
          <input
            key="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            required
            pattern="[0-9]{6,10}"
            placeholder={t.codeLabel}
            aria-label={t.codeLabel}
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        )}
        <button type="submit" disabled={busy}>
          {busy ? "…" : sent ? t.signIn : t.sendCode}
        </button>
      </form>
      {sent && (
        <button
          type="button"
          className="link-button"
          onClick={() => {
            setSent(false);
            setCode("");
          }}
        >
          {t.otherEmail}
        </button>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function Items({ session, wallet, lang, t }: Props & { session: Session }) {
  const db = supabase()!;
  const [items, setItems] = useState<Item[] | null>(null);
  const [payoutWallet, setPayoutWallet] = useState<string | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [list, user] = await Promise.all([
          loadItems(db),
          db.from("users").select("wallet_address").eq("id", session.user.id).maybeSingle(),
        ]);
        if (cancelled) return;
        setItems(list);
        setPayoutWallet(user.data?.wallet_address ?? null);
        setError(null);
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      }
    };
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [db, session.user.id]);

  const useThisWallet = async () => {
    if (!wallet) return;
    const { error } = await db
      .from("users")
      .update({ wallet_address: wallet })
      .eq("id", session.user.id);
    if (error) setError(error.message);
    else setPayoutWallet(wallet);
  };

  return (
    <div className="panel">
      <div className="panel-head">
        <h2>{t.purchases}</h2>
        <span className="muted small">{session.user.email}</span>
        <button type="button" className="link-button" onClick={() => db.auth.signOut()}>
          {t.signOut}
        </button>
      </div>

      {wallet && payoutWallet !== undefined && payoutWallet !== wallet && (
        <div className="notice">
          <span>{payoutWallet ? t.payoutDifferent : t.payoutMissing}</span>
          <button type="button" onClick={useThisWallet}>
            {t.payoutHere}
          </button>
        </div>
      )}
      {!wallet && payoutWallet === null && <div className="notice">{t.payoutConnect}</div>}

      {error && (
        <p className="error" role="alert">
          {t.loadError} {error}
        </p>
      )}

      {items === null ? (
        !error && <p>{t.loading}</p>
      ) : items.length === 0 ? (
        <p>{t.empty}</p>
      ) : (
        <ul className="items">
          {items.map((item) => (
            <ItemCard key={item.key} item={item} lang={lang} t={t} />
          ))}
        </ul>
      )}
    </div>
  );
}

export function ItemCard({ item, lang, t }: { item: Item; lang: Lang; t: DashCopy }) {
  const date = (iso: string) =>
    new Date(iso).toLocaleDateString(locale[lang], { day: "numeric", month: "short" });
  const name = item.title || item.url.replace(/^https?:\/\//, "");
  const meta = [
    item.store,
    t.bought(date(item.purchasedAt), formatTry(item.purchasePrice)),
    item.expiresAt && t.until(date(item.expiresAt)),
    item.capUsdc !== null && t.upTo(formatUsdc(item.capUsdc)),
  ].filter(Boolean);

  return (
    <li className="item">
      <div className="item-head">
        <a href={item.url} target="_blank" rel="noreferrer" className="item-title">
          {name}
        </a>
        <span className={`status status-${item.status}`}>{t.status[item.status]}</span>
      </div>
      <p className="item-meta">{meta.join(" · ")}</p>
      {item.status === "rejected" && item.reason && (
        <p className="item-meta">{t.reason[item.reason as Reason] ?? item.reason}</p>
      )}
      {item.status !== "rejected" && (
        <PriceChart
          prices={item.prices}
          purchasePrice={item.purchasePrice}
          purchasedAt={item.purchasedAt}
          t={t.chart}
        />
      )}
      {(item.policyPubkey || item.createTx) && (
        <p className="item-links">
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
