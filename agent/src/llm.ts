// LLM fallback: when a page has no usable JSON-LD price, ask a model to find the price in a short
// page excerpt, then VERIFY the answer ourselves. These prices can lead to payouts, so the model is
// never trusted: the price text it returns must appear verbatim in the excerpt, and we compute the
// kuruş amount ourselves with the same parser as JSON-LD prices.
//
// Provider-neutral: any OpenAI-compatible /chat/completions endpoint (Gemini, DeepSeek, Groq,
// OpenRouter, a local Ollama). Configure with LLM_BASE_URL, LLM_API_KEY, LLM_MODEL.
import { pageExcerpt } from './pagetext.js';
import { toKurus } from './price.js';
import type { ExtractedPrice } from './jsonld.js';

export const GEMINI_OPENAI_BASE = 'https://generativelanguage.googleapis.com/v1beta/openai';
const MIN_KURUS = 100; // 1 TL
const MAX_KURUS = 10_000_000_000; // 100 million TL
const TIMEOUT_MS = 30_000;

export type LlmConfig = { baseUrl: string; apiKey: string; model: string; fetch?: typeof fetch };

export function llmConfigFromEnv(env: NodeJS.ProcessEnv = process.env): LlmConfig | null {
  if (!env.LLM_API_KEY || !env.LLM_MODEL) return null;
  return { baseUrl: (env.LLM_BASE_URL || GEMINI_OPENAI_BASE).replace(/\/$/, ''), apiKey: env.LLM_API_KEY, model: env.LLM_MODEL };
}

export const SYSTEM_PROMPT = `You read excerpts of Turkish online store product pages and find the price of the main product.
Return ONLY a JSON object, no other text:
{"found": boolean, "price_text": string|null, "in_stock": boolean|null, "title": string|null}

Rules:
- price_text is the main product's current selling price for buying ONE unit now, copied EXACTLY as it appears in the excerpt, including its currency marker (for example "1.799 TL", "389,00 TL", "₺2.400,00"). Do not reformat, round or convert it.
- Ignore: crossed-out or old/list prices, installment amounts ("4 x 449 TL", "…'den başlayan taksitlerle"), shipping costs, cart or order totals, other sellers' offers, prices of accessories or recommended products, and campaign thresholds.
- If you are not sure which amount is the main product's price, return {"found": false, ...}. Guessing is worse than not finding.
- in_stock: true if the page says it can be bought now (e.g. "Stokta var", "Sepete Ekle"), false if it says out of stock ("Stokta yok", "Tükendi"), otherwise null.`;

export type LlmResult = { ok: true; price: ExtractedPrice } | { ok: false; reason: string };

/** Ask the model, then verify. Never throws for model/network problems: returns { ok: false, reason }. */
export async function extractWithLlm(html: string, cfg: LlmConfig): Promise<LlmResult> {
  const excerpt = pageExcerpt(html);
  if (excerpt.text.includes('(no TL/₺ amounts found)')) return { ok: false, reason: 'no TL amounts on page' };

  let content: string;
  try {
    const res = await (cfg.fetch ?? fetch)(`${cfg.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: excerpt.text },
        ],
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return { ok: false, reason: `llm http ${res.status}` };
    content = (await res.json())?.choices?.[0]?.message?.content ?? '';
  } catch (e) {
    return { ok: false, reason: `llm error: ${(e as Error).message}` };
  }

  const answer = parseJsonObject(content);
  if (!answer) return { ok: false, reason: 'llm returned no JSON' };
  if (answer.found !== true || typeof answer.price_text !== 'string') return { ok: false, reason: 'llm found no price' };
  return verify(answer, excerpt.text, excerpt.title);
}

/** The checks that make the model's answer safe to store. Exported for tests. */
export function verify(answer: Record<string, unknown>, excerptText: string, pageTitle: string | null): LlmResult {
  const priceText = String(answer.price_text).trim();
  if (!priceText || !excerptText.includes(priceText)) return { ok: false, reason: 'price_text not found verbatim on page' };
  if (!/(TL|TRY|₺)/.test(priceText)) return { ok: false, reason: 'price_text has no TL marker' };

  const price = toKurus(priceText);
  if (price === null || price < MIN_KURUS || price > MAX_KURUS) return { ok: false, reason: `unparseable or implausible price "${priceText}"` };

  return {
    ok: true,
    price: {
      price,
      currency: 'TRY',
      inStock: typeof answer.in_stock === 'boolean' ? answer.in_stock : null,
      seller: null,
      title: (typeof answer.title === 'string' && answer.title.trim()) || pageTitle,
    },
  };
}

/** Models sometimes wrap JSON in ```json fences or add a sentence; take the first {...} object. */
function parseJsonObject(text: string): Record<string, unknown> | null {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    const v = JSON.parse(text.slice(start, end + 1));
    return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
}
