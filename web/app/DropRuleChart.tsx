"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useDrawn } from "./home/Lane";

type Labels = {
  label: string;
  paid: string;
  shortDip: string;
  held: string;
  payout: string;
  start: string;
  end: string;
};

const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * The 24-hour rule in one picture: the dashed line is what you paid; a short night dip bounces
 * back and isn't paid; a drop that holds for 24 hours is paid (yellow). Drawn in real pixels so
 * the labels keep their size at every width.
 */
export default function DropRuleChart({ t }: { t: Labels }) {
  const box = useRef<HTMLDivElement>(null);
  const drawing = useDrawn();
  const [size, setSize] = useState<{ W: number; H: number; fonts?: boolean } | null>(null);

  useEffect(() => {
    const el = box.current!;
    let live = true;
    const measure = (fonts?: boolean) => {
      if (live) setSize({ W: el.clientWidth, H: el.clientHeight, fonts });
    };
    const observer = new ResizeObserver(() => measure());
    observer.observe(el);
    // Label widths change once the font has loaded.
    document.fonts.ready.then(() => measure(true));
    return () => {
      live = false;
      observer.disconnect();
    };
  }, []);

  // Keep the centred labels inside the chart.
  useBrowserLayoutEffect(() => {
    if (!size) return;
    box.current!.querySelectorAll<SVGTextElement>("[data-mid]").forEach((text) => {
      const half = text.getComputedTextLength() / 2;
      text.setAttribute("x", String(Math.max(half, Math.min(size.W - half, Number(text.dataset.mid)))));
    });
  }, [size, t]);

  // Before the first measurement the drawing is scaled to fit.
  const { W, H } = size ?? { W: 1000, H: 300 };
  const small = H < 260;
  const paid = small ? 36 : 44;
  const low = H - (small ? 92 : 112);
  const axis = H - (small ? 32 : 36);
  const dip = paid + (low - paid) * 0.6;
  const a = W * 0.21;
  const b = a + Math.max(9, W * 0.035);
  const c = W * 0.55;
  const e = W * 0.72;
  const br = low + 12;
  const mid = (x: number) => ({ x, "data-mid": x, textAnchor: "middle" as const });
  // The empty rect gives both clipped groups the same box: the whole chart.
  const whole = <rect width={W} height={H} fill="none" />;

  return (
    <div ref={box} className="hw-chart">
      <svg ref={drawing} role="img" aria-label={t.label} viewBox={size ? undefined : `0 0 ${W} ${H}`}>
        <g data-draw>
          {whole}
          <rect x={e} y={paid} width={W - e} height={low - paid} fill="#fbe9b7" />
        </g>
        <path d={`M0 ${paid}H${W}`} stroke="#aeb8c4" strokeDasharray="3 6" fill="none" />
        <g data-draw>
          {whole}
          <path
            d={`M0 ${paid}H${a}V${dip}H${b}V${paid}H${c}V${low}H${W}`}
            fill="none"
            stroke="#0f1b2d"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </g>
        <path d={`M${c + 1} ${br}v7H${e - 1}v-7`} fill="none" stroke="#0f1b2d" strokeWidth="1.5" />
        <text x="0" y={paid - 14}>{t.paid}</text>
        <text {...mid((a + b) / 2)} y={dip + 24}>{t.shortDip}</text>
        <text {...mid((c + e) / 2)} y={br + 30}>{t.held}</text>
        <text x={(e + W) / 2} y={(paid + low) / 2 + 5} textAnchor="middle">{t.payout}</text>
        <path d={`M0 ${axis}H${W}`} stroke="#d6dbe1" />
        <text className="hw-t2" x="0" y={H - 6}>{t.start}</text>
        <text className="hw-t2" x={W} y={H - 6} textAnchor="end">{t.end}</text>
      </svg>
    </div>
  );
}
