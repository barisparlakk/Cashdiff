"use client";

import { useRef } from "react";
import { progress } from "../../lib/motion";
import { useScroll } from "../motion/useScroll";

/**
 * Draws a chart while it climbs from 85 % to 45 % of the window's height: `[data-draw]` is
 * uncovered from the left and `[data-end]` (end dots and labels) comes in with the last tenth.
 * Without scroll motion everything is drawn. Put the ref on the <svg>.
 */
export function useDrawn() {
  const ref = useRef<SVGSVGElement>(null);
  const paint = (k: number) => {
    const svg = ref.current!;
    // A finished drawing is not clipped at all: strokes reach outside their boxes.
    const clip = k < 1 ? `inset(-24px ${(1 - k) * 100}% -24px -24px)` : "";
    svg.querySelectorAll<SVGElement>("[data-draw]").forEach((el) => (el.style.clipPath = clip));
    const opacity = k < 1 ? String(progress(k, 0.9, 1)) : "";
    svg.querySelectorAll<SVGElement>("[data-end]").forEach((el) => (el.style.opacity = opacity));
  };
  useScroll(
    () => {
      const { top } = ref.current!.getBoundingClientRect();
      paint(progress(top, window.innerHeight * 0.85, window.innerHeight * 0.45));
    },
    () => paint(1),
  );
  return ref;
}

/** One price line over 24 hours, with the paid amount shaded. */
export default function Lane({ line, band }: { line: string; band?: boolean }) {
  const ref = useDrawn();
  // The empty rect gives both clipped groups the same box: the whole drawing.
  const box = <rect width="700" height="84" fill="none" />;
  return (
    <svg ref={ref} viewBox="0 0 700 84" preserveAspectRatio="none" aria-hidden="true">
      {band && (
        <g data-draw>
          {box}
          <path d="M70 14H700V64H70Z" fill="#fbe9b7" />
        </g>
      )}
      <path d="M0 14H700" stroke="#aeb8c4" strokeDasharray="3 6" vectorEffect="non-scaling-stroke" />
      <g data-draw>
        {box}
        <path d={line} fill="none" stroke="#0f1b2d" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      </g>
    </svg>
  );
}
