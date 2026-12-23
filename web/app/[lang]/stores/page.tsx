import { demoStoreUrl } from "../app/copy";
import { getLang, type LangParams } from "../../i18n";
import { copy } from "../../i18n-copy";
import { CONTACT_EMAIL } from "../../legal/contact";
import { pageMetadata } from "../../seo";
import SitePage from "../../SitePage";

export async function generateMetadata(props: LangParams) {
  return pageMetadata("stores", await getLang(props));
}

export default async function Stores(props: LangParams) {
  const lang = await getLang(props);
  const t = copy[lang].stores;
  const mailto = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(t.emailSubject)}`;

  return (
    <SitePage lang={lang} current="stores">
      <section className="home-section stores-hero" aria-labelledby="stores-title">
        <h1 id="stores-title">{t.title}</h1>
        <p className="home-section-lead">{t.lead}</p>
        <p className="stores-status">
          <span className="stores-status-dot" aria-hidden="true" />
          <span>{t.status}</span>
        </p>
        <div className="home-actions stores-actions">
          <a className="btn" href={mailto}>
            {t.writeButton}
          </a>
          <a className="btn btn-quiet" href={demoStoreUrl(lang)} target="_blank" rel="noreferrer">
            {t.demoButton}
          </a>
        </div>
      </section>

      <section className="home-section" aria-labelledby="pilot-title">
        <h2 id="pilot-title">{t.pilotTitle}</h2>
        <ol className="home-steps">
          {t.pilotSteps.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="home-section" aria-labelledby="rules-title">
        <h2 id="rules-title">{t.rulesTitle}</h2>
        <ul className="stores-rules">
          {t.rules.map(([label, detail]) => (
            <li key={label}>
              <strong>{label}:</strong> {detail}
            </li>
          ))}
        </ul>
      </section>

      <section className="home-section" aria-labelledby="stores-today-title">
        <div className="home-today stores-today">
          <h2 id="stores-today-title">{t.todayTitle}</h2>
          <div className="home-today-grid">
            <div>
              <h3>{t.existsTitle}</h3>
              <ul className="today-list today-list-live">
                {t.exists.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3>{t.notYetTitle}</h3>
              <ul className="today-list today-list-next">
                {t.notYet.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="home-section" aria-labelledby="stores-faq-title">
        <h2 id="stores-faq-title">{t.faqTitle}</h2>
        <div className="faq-list stores-faq">
          {t.faq.map((item) => (
            <details key={item.q} className="faq-item" open>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </SitePage>
  );
}
