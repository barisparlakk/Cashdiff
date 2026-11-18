"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { getAssociatedTokenAddressSync } from "@solana/spl-token";
import { explorerUrl, USDC_MINT } from "@/lib/solana";
import { LANG_COOKIE, type Lang } from "../i18n-copy";
import Wordmark from "../Wordmark";
import { dashCopy, type DashCopy } from "./copy";
import ProtectedItems from "./ProtectedItems";

// The button reads the last-used wallet from localStorage, so rendering it on the
// server causes a hydration mismatch for returning users. Load it in the browser only.
const WalletMultiButton = dynamic(
  () => import("@solana/wallet-adapter-react-ui").then((m) => m.WalletMultiButton),
  { ssr: false, loading: () => <span className="wallet-placeholder" /> },
);

const REFRESH_MS = 10_000;
const LANGS: Lang[] = ["tr", "en"];

type Balances = { sol: number; usdc: number | null };

export default function Dashboard({ initialLang }: { initialLang: Lang }) {
  const { publicKey } = useWallet();
  const [lang, setLang] = useState<Lang>(initialLang);
  const t = dashCopy[lang];

  function choose(next: Lang) {
    setLang(next);
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  }

  return (
    <div className="app" lang={lang}>
      <header className="app-header">
        <Link href="/" className="wordmark-link" aria-label="CashDiff">
          <Wordmark />
        </Link>
        <span className="badge">Devnet</span>
        <div className="spacer" />
        <nav className="lang-switch inline" aria-label={t.switchLabel}>
          {LANGS.map((l) => (
            <button key={l} type="button" lang={l} aria-pressed={l === lang} onClick={() => choose(l)}>
              {l.toUpperCase()}
            </button>
          ))}
        </nav>
        {/* When disconnected, the connect panel below has the button. */}
        {publicKey && <WalletMultiButton />}
      </header>

      <section className="app-body">
        {publicKey ? (
          <WalletPanel address={publicKey.toBase58()} t={t} />
        ) : (
          <div className="panel connect">
            <div>
              <h2>{t.connectTitle}</h2>
              <p>{t.connectBody}</p>
            </div>
            <WalletMultiButton />
          </div>
        )}
        <ProtectedItems wallet={publicKey?.toBase58() ?? null} lang={lang} t={t} />
      </section>
    </div>
  );
}

function WalletPanel({ address, t }: { address: string; t: DashCopy }) {
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const [balances, setBalances] = useState<Balances | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setBalances(null);
    setError(null);
    if (!publicKey) return;

    let cancelled = false;
    const load = async () => {
      try {
        const lamports = await connection.getBalance(publicKey);
        let usdc: number | null = null;
        if (USDC_MINT) {
          const ata = getAssociatedTokenAddressSync(USDC_MINT, publicKey);
          // No token account yet means a balance of 0; any other failure is a real error.
          const account = await connection.getAccountInfo(ata);
          usdc = account
            ? Number((await connection.getTokenAccountBalance(ata)).value.uiAmount ?? 0)
            : 0;
        }
        if (!cancelled) {
          setBalances({ sol: lamports / LAMPORTS_PER_SOL, usdc });
          setError(null);
        }
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      }
    };

    load();
    // Poll so a payout shows up without reloading the page.
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [connection, publicKey]);

  return (
    <div className="panel">
      <h2>{t.wallet}</h2>
      <a className="mono" href={explorerUrl("address", address)} target="_blank" rel="noreferrer">
        {address}
      </a>
      {error && (
        <p className="error" role="alert">
          {t.balancesError} {error}
        </p>
      )}
      <div className="stats" aria-live="polite">
        <div>
          <span>SOL</span>
          <b>{balances ? balances.sol.toFixed(3) : "…"}</b>
        </div>
        <div>
          <span>{t.testUsdc}</span>
          <b>
            {!balances
              ? "…"
              : balances.usdc === null
                ? t.notConfigured
                : balances.usdc.toFixed(2)}
          </b>
        </div>
      </div>
    </div>
  );
}
