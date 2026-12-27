import Link from "@/app/SiteLink";
import { explorerUrl, PROGRAM_ID } from "@/lib/solana";
import { getLang, type LangParams } from "../../i18n";
import { copy } from "../../i18n-copy";
import { CoverHeader } from "../../photo/PhotoHeader";
import { pageMetadata } from "../../seo";
import SitePage from "../../SitePage";
import "../../pages/about.css";

const ALT = {
  tr: "Güneş alan bir rafta lacivert kulaklığın yakın görünümü",
  en: "Close view of navy headphones on a sunlit shelf",
};

const AWARD = {
  tr: "Dev3pack “Best App Overall on Solana” ödülü, Kasım 2026.",
  en: "Best App Overall on Solana at Dev3pack, November 2026.",
};

// First sentence and the rest. A break needs end punctuation followed by a capital, so decimals
// and "Kasım 2026." stay whole.
function split(text: string) {
  const [first, ...rest] = text.split(/(?<=[.!?])\s+(?=\p{Lu})/u);
  return [first, rest.join(" ")];
}

export async function generateMetadata(props: LangParams) {
  return pageMetadata("about", await getLang(props));
}

export default async function About(props: LangParams) {
  const lang = await getLang(props);
  const t = copy[lang];
  // Display the documented devnet deployment even in builds without live pool settings.
  const programId = PROGRAM_ID?.toBase58() ?? "F4hYmbfuoiiu7JHu5Tn7E3EZyeqUbnFianqK92rRosJb";
  const [model, modelMore] = split(t.judges.model.body);
  const [solana, solanaMore] = split(t.judges.solana.body);

  return (
    <SitePage lang={lang} current="about">
      <CoverHeader photo="about" alt={ALT[lang]} className="ab-hero">
        <h1>{t.judges.title}</h1>
        <p>{AWARD[lang]}</p>
      </CoverHeader>

      <section className="sec" id="about" aria-labelledby="model-title">
        <div className="wrap g">
          <h2 id="model-title">{t.judges.model.title}</h2>
          <div className="ab-copy">
            <p className="big">{model}</p>
            <p className="body">{modelMore}</p>
            <Link className="link" href="/faq#feedback">{t.judges.model.pilot}</Link>
          </div>
        </div>
      </section>

      <section className="sec night dark" aria-labelledby="solana-title">
        <div className="wrap g">
          <h2 id="solana-title">{t.judges.solana.title}</h2>
          <div className="ab-copy">
            <p className="big">{solana}</p>
            <p className="body">{solanaMore}</p>
            <div className="ab-prog">
              <span>{t.judges.solana.program}</span>
              <code translate="no">{programId}</code>
              <a className="link" href={explorerUrl("address", programId)} target="_blank" rel="noreferrer">
                {t.judges.solana.explorer}
              </a>
            </div>
          </div>
        </div>
      </section>
    </SitePage>
  );
}
