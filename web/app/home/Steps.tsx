"use client";

import { useEffect, useState } from "react";
import type { Lang } from "../i18n-copy";
import { AppScreen, PhoneFrame, type ScreenName } from "../photo/screens";

// One app screen per step: share the purchase, watch the price, get the refund.
const SCREENS: ScreenName[] = ["track", "watch", "hero"];

/** Desktop: choosing a step opens its text and changes the phone. Phones: all three stacked. */
export default function Steps({
  lang,
  title,
  steps,
}: {
  lang: Lang;
  title: string;
  steps: { title: string; body: string }[];
}) {
  const [on, setOn] = useState(0);
  const [stacked, setStacked] = useState(false);

  useEffect(() => {
    const small = window.matchMedia("(max-width: 820px)");
    const update = () => setStacked(small.matches);
    update();
    small.addEventListener("change", update);
    return () => small.removeEventListener("change", update);
  }, []);

  return (
    <div className="wrap g hm-how-grid">
      <div className="hm-how-text">
        <h2>{title}</h2>
        <ol>
          {steps.map((step, i) => (
            <li key={step.title} className={i === on ? "hm-on" : undefined}>
              <h3>
                <button
                  type="button"
                  aria-expanded={stacked || i === on}
                  aria-controls={`hm-step-${i}`}
                  // On phones every step is open, so there is nothing to press.
                  tabIndex={stacked ? -1 : undefined}
                  onClick={() => !stacked && setOn(i)}
                >
                  {step.title}
                </button>
              </h3>
              <div className="hm-body" id={`hm-step-${i}`}>
                <div>
                  <p>{step.body}</p>
                  <div className="hm-shot">
                    <PhoneFrame>
                      <AppScreen screen={SCREENS[i]} lang={lang} />
                    </PhoneFrame>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div className="hm-pan">
        <PhoneFrame>
          {SCREENS.map((screen, i) => (
            <AppScreen key={screen} screen={screen} lang={lang} className={i === on ? undefined : "off"} />
          ))}
        </PhoneFrame>
      </div>
    </div>
  );
}
