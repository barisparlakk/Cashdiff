import Link from "next/link";
import { demoStoreUrl } from "../app/copy";
import { EXTENSION_URL, MOBILE_README_URL, RELEASES_URL } from "../../home-config";
import { getLang, type LangParams } from "../../i18n";
import { copy } from "../../i18n-copy";
import { pageMetadata } from "../../seo";
import SitePage from "../../SitePage";

export async function generateMetadata(props: LangParams) {
  return pageMetadata("start", await getLang(props));
}

export default async function GetStarted(props: LangParams) {
  const lang = await getLang(props);
  const t = copy[lang];
  const paths = [
    { id: "demo", guide: t.tryIt.demo, href: demoStoreUrl(lang) },
    { id: "dashboard", guide: t.tryIt.app, href: "/app" },
    { id: "extension", guide: t.tryIt.extension, href: EXTENSION_URL },
    { id: "seeker", guide: t.tryIt.mobile, href: MOBILE_README_URL },
  ];

  return (
    <SitePage lang={lang} current="start">
      <section className="home-section" aria-labelledby="start-title">
        <h1 id="start-title">{t.tryIt.title}</h1>
        <p className="home-section-lead">{t.tryIt.lead}</p>
        <nav aria-labelledby="choose-path">
          <h2 id="choose-path">{t.tryIt.choose}</h2>
          <ul className="guide-steps">
            {paths.map(({ id, guide }) => (
              <li key={id}>
                <a href={`#${id}`}>{guide.name}</a> · {guide.needs}
              </li>
            ))}
          </ul>
        </nav>
        <ul className="home-lines home-teasers">
          {paths.map(({ id, guide, href }) => (
            <li id={id} key={id}>
              <span className="badge">{guide.status}</span>
              <h2>{guide.name}</h2>
              <p>{guide.body}</p>
              <ol className="guide-steps">
                {guide.steps.map((step) => <li key={step}>{step}</li>)}
              </ol>
              <p><strong>{t.tryIt.result}</strong> {guide.result}</p>
              {"note" in guide && <p className="home-note">{guide.note}</p>}
              <div className="home-lines-actions">
                {href === "/app" ? (
                  <Link href={href}>{guide.link}</Link>
                ) : (
                  <a href={href} target="_blank" rel="noreferrer">{guide.link}</a>
                )}
                {id === "seeker" && (
                  <a href={RELEASES_URL} target="_blank" rel="noreferrer">{t.seeker.releasesLink}</a>
                )}
                {id === "extension" && (
                  <a href={demoStoreUrl(lang)} target="_blank" rel="noreferrer">{t.tryIt.demo.link}</a>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </SitePage>
  );
}
