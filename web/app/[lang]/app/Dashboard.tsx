"use client";

import { useEffect, useRef, useState } from "react";
import Link from "@/app/SiteLink";
import dynamic from "next/dynamic";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { useWallet } from "@solana/wallet-adapter-react";
import { itemName, loadItems, payoutPrice, type Item } from "@/lib/items";
import { DEFAULT_CAP_USDC, estimatePayout, formatUsdc, KURUS_PER_USDC } from "@/lib/money";
import { loadRate } from "@/lib/pool";
import { refreshDelay } from "@/lib/progress";
import { supabase } from "@/lib/supabase";
import { EXAMPLE, EXAMPLE_USD_TRY, exampleRateLabel, exampleReceipt } from "../../home-config";
import { copy, switchLang, type Lang } from "../../i18n-copy";
import { pageTitle } from "../../seo";
import AppNav, { AppLinks, SkipLink } from "../../AppNav";
import LangSwitch from "../../LangSwitch";
import MobileNav from "../../MobileNav";
import { StillPhoto } from "../../photo/PhotoHeader";
import { AppScreen } from "../../photo/screens";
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
import "./dashboard.css";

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
    // If the check fails, treat the visitor as signed out: the form must never stay locked.
    db.auth.getSession().then(({ data }) => setSession(data.session), () => setSession(null));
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

  const signOutButton = db && session && (
    <button
      type="button"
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
      {t.signOut}
    </button>
  );
  const menu = copy[lang].nav.menu;
  const title = <h1>{showExample ? t.heroSignedOut : t.heroSignedIn}</h1>;

  return (
    <div className="da" lang={lang}>
      <SkipLink lang={lang} />
      <header className="nav solid da-head">
        <div className="wrap">
          <Link href="/" className="mark-link" aria-label="CashDiff">
            <Wordmark />
          </Link>
          <span className="da-net">Devnet</span>
          <AppNav lang={lang} current="app">
            {signOutButton}
          </AppNav>
          <LangSwitch lang={lang} label={t.switchLabel} onSwitch={choose} />
          {/* Once connected, the header button shows the wallet and lets you disconnect. */}
          {publicKey && (
            <div className="da-conn">
              <WalletButton lang={lang} />
            </div>
          )}
          <MobileNav menu={menu}>
            <nav aria-label={menu}>
              <AppLinks lang={lang} current="app">
                {signOutButton}
              </AppLinks>
            </nav>
          </MobileNav>
        </div>
      </header>

      <main className="da-main" id="main">
        {!db || !session ? (
          <div className="wrap da-out">
            <div className="da-side">
              {db ? (
                // Shown from the first paint and locked until the session is known: swapping it in
                // later pushed the photo down by the height of the form.
                <SignIn db={db} t={t} waiting={session === undefined} />
              ) : (
                <>
                  <h1>{t.signInTitle}</h1>
                  <p className="msg bad da-state">{t.noSupabase}</p>
                </>
              )}
            </div>
            <StillPhoto photo="signin" alt="" className="da-still" screen={<AppScreen screen="list" lang={lang} />} />
          </div>
        ) : (
          <>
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
            >
              {title}
            </Ledger>

            {voiceEnabled ? (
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
            )}
            <div className="sec wall da-after">
              <div className="wrap da-two">
                {items && <Payouts items={items} lang={lang} t={t} />}
                <WalletBox db={db} session={session} lang={lang} t={t} />
              </div>
            </div>
          </>
        )}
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
