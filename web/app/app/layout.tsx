import type { Metadata } from "next";
import WalletProviders from "./WalletProviders";

export const metadata: Metadata = {
  title: "Dashboard — CashDiff",
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <WalletProviders>{children}</WalletProviders>;
}
