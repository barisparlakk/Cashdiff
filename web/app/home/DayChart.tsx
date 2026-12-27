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
import { progress } from "../../lib/motion";
import { MOTION, useScroll } from "../motion/useScroll";
import {
  chartAmounts,
  chartRate,
  dayAtProgress,
  DAYS,
  FOUND_DAY,
  MILESTONES,
  PAID_DAY,
  PRICE_KURUS,
  priceOn,
  REST_STEP,
  scrollAtStep,
  stateOn,
  stepAt,
  STEPS,
} from "./day";
import { homeCopy } from "./home-copy";
import "./day.css";

// The light moves from morning to evening as the 30 days pass.
const SUNS = [sun1, sun2, sun3, sun4, sun5, sun6, sun7];
const PLAY_MS = 5200;

export default function DayChart({ lang }: { lang: Lang }) {
  const t = homeCopy[lang].day;
  const amounts = chartAmounts(lang);
  const [day, setDay] = useState(0);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const chart = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const runway = useRef<HTMLDivElement>(null);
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

  // The pinned box: the whole frame on wide windows, the part under the title on narrow ones
  // (there the frame has no box of its own). The run after it is how long it stays.
  const pin = () => {
    const height = (scene.current!.offsetHeight ? scene : body).current!.getBoundingClientRect().height;
    const { top, height: length } = runway.current!.getBoundingClientRect();
    return { start: top - height, length };
  };

  const motion = useScroll(() => {
    const { start, length } = pin();
    setDay(Math.round(dayAtProgress(progress(-start, 0, length)) * 100) / 100);
  });

  // Without scroll motion: plays once when the chart comes into view, until the visitor takes over.
  useEffect(() => {
    if (window.matchMedia(MOTION).matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (!touched.current) setDay(REST_STEP / 2);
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
          setDay(Math.round(REST_STEP * (k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2)) / 2);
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
  }, [motion]);

  // With scroll motion the slider moves the page, so that the two always agree.
  const choose = (step: number) => {
    touch();
    setDay(step / 2);
    if (!motion) return;
    const { start, length } = pin();
    window.scrollTo({ top: scrollAtStep(step, window.scrollY + start, length), behavior: "instant" });
  };

  const step = stepAt(day);
  const stateKey = stateOn(day);
  const state = t.states[stateKey];
  const isPaid = day >= PAID_DAY;
  const price = priceOn(day);
  const label = t.day(Math.floor(day));
  const light = (day / DAYS) * (SUNS.length - 1);
  const valueText = isPaid
    ? `${label}, ${amounts.price[price]}, ${state.name}, ${t.diffLabel} ${amounts.diff}, ${t.payoutLabel} ${amounts.payout}`
    : `${label}, ${amounts.price[price]}, ${state.name}`;

  return (
    <div className="wrap hm-day-track">
      <div className="hm-day-frame" ref={scene}>
        <div className="hm-day-head">
          <h2>{t.title}</h2>
          <p className="lead hm-day-lead-still">{t.lead}</p>
          <p className="lead hm-day-lead-scroll">{t.leadScroll}</p>
        </div>
        <div className="hm-day-body" ref={body}>
          <div className="hm-read">
            <p className="hm-read-day">{label}</p>
            <p className="hm-read-state">{state.name}</p>
            <p className="hm-read-text">
              {state.text.replace("{low}", amounts.price.low).replace("{diff}", amounts.diff)}
            </p>
            <dl
              className={isPaid ? "hm-read-pay hm-read-pay-on" : "hm-read-pay"}
              aria-hidden={isPaid ? undefined : true}
            >
              <div>
                <dt>{t.diffLabel}</dt>
                <dd>{amounts.diff}</dd>
              </div>
              <div className="hm-read-payout">
                <dt>{t.payoutLabel}</dt>
                <dd className="pay">{amounts.payout}</dd>
              </div>
            </dl>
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
          <div className="hm-chart" ref={chart}>
            {size && (
              <Plot
                day={day}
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
              // The handle only stops on half days; the shift keeps it under the day line between them.
              style={size && motion ? { translate: `${((day - step / 2) / DAYS) * size.w}px` } : undefined}
              aria-label={t.range}
              aria-valuetext={valueText}
              onPointerDown={touch}
              onKeyDown={touch}
              onChange={(e) => choose(Number(e.target.value))}
            />
          </div>
          <div className="hm-day-bar">
            <div className="hm-stops" role="group" aria-label={t.milestonesLabel}>
              {MILESTONES.map((m) => {
                const active = step === m.step;
                const cls = [
                  "hm-stop",
                  active && "hm-stop-on",
                  m.key === "paid" && "hm-stop-pay",
                ]
                  .filter(Boolean)
                  .join(" ");
                return (
                  <button
                    key={m.key}
                    type="button"
                    className={cls}
                    aria-pressed={active}
                    onClick={() => choose(m.step)}
                  >
                    <span className="hm-stop-day">{t.day(m.day)}</span>{" "}
                    <span className="hm-stop-name">{t.milestones[m.key]}</span>
                  </button>
                );
              })}
            </div>
            <p className="small hm-rate">{t.rate(chartRate(lang))}</p>
          </div>
        </div>
      </div>
      <div className="hm-day-run" ref={runway} aria-hidden="true" />
    </div>
  );
}

type PlotProps = {
  day: number;
  w: number;
  h: number;
  paidLabel: string;
  priceLabel: string;
  diff: string;
  start: string;
  end: string;
};

/** The price line up to the chosen day, drawn in real pixels so that the text stays upright. */
function Plot({ day, w, h, paidLabel, priceLabel, diff, start, end }: PlotProps) {
  const top = 34;
  // A low chart keeps more of its height for the price.
  const bottom = h - (h < 240 ? 68 : 84);
  const x = (d: number) => (d / DAYS) * w;
  const { paid, low, later } = PRICE_KURUS;
  const y = (kurus: number) => top + ((paid - kurus) / (paid - later)) * (bottom - top);
  const narrow = w < 600 || h < 195;

  let line = `M0 ${y(paid)}`;
  let last = paid;
  for (let i = 0; i <= stepAt(day); i++) {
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
  // The later price reads above its dot; a low or narrow chart has no room between the price lines.
  const priceAt = day < 22 ? 28 : h < 240 || narrow ? 22 : -12;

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
          className={narrow ? "hm-diff hm-diff-small" : "hm-diff"}
          x={x(FOUND_DAY) + 16}
          y={(y(paid) + y(low)) / 2 + (narrow ? 6 : 12)}
        >
          {diff}
        </text>
      )}
      <path d={`M${x(day)} ${top}V${h - 38}`} stroke="#0f1b2d" strokeWidth="1" />
      <circle cx={x(day)} cy={y(now)} r="6" fill="#0f1b2d" />
      {now < paid && (
        <text x={x(day) + (flip ? -14 : 14)} y={y(now) + priceAt} textAnchor={flip ? "end" : "start"}>
          {priceLabel}
        </text>
      )}
      <path d={`M0 ${h - 38}H${w}`} stroke="#d6dbe1" />
      {MILESTONES.map((m) => {
        const mx = x(m.day);
        const isPaidTick = m.key === "paid" && confirmed;
        const reached = day >= m.day;
        return (
          <line
            key={m.key}
            x1={mx}
            x2={mx}
            y1={h - 43}
            y2={h - 33}
            stroke={isPaidTick ? "#e0a400" : reached ? "#0f1b2d" : "#b8c1cc"}
            strokeWidth={isPaidTick ? 2.5 : reached ? 1.5 : 1}
          />
        );
      })}
      <text className="hm-end" x="0" y={h - 2}>{start}</text>
      <text className="hm-end" x={w} y={h - 2} textAnchor="end">{end}</text>
    </svg>
  );
}
