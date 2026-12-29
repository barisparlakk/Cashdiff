"use client";

import { useEffect, useState } from "react";
import { charCount, FEEDBACK_KINDS, MAX_MESSAGE, MIN_MESSAGE, type FeedbackKind } from "@/lib/feedback";
import type { Copy, FeedbackSendError, Lang } from "./i18n-copy";

type Status = { kind: "idle" | "sending" | "done" | "error"; error?: FeedbackSendError };

const KNOWN: FeedbackSendError[] = ["invalid_request", "bad_kind", "too_short", "too_long", "invalid_email", "not_open", "server_error"];

/** "Didn't find it? Write to us": an idea, a bug, a question or a store pilot, with an email only for an answer. */
export default function FeedbackForm({
  t,
  lang,
  pilotOnly = false,
}: {
  t: Copy["feedback"];
  lang: Lang;
  pilotOnly?: boolean;
}) {
  const [kind, setKind] = useState<FeedbackKind>(pilotOnly ? "pilot" : "idea");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState(""); // hidden from people; bots fill it in
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  // Before hydration the form would submit as a plain request and put the message in the URL.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const activeKind: FeedbackKind = pilotOnly ? "pilot" : kind;
  const isPilot = activeKind === "pilot";
  const count = charCount(message.trim());
  const badMessage = status.error === "too_short" || status.error === "too_long";
  const badEmail = status.error === "invalid_email";
  const messageDescribedBy = [
    isPilot ? "feedback-pilot-hint" : null,
    "feedback-count",
    badMessage ? "fq-msg" : null,
  ]
    .filter(Boolean)
    .join(" ");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (count < MIN_MESSAGE) return setStatus({ kind: "error", error: "too_short" });
    if (count > MAX_MESSAGE) return setStatus({ kind: "error", error: "too_long" });
    setStatus({ kind: "sending" });
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: activeKind, message, email, lang, website }),
      });
      if (res.ok) return setStatus({ kind: "done" });
      const data = await res.json().catch(() => ({}));
      setStatus({ kind: "error", error: KNOWN.includes(data.code) ? data.code : "server_error" });
    } catch {
      setStatus({ kind: "error", error: "offline" });
    }
  }

  if (status.kind === "done") {
    return (
      <div className="fq-done" tabIndex={-1} ref={(el) => { el?.focus(); }} role="status">
        <p className="big">{email.trim() ? t.doneWithEmail : t.done}</p>
        <button
          type="button"
          className="link fq-again"
          onClick={() => {
            setMessage("");
            if (pilotOnly) setKind("pilot");
            setStatus({ kind: "idle" });
            // This button goes away with the panel: hand focus to the form that replaces it.
            requestAnimationFrame(() => document.getElementById("fq-message")?.focus());
          }}
        >
          {t.again}
        </button>
      </div>
    );
  }

  return (
    <form className="fq-form" method="post" action="/api/feedback" onSubmit={submit} noValidate>
      {!pilotOnly && (
        <fieldset>
          <legend className="lab">{t.kindLabel}</legend>
          <div className="fq-kinds">
            {FEEDBACK_KINDS.map((k) => (
              <label key={k}>
                <input type="radio" name="kind" value={k} checked={activeKind === k} onChange={() => setKind(k)} />
                <span>{t.kinds[k]}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="fq-field">
        <label className="lab" htmlFor="fq-message">{t.messageLabel}</label>
        <textarea
          className="inp"
          id="fq-message"
          name="message"
          required
          rows={4}
          maxLength={MAX_MESSAGE * 2}
          placeholder={t.placeholders[activeKind]}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          aria-invalid={badMessage || undefined}
          aria-describedby={messageDescribedBy}
        />
        <div className="fq-meta">
          {isPilot && (
            <p id="feedback-pilot-hint" className="small fq-pilot-hint">
              {t.pilotHint}
            </p>
          )}
          <p id="feedback-count" className={count > MAX_MESSAGE ? "small fq-count fq-over" : "small fq-count"}>
            {count} / {MAX_MESSAGE}
          </p>
        </div>
      </div>

      <div className="fq-field">
        <label className="lab" htmlFor="fq-email">
          {t.emailLabel} <i>{t.optional}</i>
        </label>
        <input
          className="inp"
          id="fq-email"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={t.emailPlaceholder}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={badEmail || undefined}
          aria-describedby={badEmail ? "feedback-email-hint fq-msg" : "feedback-email-hint"}
        />
        <p className="small" id="feedback-email-hint">{t.emailHint}</p>
      </div>

      {pilotOnly && <input type="hidden" name="kind" value="pilot" />}

      {/* Off-screen and skipped by keyboard and screen readers: only bots fill it in. */}
      <div className="fq-trap" aria-hidden="true">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </label>
      </div>

      <button type="submit" className="btn" disabled={!ready || status.kind === "sending"}>
        {status.kind === "sending" ? t.sending : t.send}
      </button>
      {status.kind === "error" && status.error && (
        <p className="msg bad" id="fq-msg" role="alert">
          {t.errors[status.error]}
        </p>
      )}
    </form>
  );
}
