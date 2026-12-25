import FeedbackForm from "../../FeedbackForm";
import { getLang, type LangParams } from "../../i18n";
import { copy } from "../../i18n-copy";
import { pageMetadata } from "../../seo";
import SitePage from "../../SitePage";

export async function generateMetadata(props: LangParams) {
  return pageMetadata("faq", await getLang(props));
}

export default async function Faq(props: LangParams) {
  const lang = await getLang(props);
  const t = copy[lang];

  return (
    <SitePage lang={lang} current="faq">
      <section className="home-section" id="faq" aria-labelledby="faq-title">
        <h1 id="faq-title">{t.faq.title}</h1>
        <div className="home-faq">
          <div className="faq-list">
            {t.faq.items.map((item, i) => (
              // Native disclosure: works without JavaScript, by keyboard and with screen readers.
              <details key={item.q} className="faq-item" open={i === 0}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
                {"link" in item && item.link && (
                  <p><a href={item.link.href} target="_blank" rel="noreferrer">{item.link.label}</a></p>
                )}
              </details>
            ))}
          </div>
          <aside className="feedback-card" id="feedback" aria-labelledby="feedback-title">
            <h2 id="feedback-title">{t.feedback.title}</h2>
            <p>{t.feedback.body}</p>
            <FeedbackForm t={t.feedback} lang={lang} />
          </aside>
        </div>
      </section>
    </SitePage>
  );
}
