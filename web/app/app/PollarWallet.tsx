"use client";

import { createContext, useContext, useEffect, useMemo, useRef } from "react";
import { PollarProvider, usePollar } from "@pollar/react";
import "@pollar/react/styles.css";

// A payout wallet for shoppers without Phantom or Solflare (docs/INTERFACES.md §13): they sign
// in with Google or email through Pollar and get a Solana wallet. It only receives USDC (the
// agent creates and claims policies), so the dashboard treats its address like any other wallet.
// Without NEXT_PUBLIC_POLLAR_API_KEY none of this is mounted and the dashboard is unchanged.

const API_KEY = process.env.NEXT_PUBLIC_POLLAR_API_KEY || null;

// Module level: the provider locks its client on the first render and keys it on this object.
const CLIENT = API_KEY ? { apiKey: API_KEY } : null;

export type PollarWallet = {
  /** The user's Solana address, once signed in and the wallet exists. */
  address: string | null;
  signedIn: boolean;
  openLogin: () => void;
  openSend: () => void;
  logout: () => void;
};

const PollarContext = createContext<PollarWallet | null>(null);

/** The Pollar wallet, or null when Pollar isn't configured. */
export const usePollarWallet = () => useContext(PollarContext);

export default function PollarProviders({ children }: { children: React.ReactNode }) {
  if (!CLIENT) return <>{children}</>;
  return (
    <PollarProvider client={CLIENT}>
      <Bridge>{children}</Bridge>
    </PollarProvider>
  );
}

function Bridge({ children }: { children: React.ReactNode }) {
  const p = usePollar();
  const address = p.isAuthenticated
    ? (p.wallets.find((w) => w.chain === "SOLANA")?.address ?? null)
    : null;

  // The app creates wallets at login (§13); if one is still missing, create it once.
  const creating = useRef(false);
  const { isAuthenticated, verified, hasWallet, createWallet } = p;
  useEffect(() => {
    if (!isAuthenticated || !verified || hasWallet || creating.current) return;
    creating.current = true;
    createWallet().catch((e) => {
      console.warn("pollar createWallet", e);
      creating.current = false;
    });
  }, [isAuthenticated, verified, hasWallet, createWallet]);

  const value = useMemo<PollarWallet>(
    () => ({
      address,
      signedIn: p.isAuthenticated,
      openLogin: p.openLoginModal,
      openSend: p.openSendModal,
      logout: p.logout,
    }),
    [address, p.isAuthenticated, p.openLoginModal, p.openSendModal, p.logout],
  );
  return <PollarContext.Provider value={value}>{children}</PollarContext.Provider>;
}
