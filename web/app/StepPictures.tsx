import { useId } from "react";
import type { exampleReceipt } from "./home-config";
import type { Copy, Lang } from "./i18n-copy";

type Props = {
  step: 0 | 1 | 2;
  lang: Lang;
  example: ReturnType<typeof exampleReceipt>;
  t: Copy["homeHow"]["picture"];
  label: string;
};

/**
 * Top of a phone running the CashDiff app (always navy, matching mobile/constants/theme.ts).
 * Amounts come from exampleReceipt() so every picture agrees with the hero receipt.
 */
export default function StepPictures({ step, lang, example, t, label }: Props) {
  const hatch = `step-hatch-${useId().replace(/:/g, "")}`;
  const payoutAmount = (example.payout / 1e6).toLocaleString(lang === "tr" ? "tr-TR" : "en-GB", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <div className="story-picture" role="img" aria-label={label}>
      <div className="phone-frame" aria-hidden="true">
        <div className="phone-notch" />
        {step === 0 && (
          <div className="phone-card">
            <div className="phone-card-head">
              <div className="phone-card-titles">
                <span className="phone-product">{t.product}</span>
                <span className="phone-store">{t.store}</span>
              </div>
              <span className="phone-pill phone-pill-green">{t.protected}</span>
            </div>
            <div className="phone-paid">{t.paid(example.paid)}</div>
            <div className="phone-bar">
              <span />
            </div>
            <div className="phone-meta">{t.daysLeft}</div>
          </div>
        )}

        {step === 1 && (
          <div className="phone-card phone-card-chart">
            <svg viewBox="0 0 220 126" className="phone-chart">
              <defs>
                <pattern
                  id={hatch}
                  width="6"
                  height="6"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(45)"
                >
                  <line x1="0" y1="0" x2="0" y2="6" className="phone-chart-hatch" />
                </pattern>
              </defs>
              <text x="4" y="15" className="phone-chart-paid-label">
                {t.paidLine(example.paid)}
              </text>
              <rect x="110" y="28" width="106" height="58" className="phone-chart-fill" />
              <rect x="110" y="28" width="106" height="58" fill={`url(#${hatch})`} />
              <line x1="4" y1="28" x2="216" y2="28" className="phone-chart-paid" />
              <path d="M4 28 H110 V86 H216" className="phone-chart-price" />
              <circle cx="212" cy="86" r="3.5" className="phone-chart-dot" />
              <text x="216" y="110" textAnchor="end" className="phone-chart-today-label">
                {t.todayLine(example.qualifying)}
              </text>
            </svg>
          </div>
        )}

        {step === 2 && (
          <div className="phone-card phone-card-refund">
            <span className="phone-pill phone-pill-yellow">{t.refundPaid}</span>
            <div className="phone-diff">{example.diff}</div>
            <div className="phone-usdc">{t.approxUsdc(payoutAmount)}</div>
          </div>
        )}
      </div>
    </div>
  );
}
