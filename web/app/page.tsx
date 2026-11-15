import Link from "next/link";
import MoneyBackground from "./MoneyBackground";
import WaitlistForm from "./WaitlistForm";
import Wordmark from "./Wordmark";

export default function Home() {
  return (
    <>
      <MoneyBackground />
      <main>
        <h1>
          <Wordmark />
        </h1>
        <p className="slogan" lang="tr">
          Fiyat düşerse, farkı cebine.
        </p>
        <p>Price dropped after you bought it? Get the diff, automatically.</p>
        <WaitlistForm />
        <Link href="/app" className="app-link">
          Open the devnet app →
        </Link>
      </main>
    </>
  );
}
