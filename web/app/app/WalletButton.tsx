"use client";

import dynamic from "next/dynamic";

// The button reads the last-used wallet from localStorage, so rendering it on the
// server causes a hydration mismatch for returning users. Load it in the browser only.
const WalletButton = dynamic(
  () => import("@solana/wallet-adapter-react-ui").then((m) => m.WalletMultiButton),
  { ssr: false, loading: () => <span className="wallet-placeholder" /> },
);

export default WalletButton;
