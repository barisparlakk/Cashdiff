// Geometry for the pool page's rate history (docs/INTERFACES.md §11): the agent's TRY→USDC
// readings from `fx_rates`, as a line in a W×H box (y grows downwards). Pure, tested.

export type RatePoint = { at: string; kurus: number; posted: boolean };

/** The y axis always covers at least this share of the rate, so a calm rate looks calm. */
const MIN_SPAN = 0.01;

/** `include`: values the axis must also cover (e.g. the pool's own rate, drawn as a line). */
export function rateChart(points: RatePoint[], W = 600, H = 160, include: number[] = []) {
  if (points.length === 0) return null;
  const sorted = [...points].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const t0 = Date.parse(sorted[0].at);
  const t1 = Date.parse(sorted[sorted.length - 1].at);

  const rates = sorted.map((p) => p.kurus);
  const lo = Math.min(...rates);
  const hi = Math.max(...rates);
  const spanLo = Math.min(lo, ...include);
  const spanHi = Math.max(hi, ...include);
  const mid = (spanLo + spanHi) / 2;
  const half = Math.max(spanHi - spanLo, mid * MIN_SPAN) * 0.6; // a little room above and below
  const axisLo = mid - half;
  const axisHi = mid + half;

  const x = (at: string) => (t1 === t0 ? W / 2 : ((Date.parse(at) - t0) / (t1 - t0)) * W);
  const y = (kurus: number) => H - ((kurus - axisLo) / (axisHi - axisLo)) * H;
  const r = (n: number) => Math.round(n * 10) / 10;

  return {
    line: sorted.map((p, i) => `${i === 0 ? "M" : "L"}${r(x(p.at))} ${r(y(p.kurus))}`).join(" "),
    posted: sorted.filter((p) => p.posted).map((p) => ({ x: x(p.at), y: y(p.kurus) })),
    y,
    lo,
    hi,
    axisLo,
    axisHi,
    from: sorted[0].at,
    to: sorted[sorted.length - 1].at,
    latest: sorted[sorted.length - 1],
  };
}
