import Link from "@/app/SiteLink";
import { demoStoreUrl } from "../app/copy";
import { APK_URL, EXTENSION_URL, MOBILE_README_URL } from "../../home-config";
import { getLang, type LangParams } from "../../i18n";
import { copy } from "../../i18n-copy";
import { PhotoHeader } from "../../photo/PhotoHeader";
import { AppScreen } from "../../photo/screens";
import { pageMetadata } from "../../seo";
import SiteIcon from "../../SiteIcon";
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
    { id: "seeker", guide: t.tryIt.mobile, href: APK_URL },
    { id: "dashboard", guide: t.tryIt.app, href: "/app" },
    { id: "extension", guide: t.tryIt.extension, href: EXTENSION_URL },
  ] as const;

  return (
    <SitePage lang={lang} current="start" nav="photo">
      <PhotoHeader photo="start" size="sub" alt={ALT[lang]} screen={<AppScreen screen="track" lang={lang} />}>
        <h1>{t.tryIt.title}</h1>
        <p>{t.tryIt.lead}</p>
      </PhotoHeader>

      <nav className="st-nav" aria-label={t.tryIt.title}>
        <div className="wrap">
          <ul className="st-jump">
            {paths.map(({ id, guide }) => (
              <li key={id}>
                <a href={`#${id}`}>
                  <span className="st-jump-top">
                    <SiteIcon name={id} className="st-ico" />
                    <SiteIcon name="down" size={16} className="st-arr" />
                  </span>
                  <span className="st-jump-name">{guide.name}</span>
                  <span className={id === "extension" ? "st-jump-stat off" : "st-jump-stat"}>
                    {guide.status}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      {paths.map(({ id, guide, href }, i) => (
        <section
          className={["sec st-guide", i === 0 && "st-first", i % 2 === 1 && "wall"].filter(Boolean).join(" ")}
          id={id}
          key={id}
          aria-labelledby={`${id}-title`}
        >
          <div className="wrap g">
            <div className="sticky st-intro">
              <div className="st-head">
                <span className="st-kicker" aria-hidden="true">
                  <SiteIcon name={id} className="st-ico" />
                  <span>{String(i + 1).padStart(2, "0")}</span>
                </span>
                <h2 id={`${id}-title`}>{guide.name}</h2>
                <p className={id === "extension" ? "stat off" : "stat"}>{guide.status}</p>
              </div>
              <p className="body st-body">{guide.body}</p>
              <dl className="st-needs">
                <dt className="small">{t.tryIt.needsLabel}</dt>
                <dd>
                  {id === "demo" ? (
                    <>
                      <a href="#seeker">{t.tryIt.mobile.name}</a>
                      {lang === "tr" ? " veya " : " or "}
                      <a href="#extension">{t.tryIt.extension.name}</a>
                    </>
                  ) : guide.needs}
                </dd>
              </dl>
              <div className="acts st-acts">
                {href === "/app" ? (
                  <Link className="btn" href={href}>
                    <span>{guide.link}</span>
                    <SiteIcon name="right" size={17} className="st-btn-arr" />
                  </Link>
                ) : (
                  <a className="btn" href={href} target="_blank" rel="noreferrer">
                    <span>{guide.link}</span>
                    <SiteIcon name="external" size={17} className="st-btn-arr ext" />
                  </a>
                )}
                {id === "extension" && (
                  <a className="btn q" href={demoStoreUrl(lang)} target="_blank" rel="noreferrer">
                    <span>{t.tryIt.demo.link}</span>
                    <SiteIcon name="external" size={17} className="st-btn-arr ext" />
                  </a>
                )}
                {"sourceLink" in guide && (
                  <a className="btn q" href={MOBILE_README_URL} target="_blank" rel="noreferrer">
                    <span>{guide.sourceLink}</span>
                    <SiteIcon name="external" size={17} className="st-btn-arr ext" />
                  </a>
                )}
              </div>
            </div>
            <div className="st-side">
              <ol className="steps st-steps">
                {guide.steps.map((step) => (
                  <li key={step}>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
              <div className="st-result">
                <p className="st-res">
                  <SiteIcon name="check" size={16} />
                  <span>{t.tryIt.result}</span>
                </p>
                <p className="body">{guide.result}</p>
                {id === "demo" && (
                  <Link className="link" href="/pool">{t.how.why.poolLink}</Link>
                )}
              </div>
            </div>
          </div>
        </section>
      ))}
    </SitePage>
  );
}
