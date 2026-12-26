"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

/**
 * Scroll motion runs only under this query. The stylesheets use the same one for pinned sections,
 * so the page has its final length before any script runs. Everyone else gets the still page.
 */
export const MOTION =
  "(prefers-reduced-motion: no-preference) and (min-height: 560px) and (scripting: enabled)";

const subscribe = (change: () => void) => {
  const query = window.matchMedia(MOTION);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
};

/** False on the server and during hydration. */
export const useMotion = () =>
  useSyncExternalStore(subscribe, () => window.matchMedia(MOTION).matches, () => false);

/**
 * Calls `draw` once per frame while the page scrolls or changes size, and once at the start.
 * `still` puts everything back when motion is off. Neither may change the page's size.
 */
export function useScroll(draw: () => void, still?: () => void) {
  const motion = useMotion();
  const calls = useRef({ draw, still });
  useEffect(() => {
    calls.current = { draw, still };
  });

  useEffect(() => {
    if (!motion) {
      calls.current.still?.();
      return;
    }
    let frame = 0;
    const run = () => {
      frame = 0;
      calls.current.draw();
    };
    const ask = () => {
      frame ||= requestAnimationFrame(run);
    };
    const observer = new ResizeObserver(ask);
    observer.observe(document.documentElement);
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    ask();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
    };
  }, [motion]);

  return motion;
}
