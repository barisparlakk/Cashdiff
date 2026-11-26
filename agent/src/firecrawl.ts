// Firecrawl as a fallback transport: when a store blocks our own fetch (403/429/timeout) or
// serves a page without a readable price (e.g. rendered by JavaScript), Firecrawl fetches the
// page and we run our own deterministic parsers on its raw HTML. If a store blocks our robots.txt
// request, Firecrawl reads robots.txt too, and its rules are obeyed: a Disallow is never bypassed. Firecrawl never decides the
// price, so those reads stay attestable (docs/INTERFACES.md §4: source stays jsonld/embedded).
// Off unless FIRECRAWL_API_KEY is set. Never used for the demo store.
import { politeFetch, delayFor, sleep, setRobotsFallback, type FetchResult } from './http.js';
import { storeForUrl } from './stores.js';

export const FIRECRAWL_BASE = 'https://api.firecrawl.dev';
const DEFAULT_MAX_PER_DAY = 15; // per process; collector + worker ≈ 900/month, under the free 1,000 credits

export type FirecrawlConfig = { apiKey: string; baseUrl: string; maxPerDay: number };

export function firecrawlConfigFromEnv(env: NodeJS.ProcessEnv = process.env): FirecrawlConfig | null {
  const apiKey = env.FIRECRAWL_API_KEY?.trim();
  if (!apiKey) return null;
  const max = Number(env.FIRECRAWL_MAX_PER_DAY);
  return {
    apiKey,
    baseUrl: (env.FIRECRAWL_BASE_URL?.trim() || FIRECRAWL_BASE).replace(/\/$/, ''),
    maxPerDay: Number.isFinite(max) && max >= 0 ? Math.floor(max) : DEFAULT_MAX_PER_DAY,
  };
}

/**
 * The process's Firecrawl client from the environment (null when off). Also used to read robots.txt
 * when a store blocks ours, so a blocked robots.txt is still read and obeyed rather than skipped.
 */
export function firecrawlFromEnv(): Firecrawl | null {
  const cfg = firecrawlConfigFromEnv();
  if (!cfg) return null;
  const fc = new Firecrawl(cfg);
  setRobotsFallback((url) => fc.fetch(url));
  return fc;
}

/** One Firecrawl client per process, with a daily call budget. */
export class Firecrawl {
  private day = '';
  private used = 0;
  constructor(
    readonly cfg: FirecrawlConfig,
    private fetchImpl: typeof globalThis.fetch = globalThis.fetch,
    private today: () => string = () => new Date().toISOString().slice(0, 10),
  ) {}

  /** Calls made today (UTC). */
  get usedToday(): number {
    return this.day === this.today() ? this.used : 0;
  }

  /** Scrape a page's raw HTML. Returns ok:false (never throws) on API errors, budget, or a 4xx/5xx page. */
  async fetch(url: string): Promise<FetchResult> {
    const day = this.today();
    if (day !== this.day) [this.day, this.used] = [day, 0];
    if (this.used >= this.cfg.maxPerDay) return { ok: false, stage: 'http', status: null, error: 'firecrawl daily budget used' };
    this.used++;

    try {
      const res = await this.fetchImpl(`${this.cfg.baseUrl}/v2/scrape`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.cfg.apiKey}` },
        body: JSON.stringify({
          url,
          formats: ['rawHtml'],
          location: { country: 'TR', languages: ['tr-TR'] },
          maxAge: 0, // never a cached page: a cached price is a wrong price
          timeout: 30_000,
        }),
        signal: AbortSignal.timeout(45_000),
      });
      const body = (await res.json().catch(() => null)) as any;
      if (!res.ok || !body?.success) {
        const why = body?.error ?? body?.code ?? `HTTP ${res.status}`;
        return { ok: false, stage: 'http', status: null, error: `firecrawl: ${why}` };
      }
      const status = Number(body.data?.metadata?.statusCode ?? 200);
      if (status >= 400) return { ok: false, stage: 'http', status, error: `HTTP ${status} (via firecrawl)` };
      const html = body.data?.rawHtml;
      if (typeof html !== 'string' || !html) return { ok: false, stage: 'http', status, error: 'firecrawl: no rawHtml' };
      return { ok: true, status, html };
    } catch (e) {
      return { ok: false, stage: 'http', status: null, error: `firecrawl: ${(e as Error).message}` };
    }
  }
}

/** Direct-fetch failures worth retrying through Firecrawl: blocked, rate-limited, or no answer. */
export function blocked(r: FetchResult): boolean {
  return !r.ok && r.stage === 'http' && (r.status === null || r.status === 403 || r.status === 429 || r.status === 503);
}

/**
 * A page with no readable price that's worth a Firecrawl call: bot walls and JavaScript shells are
 * small. A full product page (MediaMarkt's are ~850 KB) without a price is out of stock or delisted,
 * and Firecrawl would only see the same thing, so don't pay for it every run.
 */
export const MAX_SHELL_CHARS = 100_000;
const looksBlocked = (html: string) => html.length < MAX_SHELL_CHARS;

export type PageResult = FetchResult & { via: 'direct' | 'firecrawl' };

type Deps = { direct: (url: string) => Promise<FetchResult>; wait: (url: string) => Promise<void> };
const realDeps: Deps = {
  direct: politeFetch,
  wait: async (url) => {
    await sleep(await delayFor(new URL(url).origin));
  },
};

/**
 * Fetch a product page: our own polite fetch first (robots.txt, delays), Firecrawl only when that
 * was blocked, or returned a small page with no price (`hasPrice`). robots.txt refusals are respected, not bypassed,
 * and gone pages (404/410) aren't retried.
 */
export async function fetchPage(
  url: string,
  hasPrice: (html: string) => boolean,
  firecrawl: Firecrawl | null,
  deps: Deps = realDeps,
): Promise<PageResult> {
  const direct = await deps.direct(url);
  if (direct.ok && hasPrice(direct.html)) return { ...direct, via: 'direct' };
  if (!firecrawl || storeForUrl(url) === 'demo') return { ...direct, via: 'direct' };
  if (!direct.ok && !blocked(direct)) return { ...direct, via: 'direct' };
  if (direct.ok && !looksBlocked(direct.html)) return { ...direct, via: 'direct' };

  await deps.wait(url); // Firecrawl hits the same store: keep the per-origin spacing
  const fc = await firecrawl.fetch(url);
  if (fc.ok && hasPrice(fc.html)) return { ...fc, via: 'firecrawl' };
  if (direct.ok) return { ...direct, via: 'direct' }; // no price either way: let the caller report it
  return { ...direct, error: `${direct.error}; ${fc.ok ? 'firecrawl: no price on page' : fc.error}`, via: 'direct' };
}
