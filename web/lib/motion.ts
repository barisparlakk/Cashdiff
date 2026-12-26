// Scroll motion as plain functions of the scroll position, so that every frame can be tested and
// scrolling back always retraces the same path. The browser side is app/motion/useScroll.ts.

export type Point = [number, number];
/** Top left, top right, bottom right, bottom left. */
export type Quad = [Point, Point, Point, Point];

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** How far `at` has come from `from` to `to`, kept between 0 and 1. */
export const progress = (at: number, from: number, to: number) =>
  to === from ? (at < from ? 0 : 1) : clamp01((at - from) / (to - from));

/** Slow start and slow end. */
export const ease = (n: number) => {
  const t = clamp01(n);
  return t * t * (3 - 2 * t);
};

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Position in a row of `count` screens for a pinned section's progress: each screen rests for
 * `rest` of its share, then moves to the next one. The last one stays.
 */
export function screenAt(p: number, count: number, rest = 0.6) {
  const at = clamp01(p) * count;
  const i = Math.min(count - 1, Math.floor(at));
  if (i === count - 1) return i;
  return i + ease(progress(at - i, rest, 1));
}

/** The middle of screen i's rest: where a click on step i scrolls to. */
export const restOf = (i: number, count: number, rest = 0.6) => (i + rest / 2) / count;

export const mixQuad = (a: Quad, b: Quad, t: number) =>
  a.map(([x, y], i) => [mix(x, b[i][0], t), mix(y, b[i][1], t)]) as Quad;

export const rectQuad = (x: number, y: number, w: number, h: number): Quad => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];

/**
 * The matrix3d values that take a w×h box (transform-origin 0 0) to the four points. The photo's
 * inline script has its own copy of this maths, because it can't import anything (app/photo/fit.ts).
 */
export function quadMatrix([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]: Quad, w: number, h: number) {
  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const sx = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const sy = y0 - y1 + y2 - y3;
  const d = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / d;
  const j = (dx1 * sy - sx * dy1) / d;
  return [
    (x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w,
    (x3 - x0 + j * x3) / h, (y3 - y0 + j * y3) / h, 0, j / h,
    0, 0, 1, 0,
    x0, y0, 0, 1,
  ];
}

/** Where the matrix takes the point (x, y). */
export function applyMatrix(m: number[], x: number, y: number): Point {
  const w = m[3] * x + m[7] * y + m[15];
  return [(m[0] * x + m[4] * y + m[12]) / w, (m[1] * x + m[5] * y + m[13]) / w];
}

/** The corners of a box around the screen: the phone's frame is `by` px wider on every side. */
export function growQuad(quad: Quad, w: number, h: number, by: number): Quad {
  const m = quadMatrix(quad, w, h);
  return [
    applyMatrix(m, -by, -by),
    applyMatrix(m, w + by, -by),
    applyMatrix(m, w + by, h + by),
    applyMatrix(m, -by, h + by),
  ];
}

// ---- the phone on the homepage (app/home/Steps.tsx) ----
// s: how far the page is on its way to where "How it works" pins. p: how far through the pin.

/**
 * The flying phone's corners: on the photo's phone until s = 0.1, then on to its place, straightening
 * and growing with a slow start and end. Its top goes down the page at the scroll's own steady rate,
 * so it holds its height in the window. An eased way down would make it bob up and down.
 */
export function flightQuad(s: number, from: Quad, to: Quad) {
  const t = progress(s, 0.1, 1);
  const lift = (t - ease(t)) * (to[0][1] - from[0][1]);
  return mixQuad(from, to, ease(t)).map(([x, y]) => [x, y + lift]) as Quad;
}

/**
 * Where the app's strip of pages is (refund, track, watch, refund): the flight scrolls on to the
 * first step's page, the pin goes on from there.
 */
export const stripAt = (s: number, p: number) =>
  s < 1 ? ease(progress(s, 0.45, 0.95)) : 1 + screenAt(p, 3);

/** The Dynamic Island is wide only while a refund page (the first or the last) is showing. */
export const islandWide = (at: number) => at < 0.5 || at > 2.5;

/** The open step, 0 to 2: the nearest whole screen, so the text changes in the middle of a slide. */
export const openStep = (p: number) => Math.round(screenAt(p, 3));

/**
 * The phone's scale in a panel `h` px high. Wide layout: 636 of 730, as the still page has it.
 * Phones: cropped by the panel, smaller when the panel is short.
 */
export const phoneScale = (h: number, stacked: boolean) =>
  stacked ? Math.min(0.74, Math.max(0.56, h / 520)) : 0.78 * (h / 730);
