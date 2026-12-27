// The front page's feedback form (docs/INTERFACES.md §6, `feedback` table): what a visitor sends,
// checked before it's stored. Pure, tested.

export type FeedbackKind = "idea" | "bug" | "question" | "pilot";
export const FEEDBACK_KINDS: FeedbackKind[] = ["idea", "bug", "question", "pilot"];

export const MIN_MESSAGE = 5;
export const MAX_MESSAGE = 2000;
const MAX_EMAIL = 254;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type FeedbackRow = {
  kind: FeedbackKind;
  message: string;
  /** Only when the visitor wants an answer. */
  email: string | null;
  lang: "tr" | "en";
};

export type FeedbackError = "invalid_request" | "bad_kind" | "too_short" | "too_long" | "invalid_email";

export type FeedbackCheck =
  | { ok: true; row: FeedbackRow }
  /** A bot filled the hidden field: answer as if it worked, store nothing. */
  | { ok: true; row: null }
  | { ok: false; code: FeedbackError };

/** Characters as people count them, so an emoji or "ğ" is one. */
export const charCount = (s: string) => [...s].length;

export function checkFeedback(body: unknown): FeedbackCheck {
  if (!body || typeof body !== "object") return { ok: false, code: "invalid_request" };
  const b = body as Record<string, unknown>;

  // The form has a field people never see; only bots fill it in.
  if (typeof b.website === "string" && b.website.trim() !== "") return { ok: true, row: null };

  if (typeof b.kind !== "string" || !FEEDBACK_KINDS.includes(b.kind as FeedbackKind)) return { ok: false, code: "bad_kind" };

  const message = typeof b.message === "string" ? b.message.trim() : "";
  if (charCount(message) < MIN_MESSAGE) return { ok: false, code: "too_short" };
  if (charCount(message) > MAX_MESSAGE) return { ok: false, code: "too_long" };

  const rawEmail = typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
  if (rawEmail && (rawEmail.length > MAX_EMAIL || !EMAIL_RE.test(rawEmail))) return { ok: false, code: "invalid_email" };

  return {
    ok: true,
    row: { kind: b.kind as FeedbackKind, message, email: rawEmail || null, lang: b.lang === "en" ? "en" : "tr" },
  };
}
