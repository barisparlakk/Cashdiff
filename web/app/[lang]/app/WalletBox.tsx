"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import { getAssociatedTokenAddressSync } from "@solana/spl-token";
import { explorerUrl, USDC_MINT } from "@/lib/solana";
import type { Lang } from "../../i18n-copy";
import type { DashCopy } from "./copy";
import { usePollarWallet, type PollarWallet } from "./PollarWallet";
import WalletButton from "./WalletButton";

const REFRESH_MS = 10_000;

const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;

/**
 * Where payouts go: the connected wallet, its test USDC balance, and the saved payout wallet.
 * The wallet is Phantom/Solflare when one is connected, else the user's Pollar wallet (§13).
 * Payouts go to the saved wallet, so once one is saved it is shown even when no wallet is
 * connected in this browser, and the ways to connect one sit behind "Change wallet".
 */
export default function WalletBox({
  db,
  session,
  lang,
  t,
}: {
  db: SupabaseClient;
  session: Session;
  lang: Lang;
  t: DashCopy;
}) {
  const { connection } = useConnection();
  const { publicKey: adapterKey, wallet: adapter } = useWallet();
  const adapterName = adapter?.adapter.name ?? null; // "Phantom", "Solflare", ...
  const pollar = usePollarWallet();
  const [saved, setSaved] = useState<string | null | undefined>(undefined);
  const pollarOwner = usePollarOwner(pollar, session.user.id, saved);
  const pollarWallet = pollarOwner === "mine" ? (pollar?.address ?? null) : null;
  const adapterWallet = adapterKey?.toBase58() ?? null;
  const live = adapterWallet ?? pollarWallet; // connected in this browser right now
  const wallet = live ?? (saved || null); // the wallet shown: the live one, else the saved one
  const fromPollar = !adapterWallet && pollarWallet !== null;
  // Signed in to Pollar, wallet still being made (or failed): its progress is in the choices.
  const pollarPending = !!pollar?.signedIn && pollarOwner === "mine" && !pollar.address;
  const [changing, setChanging] = useState(false);
  const showChoices = !live && (!saved || changing || pollarPending);
  const publicKey = useMemo(() => (wallet ? new PublicKey(wallet) : null), [wallet]);
  const [usdc, setUsdc] = useState<number | null>(null);
  const [sol, setSol] = useState<number | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const [error, setError] = useState<string | null>(null); // balances; cleared by each good poll
  const [saveError, setSaveError] = useState<string | null>(null);

  // The payout wallet saved on the user row (the extension writes the same column).
  useEffect(() => {
    let cancelled = false;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const load = async () => {
      const { data, error } = await db
        .from("users")
        .select("wallet_address")
        .eq("id", session.user.id)
        .maybeSingle();
      if (cancelled) return;
      if (error) {
        // Leave `saved` unknown and try again: no false "not saved" notice, and no Save that
        // could overwrite.
        console.warn("users row", error);
        retry = setTimeout(load, REFRESH_MS);
        return;
      }
      setSaved(data?.wallet_address ?? null);
    };
    load();
    return () => {
      cancelled = true;
      clearTimeout(retry);
    };
  }, [db, session.user.id]);

  // Balances, polled so a payout shows up without a reload.
  useEffect(() => {
    setUsdc(null);
    setSol(null);
    setError(null); // a balance error belongs to the wallet it was for
    if (!publicKey) return;
    let cancelled = false;
    const load = async () => {
      try {
        const lamports = await connection.getBalance(publicKey);
        let micro = 0;
        if (USDC_MINT) {
          const ata = getAssociatedTokenAddressSync(USDC_MINT, publicKey);
          // No token account yet means a balance of 0.
          if (await connection.getAccountInfo(ata)) {
            micro = Number((await connection.getTokenAccountBalance(ata)).value.amount);
          }
        }
        if (!cancelled) {
          setSol(lamports / LAMPORTS_PER_SOL);
          setUsdc(micro);
          setError(null);
        }
      } catch {
        if (!cancelled) setError(t.balancesError);
      }
    };
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [connection, publicKey, t.balancesError]);

  const saveWallet = async (address: string) => {
    const { error } = await db
      .from("users")
      .update({ wallet_address: address })
      .eq("id", session.user.id);
    if (error) {
      console.error("save wallet", error);
      // 23505: the wallet is already on another account (unique column, INTERFACES §6).
      setSaveError(error.code === "23505" ? t.walletTaken : t.saveWalletFailed);
    } else {
      setSaveError(null);
      setSaved(address);
      setJustSaved(true);
      setChanging(false);
    }
  };

  // The first wallet connected becomes the payout wallet without another click. Replacing a
  // saved one stays a choice (the notice below), since it changes where new payouts go.
  const autoSaved = useRef<string | null>(null);
  useEffect(() => {
    if (!live || saved !== null || autoSaved.current === live) return;
    autoSaved.current = live;
    saveWallet(live);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, saved]);

  const fmt = (n: number, digits: number) =>
    n.toLocaleString(lang === "tr" ? "tr-TR" : "en-GB", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });

  return (
    <section className="da-wallet" aria-labelledby="da-wallet-title">
      <h2 id="da-wallet-title">{t.walletTitle}</h2>
      {showChoices || !wallet ? (
        <>
          <p className="body">{pollar ? t.connectChoose : t.connectBody}</p>
          {saved && <p className="small da-saved">{t.payoutSaved(short(saved))}</p>}
          <div className="da-choices">
            <section aria-labelledby="choice-have">
              <h3 id="choice-have">{t.choiceHaveTitle}</h3>
              {pollar && <p>{t.choiceHaveBody}</p>}
              <div className="da-action">
                <WalletButton lang={lang} />
              </div>
            </section>
            {pollar && (
              <section aria-labelledby="choice-new">
                <h3 id="choice-new">{t.choiceNewTitle}</h3>
                {!pollar.signedIn ? (
                  <>
                    <p>{t.choiceNewBody}</p>
                    <button
                      type="button"
                      className="btn da-wide"
                      onClick={() => {
                        claimPollar(session.user.id);
                        pollar.openLogin();
                      }}
                    >
                      {t.pollarCreate}
                    </button>
                  </>
                ) : (
                  pollarOwner === "mine" && (
                    <>
                      <p role={pollar.failed ? "alert" : undefined}>
                        {pollar.failed ? t.pollarFailed : t.pollarCreating}
                      </p>
                      <p className="da-actions">
                        {pollar.failed && (
                          <button type="button" className="btn q" onClick={pollar.retry}>
                            {t.pollarRetry}
                          </button>
                        )}
                        <button type="button" className="da-textbtn" onClick={pollar.logout}>
                          {t.pollarSignOut}
                        </button>
                      </p>
                    </>
                  )
                )}
              </section>
            )}
          </div>
          {changing && saved && (
            <button type="button" className="da-textbtn" onClick={() => setChanging(false)}>
              {t.walletKeep}
            </button>
          )}
        </>
      ) : (
        <>
          <a
            className="link da-addr"
            href={explorerUrl("address", wallet)}
            target="_blank"
            rel="noreferrer"
            translate="no"
          >
            {short(wallet)}
          </a>
          <p className="da-kind">
            <span>
              {live && fromPollar && <GoogleIcon />}
              {!live ? t.kindSaved : fromPollar ? t.kindPollar : t.kindAdapter(adapterName ?? "Solana")}
            </span>
            {/* Says who holds the wallet: Pollar, our embedded-wallet partner (INTERFACES §13). */}
            {live && fromPollar && <span className="da-badge">Pollar</span>}
          </p>
          <p className="da-balance" aria-live="polite">
            <b>{usdc === null ? "…" : fmt(usdc / 1e6, 2)}</b> {t.usdcUnit}
            <span className="da-bal-net">{t.devnetTag}</span>
            {/* SOL only matters to someone who manages their own wallet (Phantom/Solflare). */}
            {!fromPollar && <span className="da-bal-sol">{sol === null ? "" : `${fmt(sol, 3)} SOL`}</span>}
          </p>
          {live && saved !== undefined && saved !== live && (
            <div className="da-notice">
              <p>{saved ? t.payoutDifferent : t.payoutMissing}</p>
              <button type="button" className="btn" onClick={() => saveWallet(live)}>
                {saved ? t.payoutSwitch : t.payoutSave}
              </button>
            </div>
          )}
          <p className="da-live" aria-live="polite">
            {justSaved && saved === wallet ? t.payoutSavedNow : ""}
          </p>
          {fromPollar && pollar && (
            <div className="da-pollar">
              <p className="da-actions">
                <button type="button" className="btn q" onClick={pollar.openSend}>
                  {t.pollarSend}
                </button>
                {/* Ends only the Pollar session: the user stays signed in to CashDiff, the card
                    falls back to the saved wallet with "Change wallet", and payouts keep going
                    to the saved address until another wallet is saved. */}
                <button type="button" className="da-textbtn" onClick={pollar.logout}>
                  {t.pollarSignOut}
                </button>
              </p>
              <p className="small">{t.pollarCashout}</p>
            </div>
          )}
          {!live && (
            <button type="button" className="btn q da-change" onClick={() => setChanging(true)}>
              {t.walletChange}
            </button>
          )}
        </>
      )}
      {(saveError ?? error) && (
        <p className="msg bad da-state" role="alert">
          {saveError ?? error}
        </p>
      )}
      {/* The CashDiff account this card belongs to. Signing out of it is in the header. */}
      <p className="small da-account">
        <span>{session.user.email}</span>
      </p>
    </section>
  );
}

