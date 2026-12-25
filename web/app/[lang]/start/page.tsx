import Link from "next/link";
import { demoStoreUrl } from "../app/copy";
import { APK_URL, EXTENSION_URL, MOBILE_README_URL } from "../../home-config";
import { getLang, type LangParams } from "../../i18n";
import { copy } from "../../i18n-copy";
import { PhotoHeader } from "../../photo/PhotoHeader";
import { AppScreen } from "../../photo/screens";
import { pageMetadata } from "../../seo";
import SitePage from "../../SitePage";
import "../../pages/start.css";

const ALT = {
  tr: "Güneş alan bir rafta, alışverişi koruma ekranı açık bir telefon",
  en: "A phone on a sunlit shelf showing the CashDiff screen for protecting a purchase",
};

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
    { id: "seeker", guide: t.tryIt.mobile, href: APK_URL },
  ];
  const spacing = ["st-first", "st-next", "st-next", ""];

  return (
    <SitePage lang={lang} current="start" nav="photo">
      <PhotoHeader photo="start" size="sub" alt={ALT[lang]} screen={<AppScreen screen="track" lang={lang} />}>
        <h1>{t.tryIt.title}</h1>
        <p>{t.tryIt.lead}</p>
      </PhotoHeader>

      <div className="wrap">
        <ul className="st-jump">
          {paths.map(({ id, guide }) => (
            <li key={id}>
              <a href={`#${id}`}>
                <b>{guide.name}</b>
                <span className="small">{guide.status}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>

      {paths.map(({ id, guide, href }, i) => (
        <section
          className={["sec st-guide", spacing[i], id === "seeker" && "wall"].filter(Boolean).join(" ")}
          id={id}
          key={id}
          aria-labelledby={`${id}-title`}
        >
          <div className="wrap g">
            <div className="sticky">
              <h2 id={`${id}-title`}>{guide.name}</h2>
              <p className={id === "extension" ? "stat off" : "stat"}>{guide.status}</p>
              <p className="body">{guide.body}</p>
              <dl className="st-needs">
                <dt className="small">{t.tryIt.needsLabel}</dt>
                <dd>{guide.needs}</dd>
              </dl>
              <div className="acts st-acts">
                {href === "/app" ? (
                  <Link className="btn" href={href}>{guide.link}</Link>
                ) : (
                  <a className="btn" href={href} target="_blank" rel="noreferrer">{guide.link}</a>
                )}
                {id === "extension" && (
                  <a className="btn q" href={demoStoreUrl(lang)} target="_blank" rel="noreferrer">
                    {t.tryIt.demo.link}
                  </a>
                )}
                {"sourceLink" in guide && (
                  <a className="btn q" href={MOBILE_README_URL} target="_blank" rel="noreferrer">
                    {guide.sourceLink}
                  </a>
                )}
              </div>
            </div>
            <div className="st-side">
              <ol className="steps">
                {guide.steps.map((step) => (
                  <li key={step}>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
              <p className="st-res">{t.tryIt.result}</p>
              <p className="body">{guide.result}</p>
            </div>
          </div>
        </section>
      ))}
    </SitePage>
  );
}
