"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { useWallet } from "@solana/wallet-adapter-react";
import { itemName, loadItems, payoutPrice, type Item } from "@/lib/items";
import { DEFAULT_CAP_USDC, estimatePayout, formatUsdc, KURUS_PER_USDC } from "@/lib/money";
import { loadRate } from "@/lib/pool";
import { refreshDelay } from "@/lib/progress";
import { supabase } from "@/lib/supabase";
import { EXAMPLE, EXAMPLE_USD_TRY, exampleRateLabel, exampleReceipt } from "../../home-config";
import { switchLang, type Lang } from "../../i18n-copy";
import { pageTitle } from "../../seo";
import AppNav, { SkipLink } from "../../AppNav";
import Wordmark from "../../Wordmark";
import { dashCopy } from "./copy";
import Ledger from "./Ledger";
import Payouts from "./Payouts";
import Purchases from "./Purchases";
import SignIn from "./SignIn";
import WalletBox from "./WalletBox";
import WalletButton from "./WalletButton";
import { usePollarWallet } from "./PollarWallet";
import { rememberSignOut } from "@/lib/extension";
import { useExtensionHandoff } from "./useExtensionHandoff";

const LANGS: Lang[] = ["tr", "en"];
const AskCashDiff = dynamic(() => import("./AskCashDiff"), { ssr: false });

export default function Dashboard({ initialLang, voiceEnabled }: { initialLang: Lang; voiceEnabled: boolean }) {
  const [lang, setLang] = useState<Lang>(initialLang);
  const t = dashCopy[lang];
  const db = supabase();
  const { publicKey } = useWallet();
  const pollar = usePollarWallet();
  const [session, setSession] = useState<Session | null | undefined>(db ? undefined : null);
  const { items, error, justPaid } = useItems(db, session ?? null);
  const { rate, live } = useRate();
  useExtensionHandoff(db, session);

  useEffect(() => {
    if (!db) return;
    db.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = db.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [db]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = pageTitle("app", lang);
  }, [lang]);

  function choose(next: Lang) {
    setLang(next);
    switchLang(next);
  }

  // The hero sum covers purchases that are (or were) protected.
  const counted = (items ?? []).filter((i) => i.status === "active" || i.status === "paid");
  const showExample = !session || counted.length === 0;
  const receiptRate = showExample && lang === "en" ? Math.round(EXAMPLE_USD_TRY * 100) : rate;
  const sum = showExample
    ? {
        paid: EXAMPLE.paid,
        lowest: EXAMPLE.qualifying,
        payout: exampleReceipt(lang, rate).payout,
      }
    : counted.reduce(
        (acc, i) => {
          acc.paid += i.purchasePrice;
          acc.lowest += payoutPrice(i); // the price the payout uses, so the sum matches what's paid
          // Paid purchases count what was paid (paidOut below), not an estimate; active ones
          // only while the agent is confirming a drop (a dip that recovered pays nothing).
          if (i.status === "active" && i.drop) {
            acc.payout += estimatePayout(
              i.purchasePrice - i.drop.price,
              i.capUsdc ?? DEFAULT_CAP_USDC,
              rate,
            );
          }
          return acc;
        },
        { paid: 0, lowest: 0, payout: 0 },
      );

  const paidOut = showExample ? 0 : counted.reduce((n, i) => n + (i.payout?.amountUsdc ?? 0), 0);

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
        {publicKey && <WalletButton lang={lang} />}
        {db && session && (
          <button
            type="button"
            className="header-signout"
            aria-label={t.signOut}
            title={session.user.email ?? undefined}
            onClick={() => {
              rememberSignOut(); // the extension's account doesn't sign the dashboard back in (§7)
              pollar?.logout(); // the next account on this browser mustn't get this Pollar wallet
              // "local": end only this browser's session. The default ("global") ends every
              // session of the user, so the extension would be signed out too.
              db.auth.signOut({ scope: "local" });
            }}
          >
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
              <path d="M10 17l-5-5 5-5" />
              <path d="M5 12h11" />
            </svg>
            <span className="header-signout-label">{t.signOut}</span>
          </button>
        )}
      </header>

      <main className="dash" id="main">
        <section className="hero">
          <div className="hero-sum">
            <h1>{showExample ? t.heroSignedOut : t.heroSignedIn}</h1>
            <Ledger
              paid={sum.paid}
              lowest={sum.lowest}
              payout={sum.payout}
              paidOut={paidOut}
              rate={receiptRate}
              caption={showExample ? t.example : t.across(counted.length)}
              note={showExample ? t.exampleRate(exampleRateLabel()) : t.rateNote(live)}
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

        {session && (voiceEnabled && db ? (
          <AskCashDiff
            key={session.user.id}
            db={db}
            session={session}
            items={items}
            error={error}
            justPaid={justPaid.map((i) => i.key)}
            rate={rate}
            lang={lang}
            t={t}
          />
        ) : (
          <Purchases
            items={items}
            error={error}
            justPaid={justPaid.map((i) => i.key)}
            rate={rate}
            lang={lang}
            t={t}
          />
        ))}
        {session && items && <Payouts items={items} lang={lang} t={t} />}
        <p className="sr-only" aria-live="polite">
          {justPaid.map((i) => t.payoutAnnounce(itemName(i, lang), formatUsdc(i.payout!.amountUsdc, lang))).join(" ")}
        </p>
      </main>
    </div>
  );
}

/**
 * The signed-in user's purchases: refreshed every 30 seconds, or every 10 while a drop is
 * being confirmed. `justPaid` holds the purchases paid since the previous load.
 */
function useItems(db: SupabaseClient | null, session: Session | null) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState(false);
  const [justPaid, setJustPaid] = useState<Item[]>([]);
  const paidKeys = useRef<Set<string> | null>(null); // null until the first load
  const userId = session?.user.id;

  useEffect(() => {
    setItems(null);
    setError(false);
    setJustPaid([]);
    paidKeys.current = null;
    if (!db || !userId) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = async () => {
      let delay = refreshDelay([]);
      try {
        const list = await loadItems(db);
        if (cancelled) return;
        setItems(list);
        setError(false);
        delay = refreshDelay(list);
        // Announce payouts that arrived while the page was open, not the ones already there.
        const paid = list.filter((i) => i.payout);
        const before = paidKeys.current;
        if (before) setJustPaid(paid.filter((i) => !before.has(i.key)));
        paidKeys.current = new Set(paid.map((i) => i.key));
      } catch (e) {
        console.error("loadItems", e);
        if (cancelled) return;
        setError(true);
      }
      timer = setTimeout(load, delay);
    };
    load();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [db, userId]);

  return { items, error, justPaid };
}

/**
 * The pool's live TRY→USDC rate (docs/INTERFACES.md §11), so estimates use the rate a claim
 * would pay at. Re-read every 5 minutes; the fallback rate is used until it loads.
 */
function useRate() {
  const [quote, setQuote] = useState({ rate: KURUS_PER_USDC, live: false });
  useEffect(() => {
    let cancelled = false;
    const load = () =>
      loadRate().then((r) => {
        if (cancelled) return;
        setQuote(previous => r && r > 0
          ? { rate: r, live: true }
          : { rate: previous.rate, live: false });
      });
    load();
    const timer = setInterval(load, 5 * 60_000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);
  return quote;
}
