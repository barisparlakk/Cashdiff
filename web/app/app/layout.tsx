import WalletProviders from "./WalletProviders";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <WalletProviders>{children}</WalletProviders>;
}
