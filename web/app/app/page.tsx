"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { getAssociatedTokenAddressSync } from "@solana/spl-token";
import { explorerUrl, USDC_MINT } from "@/lib/solana";
import Wordmark from "../Wordmark";

// The button reads the last-used wallet from localStorage, so rendering it on the
// server causes a hydration mismatch for returning users. Load it in the browser only.
const WalletMultiButton = dynamic(
  () => import("@solana/wallet-adapter-react-ui").then((m) => m.WalletMultiButton),
  { ssr: false, loading: () => <span className="wallet-placeholder" /> },
);

const REFRESH_MS = 10_000;

type Balances = { sol: number; usdc: number | null };

export default function Dashboard() {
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
    <div className="app">
      <header className="app-header">
        <Link href="/" className="wordmark-link">
          <Wordmark />
        </Link>
        <span className="badge">Devnet</span>
        <div className="spacer" />
        <WalletMultiButton />
      </header>

      <section className="app-body">
        {!publicKey ? (
          <div className="panel center">
            <h2>Connect your wallet</h2>
            <p>
              Connect Phantom or Solflare (set to devnet) to see your protected purchases and
              payouts.
            </p>
          </div>
        ) : (
          <>
            <div className="panel">
              <h2>Wallet</h2>
              <a
                className="mono"
                href={explorerUrl("address", publicKey.toBase58())}
                target="_blank"
                rel="noreferrer"
              >
                {publicKey.toBase58()}
              </a>
              {error && (
                <p className="error" role="alert">
                  Couldn't load balances: {error}
                </p>
              )}
              <div className="stats" aria-live="polite">
                <div>
                  <span>SOL</span>
                  <b>{balances ? balances.sol.toFixed(3) : "…"}</b>
                </div>
                <div>
                  <span>Test USDC</span>
                  <b>
                    {!balances
                      ? "…"
                      : balances.usdc === null
                        ? "not configured"
                        : balances.usdc.toFixed(2)}
                  </b>
                </div>
              </div>
            </div>

            <div className="panel">
              <h2>Protected purchases</h2>
              <p>
                Purchases you protect with the CashDiff extension will show up here, with price
                charts and payouts.
              </p>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
