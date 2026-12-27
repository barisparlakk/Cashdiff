import type { CSSProperties } from "react";
import FeedbackForm from "../../FeedbackForm";
import { getLang, type LangParams } from "../../i18n";
import { copy } from "../../i18n-copy";
import { CONTACT_EMAIL } from "../../legal/contact";
import wall from "../../photos/wall.webp";
import { pageMetadata } from "../../seo";
import SiteIcon from "../../SiteIcon";
import Link from "../../SiteLink";
import SitePage from "../../SitePage";
import { storeCopy } from "./copy";
import ReturnExample from "./ReturnExample";
import "../../pages/faq.css";
import "./stores.css";

export async function generateMetadata(props: LangParams) {
  return pageMetadata("stores", await getLang(props));
}

export default async function Stores(props: LangParams) {
  const lang = await getLang(props);
  const t = storeCopy[lang];
  const site = copy[lang];

  return (
    <SitePage lang={lang} current="stores">
      <div className="wrap mp-hero">
        <div className="mp-intro">
          <p className="mp-label"><SiteIcon name="store" size={22} />{site.nav.stores}</p>
          <h1>{t.title}</h1>
          <p className="lead">{t.lead}</p>
          <div className="acts mp-actions">
            <a href="#contact" className="btn">{t.contact}<SiteIcon name="down" size={18} /></a>
            <Link className="link" href="/start#demo">{t.demo}</Link>
          </div>
          <p className="small">{t.status}</p>
        </div>
        <div className="mp-desk" style={{ "--desk": `url(${wall.src})` } as CSSProperties}>
          <ReturnExample lang={lang} t={t.example} />
        </div>
      </div>
      <section className="sec mp-plan" aria-labelledby="plan-title">
        <div className="wrap g">
          <div>
            <h2 id="plan-title">{t.planTitle}</h2>
            <p className="lead">{t.planLead}</p>
          </div>
          <div>
            <ol>
              {t.steps.map(({ title, body }, i) => (
                <li key={title}>
                  <span aria-hidden="true">0{i + 1}</span>
                  <div>
                    <h3>{title}</h3>
                    <p className="body">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="small">{t.conditions}</p>
          </div>
        </div>
      </section>
      <section className="sec night dark mp-study" aria-labelledby="study-title">
        <div className="wrap">
          <div className="g">
            <h2 id="study-title">{t.researchTitle}</h2>
            <p className="lead">{t.researchLead}</p>
          </div>
          <dl className="figs">
            {site.numbers.facts.slice(1).map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
          <p className="small">{t.researchNote}</p>
          <Link className="link" href="/how-it-works#numbers">{t.study}</Link>
        </div>
      </section>
      <section id="contact" className="sec wall mp-contact" aria-labelledby="contact-title">
        <div className="wrap g">
          <div>
            <h2 id="contact-title">{t.contactTitle}</h2>
            <p className="body">{t.contactLead}</p>
            <p className="small">{t.mail}</p>
            <a className="link" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </div>
          <FeedbackForm lang={lang} t={site.feedback} pilotOnly />
        </div>
      </section>
    </SitePage>
  );
}
