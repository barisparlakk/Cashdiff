import type { Metadata } from "next";
import Link from "next/link";
import { loadSavings } from "@/lib/coingecko";
import AppNav, { SkipLink } from "../../AppNav";
import { getLang } from "../../i18n";
import LangSwitch from "../../pool/LangSwitch";
import Wordmark from "../../Wordmark";
import { saveCopy } from "./copy";
import SavePicker from "./SavePicker";
import WalletButton from "../WalletButton";

// Coingecko reads are cached for 5 minutes (lib/coingecko.ts); the page itself re-renders with them.
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const t = saveCopy[await getLang()];
  return { title: `${t.title} · CashDiff`, description: t.lead };
}

export default async function SavePage() {
  const lang = await getLang();
  const t = saveCopy[lang];
  const snapshot = await loadSavings().catch((e) => {
    console.error("save page:", e);
    return null;
  });
  const anyPrice = snapshot?.options.some((o) => o.priceTry !== null);

  return (
    <div className="app" lang={lang}>
      <SkipLink lang={lang} />
      <header className="app-header">
        <Link href="/" className="wordmark-link" aria-label="CashDiff">
          <Wordmark />
        </Link>
        <span className="badge">Mainnet</span>
        <AppNav lang={lang} current="save" />
        <div className="spacer" />
        <LangSwitch lang={lang} label={lang === "tr" ? "Dil" : "Language"} />
        <WalletButton lang={lang} />
      </header>

      <main className="dash save" id="main">
        <section className="save-head">
          <h1>{t.title}</h1>
          <p className="lead">{t.lead}</p>
        </section>
        {snapshot && anyPrice ? (
          <SavePicker snapshot={snapshot} lang={lang} />
        ) : (
          <p className="error" role="alert">
            {t.error}
          </p>
        )}
        <footer className="save-foot">
          <p>{t.mainnetNote}</p>
          <p className="attribution">
            {t.attribution}{" "}
            <a href="https://www.coingecko.com/en/api" target="_blank" rel="noopener">
              Coingecko API
            </a>
          </p>
        </footer>
      </main>
    </div>
  );
}
