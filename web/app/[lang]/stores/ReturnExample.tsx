"use client";

import { useState } from "react";
import { formatTry } from "@/lib/money";
import { RETURN_COUNTS, RETURN_STAGES, returnExample, type ReturnCount, type ReturnStage } from "@/lib/return-example";
import { EXAMPLE } from "../../home-config";
import type { Lang } from "../../i18n-copy";
import headphones from "../../photos/thumb.webp";
import SiteIcon from "../../SiteIcon";
import type { StoreCopy } from "./copy";

export default function ReturnExample({ lang, t }: { lang: Lang; t: StoreCopy["example"] }) {
  const [returned, setReturned] = useState<ReturnCount>(1);
  const [stage, setStage] = useState<ReturnStage>("open");
  const { kept, difference, estimate, eligible } = returnExample(returned, stage);
  const money = (kurus: number) => formatTry(kurus, lang);

  return (
    <section className="mp-paper" aria-labelledby="order-title">
      <h2 id="order-title"><SiteIcon name="demo" />{t.title}</h2>
      <div className="mp-product">
        <img alt="" src={headphones.src} width="54" height="54" />
        <div>
          <strong>{t.product}</strong>
          <span>{t.unit} {money(EXAMPLE.paid)}</span>
        </div>
        <b>× 2</b>
      </div>
      <dl className="mp-unit">
        <div><dt>{t.lower}</dt><dd>{money(EXAMPLE.qualifying)}</dd></div>
        <div><dt>{t.difference}</dt><dd>{money(difference)}</dd></div>
      </dl>
      <fieldset>
        <legend>{t.returned}</legend>
        <div className="mp-choice">
          {RETURN_COUNTS.map((n) => (
            <label key={n}>
              <input type="radio" name="units" value={n} checked={returned === n} onChange={() => setReturned(n)} />
              <span>{t.counts[n]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>{t.stage}</legend>
        <div className="mp-choice">
          {RETURN_STAGES.map((key) => (
            <label key={key}>
              <input type="radio" name="stage" value={key} checked={stage === key} onChange={() => setStage(key)} />
              <span>{t.stages[key]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mp-result" role="status" aria-atomic="true">
        <dl>
          <div><dt>{t.estimate}</dt><dd>{money(estimate)}</dd></div>
          <div><dt>{t.eligible}</dt><dd className={eligible ? "pay" : undefined}>{money(eligible)}</dd></div>
        </dl>
        <p>{kept ? t.details[stage] : t.none}</p>
      </div>
    </section>
  );
}
