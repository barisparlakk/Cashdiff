"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { explorerUrl } from "@/lib/solana";
import { loadItems, type Item } from "@/lib/items";
import { formatTry, formatUsdc, supabase } from "@/lib/supabase";
import PriceChart from "./PriceChart";

const REFRESH_MS = 30_000;

const STATUS: Record<Item["status"], string> = {
  pending: "Checking price",
  rejected: "Not protected",
  active: "Protected",
  paid: "Paid out",
  expired: "Expired",
  cancelled: "Cancelled",
};

const REASON: Record<string, string> = {
  price_mismatch: "The price we saw didn't match your order.",
  exposure_limit: "The pool is full right now. Try again later.",
  fetch_failed: "We couldn't read the product page.",
  not_a_product_page: "That page isn't a product page.",
  already_protected: "This order is already protected.",
  internal_error: "Something went wrong on our side.",
};

const date = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export default function ProtectedItems({ wallet }: { wallet: string }) {
  const db = supabase();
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
        <h2>Protected purchases</h2>
        <p className="error">Supabase isn't configured for this site.</p>
      </div>
    );
  }
  if (session === undefined) return <div className="panel">Loading…</div>;
  if (!session) return <SignIn />;
  return <Items session={session} wallet={wallet} />;
}

/** Email one-time code, same flow as the extension (docs/INTERFACES.md §7). */
function SignIn() {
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
      <h2>Protected purchases</h2>
      <p>Sign in with the email you use in the CashDiff extension to see your purchases.</p>
      <form className="signin" onSubmit={submit}>
        {!sent ? (
          <input
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            aria-label="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        ) : (
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            pattern="[0-9]{6,10}"
            placeholder="Code from your email"
            aria-label="Code from your email"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        )}
        <button type="submit" disabled={busy}>
          {busy ? "…" : sent ? "Sign in" : "Email me a code"}
        </button>
      </form>
      {sent && (
        <button type="button" className="link-button" onClick={() => setSent(false)}>
          Use a different email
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

function Items({ session, wallet }: { session: Session; wallet: string }) {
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
        <h2>Protected purchases</h2>
        <span className="muted small">{session.user.email}</span>
        <button type="button" className="link-button" onClick={() => db.auth.signOut()}>
          Sign out
        </button>
      </div>

      {payoutWallet !== undefined && payoutWallet !== wallet && (
        <div className="notice">
          {payoutWallet
            ? "Payouts go to a different wallet than the one connected."
            : "No payout wallet saved yet."}{" "}
          <button type="button" onClick={useThisWallet}>
            Pay out to this wallet
          </button>
        </div>
      )}

      {error && (
        <p className="error" role="alert">
          Couldn't load your purchases: {error}
        </p>
      )}

      {items === null ? (
        !error && <p>Loading…</p>
      ) : items.length === 0 ? (
        <p>
          Nothing protected yet. Buy something in a supported store with the CashDiff extension
          on, and it shows up here.
        </p>
      ) : (
        <ul className="items">
          {items.map((item) => (
            <ItemCard key={item.key} item={item} />
          ))}
        </ul>
      )}
    </div>
  );
}

function ItemCard({ item }: { item: Item }) {
  const name = item.title || item.url.replace(/^https?:\/\//, "");
  return (
    <li className="item">
      <div className="item-head">
        <a href={item.url} target="_blank" rel="noreferrer" className="item-title">
          {name}
        </a>
        <span className={`status status-${item.status}`}>{STATUS[item.status]}</span>
      </div>
      <p className="item-meta">
        {item.store} · bought {date(item.purchasedAt)} for {formatTry(item.purchasePrice)}
        {item.expiresAt && <> · protected until {date(item.expiresAt)}</>}
        {item.capUsdc !== null && <> · up to {formatUsdc(item.capUsdc)}</>}
      </p>
      {item.status === "rejected" && item.reason && (
        <p className="item-meta">{REASON[item.reason] ?? item.reason}</p>
      )}
      {item.status !== "rejected" && (
        <PriceChart
          prices={item.prices}
          purchasePrice={item.purchasePrice}
          purchasedAt={item.purchasedAt}
        />
      )}
      {(item.policyPubkey || item.createTx) && (
        <p className="item-links">
          {item.policyPubkey && (
            <a href={explorerUrl("address", item.policyPubkey)} target="_blank" rel="noreferrer">
              Policy on Explorer
            </a>
          )}
          {item.createTx && (
            <a href={explorerUrl("tx", item.createTx)} target="_blank" rel="noreferrer">
              Creation tx
            </a>
          )}
        </p>
      )}
    </li>
  );
}
