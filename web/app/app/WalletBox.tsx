"use client";

import { useEffect, useState } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { getAssociatedTokenAddressSync } from "@solana/spl-token";
import { rememberSignOut } from "@/lib/extension";
import { explorerUrl, USDC_MINT } from "@/lib/solana";
import type { Lang } from "../i18n-copy";
import type { DashCopy } from "./copy";
import WalletButton from "./WalletButton";

const REFRESH_MS = 10_000;

const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;

/** Where payouts go: the connected wallet, its test USDC balance, and the saved payout wallet. */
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
  const { publicKey } = useWallet();
  const wallet = publicKey?.toBase58() ?? null;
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
          <p>{t.connectBody}</p>
          {saved && <p className="side-note">{t.payoutSaved(short(saved))}</p>}
          <div className="side-action">
            <WalletButton lang={lang} />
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
