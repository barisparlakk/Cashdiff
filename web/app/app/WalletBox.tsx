"use client";

import { useEffect, useMemo, useState } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import { getAssociatedTokenAddressSync } from "@solana/spl-token";
import { rememberSignOut } from "@/lib/extension";
import { explorerUrl, USDC_MINT } from "@/lib/solana";
import type { Lang } from "../i18n-copy";
import type { DashCopy } from "./copy";
import { usePollarWallet, type PollarWallet } from "./PollarWallet";
import WalletButton from "./WalletButton";

const REFRESH_MS = 10_000;

const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;

/**
 * Where payouts go: the connected wallet, its test USDC balance, and the saved payout wallet.
 * The wallet is Phantom/Solflare when one is connected, else the user's Pollar wallet (§13).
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
  const pollarOwner = usePollarOwner(pollar, session.user.id);
  const pollarWallet = pollarOwner === "mine" ? (pollar?.address ?? null) : null;
  const adapterWallet = adapterKey?.toBase58() ?? null;
  const wallet = adapterWallet ?? pollarWallet;
  const fromPollar = !adapterWallet && wallet !== null;
  const publicKey = useMemo(() => (wallet ? new PublicKey(wallet) : null), [wallet]);
  const [usdc, setUsdc] = useState<number | null>(null);
  const [sol, setSol] = useState<number | null>(null);
  const [saved, setSaved] = useState<string | null | undefined>(undefined);
  const [justSaved, setJustSaved] = useState(false);
  const [error, setError] = useState<string | null>(null); // balances; cleared by each good poll
  const [saveError, setSaveError] = useState<string | null>(null);

  // The payout wallet saved on the user row (the extension writes the same column).
  useEffect(() => {
    db.from("users")
      .select("wallet_address")
      .eq("id", session.user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) {
          // Leave `saved` unknown: no false "not saved" notice, and no Save that could overwrite.
          console.warn("users row", error);
          return;
        }
        setSaved(data?.wallet_address ?? null);
      });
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

  const saveWallet = async () => {
    if (!wallet) return;
    const { error } = await db
      .from("users")
      .update({ wallet_address: wallet })
      .eq("id", session.user.id);
    if (error) {
      console.error("save wallet", error);
      setSaveError(t.saveWalletFailed);
    } else {
      setSaveError(null);
      setSaved(wallet);
      setJustSaved(true);
    }
  };

  const fmt = (n: number, digits: number) =>
    n.toLocaleString(lang === "tr" ? "tr-TR" : "en-GB", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });

  return (
    <div className="side-box">
      <h2>{t.walletTitle}</h2>
      {!wallet ? (
        <>
          <p>{pollar ? t.connectChoose : t.connectBody}</p>
          {saved && <p className="side-note">{t.payoutSaved(short(saved))}</p>}
          <div className="wallet-choices">
            <section className="wallet-choice" aria-labelledby="choice-have">
              <h3 id="choice-have">{t.choiceHaveTitle}</h3>
              {pollar && <p>{t.choiceHaveBody}</p>}
              <div className="side-action">
                <WalletButton lang={lang} />
              </div>
            </section>
            {pollar && (
              <section className="wallet-choice" aria-labelledby="choice-new">
                <h3 id="choice-new">{t.choiceNewTitle}</h3>
                {!pollar.signedIn ? (
                  <>
                    <p>{t.choiceNewBody}</p>
                    <button
                      type="button"
                      className="btn wallet-choice-btn"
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
                      <p className="side-pollar-actions">
                        {pollar.failed && (
                          <button type="button" className="btn btn-small btn-ghost" onClick={pollar.retry}>
                            {t.pollarRetry}
                          </button>
                        )}
                        <button type="button" className="link-button" onClick={pollar.logout}>
                          {t.pollarSignOut}
                        </button>
                      </p>
                    </>
                  )
                )}
              </section>
            )}
          </div>
        </>
      ) : (
        <>
          <a
            className="wallet-addr"
            href={explorerUrl("address", wallet)}
            target="_blank"
            rel="noreferrer"
            translate="no"
          >
            {short(wallet)}
          </a>
          <p className={fromPollar ? "wallet-kind wallet-kind-pollar" : "wallet-kind"}>
            {fromPollar ? t.kindPollar : t.kindAdapter(adapterName ?? "Solana")}
          </p>
          <p className="balance" aria-live="polite">
            <b>{usdc === null ? "…" : fmt(usdc / 1e6, 2)}</b> {t.testUsdc}
            <span className="balance-sol">{sol === null ? "" : `${fmt(sol, 3)} SOL`}</span>
          </p>
          {saved !== undefined && saved !== wallet && (
            <div className="side-notice">
              <p>{saved ? t.payoutDifferent : t.payoutMissing}</p>
              <button type="button" className="btn btn-small" onClick={saveWallet}>
                {saved ? t.payoutSwitch : t.payoutSave}
              </button>
            </div>
          )}
          <p className="side-note" aria-live="polite">
            {justSaved && saved === wallet ? t.payoutSavedNow : ""}
          </p>
          {fromPollar && pollar && (
            <div className="side-pollar">
              <p>{t.pollarSource}</p>
              <p className="side-pollar-actions">
                <button type="button" className="btn btn-small btn-ghost" onClick={pollar.openSend}>
                  {t.pollarSend}
                </button>
                <button type="button" className="link-button" onClick={pollar.logout}>
                  {t.pollarSignOut}
                </button>
              </p>
              <p className="side-note">{t.pollarCashout}</p>
            </div>
          )}
        </>
      )}
      {(saveError ?? error) && (
        <p className="error" role="alert">
          {saveError ?? error}
        </p>
      )}
      <p className="side-account">
        <span>{session.user.email}</span>
        <button type="button" className="link-button" onClick={() => {
            rememberSignOut(); // the extension's account doesn't sign the dashboard back in (§7)
            pollar?.logout(); // the next account on this browser mustn't get this Pollar wallet
            // "local": end only this browser's session. The default ("global") ends every
            // session of the user, so the extension would be signed out too.
            db.auth.signOut({ scope: "local" });
          }}
        >
          {t.signOut}
        </button>
      </p>
    </div>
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

/** "mine" when this account opened the Pollar session; a session opened by anyone else is ended. */
function usePollarOwner(pollar: PollarWallet | null, userId: string): "mine" | "none" {
  const mine = !!pollar?.signedIn && readPollarOwner() === userId;
  const stranger = !!pollar?.signedIn && !mine;
  useEffect(() => {
    if (stranger) pollar?.logout();
  }, [stranger, pollar]);
  return mine ? "mine" : "none";
}
