"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { useWallet } from "@solana/wallet-adapter-react";
import { loadItems, lowestPrice, type Item } from "@/lib/items";
import { DEFAULT_CAP_USDC, estimatePayout } from "@/lib/money";
import { supabase } from "@/lib/supabase";
import { LANG_COOKIE, type Lang } from "../i18n-copy";
import AppNav, { SkipLink } from "../AppNav";
import Wordmark from "../Wordmark";
import { dashCopy } from "./copy";
import Ledger from "./Ledger";
import Purchases from "./Purchases";
import SignIn from "./SignIn";
import WalletBox from "./WalletBox";
import WalletButton from "./WalletButton";

const LANGS: Lang[] = ["tr", "en"];
const REFRESH_MS = 30_000;

// Shown before sign-in, and while there's nothing protected yet: a ₺1.299 pair of
// headphones that dropped to ₺1.149.
const EXAMPLE = { paid: 129_900, lowest: 114_900 };

export default function Dashboard({ initialLang }: { initialLang: Lang }) {
  const [lang, setLang] = useState<Lang>(initialLang);
  const t = dashCopy[lang];
  const db = supabase();
  const { publicKey } = useWallet();
  const [session, setSession] = useState<Session | null | undefined>(db ? undefined : null);
  const { items, error } = useItems(db, session ?? null);

  useEffect(() => {
    if (!db) return;
    db.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = db.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [db]);

  function choose(next: Lang) {
    setLang(next);
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  }

  // The hero sum covers purchases that are (or were) protected.
  const counted = (items ?? []).filter((i) => i.status === "active" || i.status === "paid");
  const showExample = !session || counted.length === 0;
  const sum = showExample
    ? {
        paid: EXAMPLE.paid,
        lowest: EXAMPLE.lowest,
        payout: estimatePayout(EXAMPLE.paid - EXAMPLE.lowest, DEFAULT_CAP_USDC),
      }
    : counted.reduce(
        (acc, i) => {
          const low = lowestPrice(i);
          acc.paid += i.purchasePrice;
          acc.lowest += low;
          acc.payout += estimatePayout(i.purchasePrice - low, i.capUsdc ?? DEFAULT_CAP_USDC);
          return acc;
        },
        { paid: 0, lowest: 0, payout: 0 },
      );

  return (
    <div className="app" lang={lang}>
      <SkipLink lang={lang} />
      <header className="app-header">
        <Link href="/" className="wordmark-link" aria-label="CashDiff">
          <Wordmark />
        </Link>
        <span className="badge">Devnet</span>
        <AppNav lang={lang} current="app" />
        <div className="spacer" />
        <nav className="lang-switch inline" aria-label={t.switchLabel}>
          {LANGS.map((l) => (
            <button key={l} type="button" lang={l} aria-pressed={l === lang} onClick={() => choose(l)}>
              {l.toUpperCase()}
            </button>
          ))}
        </nav>
        {/* Once connected, the header button shows the wallet and lets you disconnect. */}
        {publicKey && <WalletButton />}
      </header>

      <main className="dash" id="main">
        <section className="hero">
          <div className="hero-sum">
            <h1>{showExample ? t.heroSignedOut : t.heroSignedIn}</h1>
            <Ledger
              paid={sum.paid}
              lowest={sum.lowest}
              payout={sum.payout}
              caption={showExample ? t.example : t.across(counted.length)}
              lang={lang}
              t={t}
            />
          </div>
          <aside className="hero-side">
            {!db ? (
              <div className="side-box">
                <p className="error">{t.noSupabase}</p>
              </div>
            ) : session === undefined ? (
              <div className="side-box">
                <p className="muted">{t.loading}</p>
              </div>
            ) : session === null ? (
              <SignIn db={db} t={t} />
            ) : (
              <WalletBox db={db} session={session} lang={lang} t={t} />
            )}
          </aside>
        </section>

        {session && <Purchases items={items} error={error} lang={lang} t={t} />}
      </main>
    </div>
  );
}

/** The signed-in user's purchases, refreshed every 30 seconds. */
function useItems(db: SupabaseClient | null, session: Session | null) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState(false);
  const userId = session?.user.id;

  useEffect(() => {
    setItems(null);
    setError(false);
    if (!db || !userId) return;
    let cancelled = false;
    const load = async () => {
      try {
        const list = await loadItems(db);
        if (!cancelled) {
          setItems(list);
          setError(false);
        }
      } catch (e) {
        console.error("loadItems", e);
        if (!cancelled) setError(true);
      }
    };
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [db, userId]);

  return { items, error };
}
