import Link from "next/link";
import { explorerUrl, PROGRAM_ID } from "@/lib/solana";
import { getLang, type LangParams } from "../../i18n";
import { copy } from "../../i18n-copy";
import { pageMetadata } from "../../seo";
import SitePage from "../../SitePage";

export async function generateMetadata(props: LangParams) {
  return pageMetadata("about", await getLang(props));
}

export default async function About(props: LangParams) {
  const lang = await getLang(props);
  const t = copy[lang];
  // Display the documented devnet deployment even in builds without live pool settings.
  const programId = PROGRAM_ID?.toBase58() ?? "F4hYmbfuoiiu7JHu5Tn7E3EZyeqUbnFianqK92rRosJb";

  return (
    <SitePage lang={lang} current="about">
      <section className="home-section" id="about" aria-labelledby="about-title">
        <h1 id="about-title">{t.judges.title}</h1>
        <div className="home-judges">
          <div>
            <h2>{t.judges.model.title}</h2>
            <p>{t.judges.model.body}</p>
            <p className="home-note">
              <Link href="/faq#feedback">{t.judges.model.pilot}</Link>
            </p>
          </div>
          <div>
            <h2>{t.judges.solana.title}</h2>
            <p>{t.judges.solana.body}</p>
            <p className="home-program">
              <span>{t.judges.solana.program}</span>
              <code translate="no">{programId}</code>
              <a
                href={explorerUrl("address", programId)}
                target="_blank"
                rel="noreferrer"
              >
                {t.judges.solana.explorer}
              </a>
            </p>
          </div>
          <div>
            <h2>{t.judges.team.title}</h2>
            <ul className="home-team">
              {t.judges.team.members.map((m) => (
                <li key={m.name}>
                  <b>{m.name}</b>
                  <span>{m.role}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </SitePage>
  );
}
