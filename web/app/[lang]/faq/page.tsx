import FeedbackForm from "../../FeedbackForm";
import { getLang, type LangParams } from "../../i18n";
import { copy } from "../../i18n-copy";
import { pageMetadata } from "../../seo";
import SitePage from "../../SitePage";
import "../../pages/faq.css";

export async function generateMetadata(props: LangParams) {
  return pageMetadata("faq", await getLang(props));
}

export default async function Faq(props: LangParams) {
  const lang = await getLang(props);
  const t = copy[lang];

  return (
    <SitePage lang={lang} current="faq">
      <section className="wrap g head fq-top" id="faq" aria-labelledby="faq-title">
        <div className="sticky">
          <h1 id="faq-title">{t.faq.title}</h1>
          <a className="link" href="#feedback">{t.feedback.title}</a>
        </div>
        <div className="qa">
          {t.faq.items.map((item, i) => (
            // Native disclosure: works without JavaScript, by keyboard and with screen readers.
            <details key={item.q} open={i === 0}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
              {"link" in item && item.link && (
                <p>
                  <a href={item.link.href} target="_blank" rel="noreferrer">{item.link.label}</a>
                </p>
              )}
            </details>
          ))}
        </div>
      </section>

      <section className="sec wall" id="feedback" aria-labelledby="feedback-title">
        <div className="wrap g">
          <div>
            <h2 id="feedback-title">{t.feedback.title}</h2>
            <p className="body" style={{ marginTop: 24 }}>{t.feedback.body}</p>
          </div>
          <FeedbackForm t={t.feedback} lang={lang} />
        </div>
      </section>
    </SitePage>
  );
}
