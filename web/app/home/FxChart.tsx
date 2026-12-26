"use client";

import type { HomeCopy } from "./home-copy";
import { useDrawn } from "./Lane";

// The example's shape: the price in lira climbs while the same price in dollars stays flat.
const LIRA = [0, 0.025, 0.076, 0.063, 0.19, 0.266, 0.38, 0.405, 0.57, 0.633, 0.772, 0.848, 0.924, 1];
const DOLLAR = [0, 0.25, 0.75, -0.25, 0.5, -0.12, 0.4, -0.5, 0.1, -0.6, 0, -0.85, -0.4, -1];

type Size = { className: string; w: number; h: number; x: number; top: number; base: number; label: number };

const SIZES: Size[] = [
  { className: "hm-fx-wide", w: 720, h: 360, x: 590, top: 92, base: 250, label: 612 },
  { className: "hm-fx-narrow", w: 335, h: 230, x: 232, top: 44, base: 176, label: 247 },
];

export default function FxChart({ t }: { t: HomeCopy["fx"] }) {
  return SIZES.map((size) => <Fx key={size.className} t={t} {...size} />);
}

function Fx({ t, className, w, h, x, top, base, label }: Size & { t: HomeCopy["fx"] }) {
  const ref = useDrawn();
  const points = (values: number[], height: number) =>
    "M" + values.map((v, i) => `${((x * i) / 13).toFixed(1)} ${(base - height * v).toFixed(1)}`).join("L");
  return (
    <svg
      ref={ref}
      className={className}
      viewBox={`0 0 ${w} ${h}`}
      role="img"
      aria-label={`${t.lira} ${t.liraChange}, ${t.dollar} ${t.dollarChange}`}
    >
      <path d={`M0 ${base}H${x}`} stroke="#3b4d67" strokeDasharray="3 6" />
      <g data-draw fill="none" strokeWidth="3" strokeLinejoin="round">
        {/* Makes the clip's box start at the left edge and end where the lines end. */}
        <rect width={x} height={h} />
        <path d={points(LIRA, base - top)} stroke="#fff" />
        <path d={points(DOLLAR, 8)} stroke="#f5c242" />
      </g>
      <g data-end>
        <circle cx={x} cy={top} r="6" fill="#fff" />
        <circle cx={x} cy={base + 8} r="6" fill="#f5c242" />
        <text x={label} y={top - 6}>{t.lira}</text>
        <text className="hm-figure" x={label} y={top + 20}>{t.liraChange}</text>
        <text className="hm-usd" x={label} y={base + 4}>{t.dollar}</text>
        <text className="hm-figure hm-usd" x={label} y={base + 30}>{t.dollarChange}</text>
      </g>
    </svg>
  );
}
