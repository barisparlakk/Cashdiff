"use client";

import { useEffect, useRef, useState } from "react";
import sun1 from "../photos/sun1.webp";
import sun2 from "../photos/sun2.webp";
import sun3 from "../photos/sun3.webp";
import sun4 from "../photos/sun4.webp";
import sun5 from "../photos/sun5.webp";
import sun6 from "../photos/sun6.webp";
import sun7 from "../photos/sun7.webp";
import type { Lang } from "../i18n-copy";
import {
  chartAmounts,
  chartRate,
  DAYS,
  FOUND_DAY,
  PAID_DAY,
  PRICE_KURUS,
  priceOn,
  REST_STEP,
  stateOn,
  STEPS,
} from "./day";
import { homeCopy } from "./home-copy";

// The light moves from morning to evening as the 30 days pass.
const SUNS = [sun1, sun2, sun3, sun4, sun5, sun6, sun7];
const PLAY_MS = 5200;

export default function DayChart({ lang }: { lang: Lang }) {
  const t = homeCopy[lang].day;
  const amounts = chartAmounts(lang);
  const [step, setStep] = useState(0);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const chart = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const touched = useRef(false);
  const touch = () => {
    touched.current = true;
  };

  useEffect(() => {
    const el = chart.current!;
    const observer = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Plays once when the chart comes into view, until the visitor takes over.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (!touched.current) setStep(REST_STEP);
      return;
    }
    let frame = 0;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        const t0 = performance.now();
        const run = (now: number) => {
          if (touched.current) return;
          const k = Math.max(0, Math.min(1, (now - t0) / PLAY_MS));
          setStep(Math.round(REST_STEP * (k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2)));
          if (k < 1) frame = requestAnimationFrame(run);
        };
        frame = requestAnimationFrame(run);
      },
      { threshold: 0.9 },
    );
    observer.observe(input.current!);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  const day = step / 2;
  const state = t.states[stateOn(day)];
  const price = priceOn(day);
  const label = t.day(Math.floor(day));
  const light = (day / DAYS) * (SUNS.length - 1);

  return (
    <div className="wrap">
      <div className="hm-day-top">
        <div className="hm-day-left">
          <h2>{t.title}</h2>
          <p className="lead">{t.lead}</p>
          <div className="hm-read">
            <p className="hm-read-day">{label}</p>
            <p className="hm-read-state">{state.name}</p>
            <p className="hm-read-text">
              {state.text.replace("{low}", amounts.price.low).replace("{diff}", amounts.diff)}
            </p>
          </div>
        </div>
        <div className="hm-sun" aria-hidden="true">
          {SUNS.map((sun, i) => (
            <img
              key={sun.src}
              src={sun.src}
              width={sun.width}
              height={sun.height}
              alt=""
              loading="lazy"
              style={i ? { opacity: Math.min(1, Math.max(0, light - i + 1)) } : undefined}
            />
          ))}
        </div>
      </div>
      <div className="hm-chart" ref={chart}>
        {size && (
          <Plot
            step={step}
            w={size.w}
            h={size.h}
            paidLabel={`${t.paid} ${amounts.price.paid}`}
            priceLabel={amounts.price[price]}
            diff={amounts.diff}
            start={t.start}
            end={t.end}
          />
        )}
        <input
          ref={input}
          type="range"
          min={0}
          max={STEPS}
          step={1}
          value={step}
          aria-label={t.range}
          aria-valuetext={`${label}, ${amounts.price[price]}, ${state.name}`}
          onPointerDown={touch}
          onKeyDown={touch}
          onChange={(e) => {
            touch();
            setStep(Number(e.target.value));
          }}
        />
      </div>
      <p className="small hm-rate">{t.rate(chartRate(lang))}</p>
    </div>
  );
}

type PlotProps = {
  step: number;
  w: number;
  h: number;
  paidLabel: string;
  priceLabel: string;
  diff: string;
  start: string;
  end: string;
};

/** The price line up to the chosen day, drawn in real pixels so that the text stays upright. */
function Plot({ step, w, h, paidLabel, priceLabel, diff, start, end }: PlotProps) {
  const day = step / 2;
  const top = 34;
  const bottom = h - 84;
  const x = (d: number) => (d / DAYS) * w;
  const { paid, low, later } = PRICE_KURUS;
  const y = (kurus: number) => top + ((paid - kurus) / (paid - later)) * (bottom - top);
  const narrow = w < 600;

  let line = `M0 ${y(paid)}`;
  let last = paid;
  for (let i = 0; i <= step; i++) {
    const next = PRICE_KURUS[priceOn(i / 2)];
    if (next !== last) {
      line += `H${x(i / 2)}V${y(next)}`;
      last = next;
    }
  }
  line += `H${x(day)}`;

  const now = PRICE_KURUS[priceOn(day)];
  const confirmed = day >= PAID_DAY;
  const band = x(Math.min(day, DAYS)) - x(FOUND_DAY);
  const flip = day > 24;

  return (
    <svg aria-hidden="true">
      {day > FOUND_DAY && (
        <rect x={x(FOUND_DAY)} y={y(paid)} width={band} height={y(low) - y(paid)} fill={confirmed ? "#fbe9b7" : "#eef0f3"} />
      )}
      <path d={`M0 ${y(paid)}H${w}`} stroke="#aeb8c4" strokeDasharray="3 6" />
      <path d={line} fill="none" stroke="#0f1b2d" strokeWidth="3" strokeLinejoin="round" />
      <text x="0" y="18">{paidLabel}</text>
      {confirmed && band > (narrow ? 84 : 150) && (
        <text
          className="hm-diff"
          x={x(FOUND_DAY) + 16}
          y={(y(paid) + y(low)) / 2 + (narrow ? 6 : 12)}
        >
          {diff}
        </text>
      )}
      <path d={`M${x(day)} ${top}V${h - 38}`} stroke="#0f1b2d" strokeWidth="1" />
      <circle cx={x(day)} cy={y(now)} r="6" fill="#0f1b2d" />
      {now < paid && (
        <text x={x(day) + (flip ? -14 : 14)} y={y(now) + (day >= 22 ? -12 : 28)} textAnchor={flip ? "end" : "start"}>
          {priceLabel}
        </text>
      )}
      <path d={`M0 ${h - 38}H${w}`} stroke="#d6dbe1" />
      <text className="hm-end" x="0" y={h - 2}>{start}</text>
      <text className="hm-end" x={w} y={h - 2} textAnchor="end">{end}</text>
    </svg>
  );
}