/** Google's "G", for the wallet opened with Google or email. */
function GoogleIcon() {
  return (
    <svg className="da-google" viewBox="0 0 48 48" width="14" height="14" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

// Which CashDiff account opened the Pollar session in this browser. Pollar keeps its session
// on its own, so without this a second account here would be offered the first one’s wallet.
const POLLAR_OWNER_KEY = "cashdiff:pollar-user";

function claimPollar(userId: string) {
  try {
    localStorage.setItem(POLLAR_OWNER_KEY, userId);
  } catch {
    // storage blocked: the session check below then signs Pollar out
  }
}

function readPollarOwner(): string | null {
  try {
    return localStorage.getItem(POLLAR_OWNER_KEY);
  } catch {
    return null;
  }
}

/**
 * "mine" when this account opened the Pollar session, or when the session's wallet is this
 * account's saved payout wallet (a session opened elsewhere, e.g. from the extension). A session
 * that is someone else's is ended. `saved` is undefined until the user row has loaded.
 */
function usePollarOwner(
  pollar: PollarWallet | null,
  userId: string,
  saved: string | null | undefined,
): "mine" | "none" {
  const claimed = readPollarOwner() === userId;
  const savedMatch = !!pollar?.address && pollar.address === saved;
  const mine = !!pollar?.signedIn && (claimed || savedMatch);
  // Decide "someone else's" only with the facts in: the saved wallet and the session's address.
  const stranger = !!pollar?.signedIn && !mine && saved !== undefined && !!pollar.address;
  useEffect(() => {
    if (mine && !claimed) claimPollar(userId);
    if (stranger) pollar?.logout();
  }, [mine, claimed, stranger, pollar, userId]);
  return mine ? "mine" : "none";
}
