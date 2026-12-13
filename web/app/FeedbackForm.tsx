"use client";

import { useEffect, useState } from "react";
import { charCount, FEEDBACK_KINDS, MAX_MESSAGE, MIN_MESSAGE, type FeedbackKind } from "@/lib/feedback";
import type { Copy, FeedbackSendError, Lang } from "./i18n-copy";

type Status = { kind: "idle" | "sending" | "done" | "error"; error?: FeedbackSendError };

const KNOWN: FeedbackSendError[] = ["invalid_request", "bad_kind", "too_short", "too_long", "invalid_email", "not_open", "server_error"];

/** "Didn't find it? Write to us": an idea, a bug or a question, with an email only for an answer. */
export default function FeedbackForm({ t, lang }: { t: Copy["feedback"]; lang: Lang }) {
  const [kind, setKind] = useState<FeedbackKind>("idea");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState(""); // hidden from people; bots fill it in
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  // Before hydration the form would submit as a plain request and put the message in the URL.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const count = charCount(message.trim());

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (count < MIN_MESSAGE) return setStatus({ kind: "error", error: "too_short" });
    setStatus({ kind: "sending" });
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, message, email, lang, website }),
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
      <div className="feedback-done" tabIndex={-1} ref={(el) => { el?.focus(); }} role="status">
        <p>{email.trim() ? t.doneWithEmail : t.done}</p>
        <button
          type="button"
          className="feedback-again"
          onClick={() => {
            setMessage("");
            setStatus({ kind: "idle" });
          }}
        >
          {t.again}
        </button>
      </div>
    );
  }

  return (
    <form className="feedback" method="post" action="/api/feedback" onSubmit={submit} noValidate>
      <fieldset className="feedback-kinds">
        <legend>{t.kindLabel}</legend>
        {FEEDBACK_KINDS.map((k) => (
          <label key={k} className="feedback-kind">
            <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} />
            <span>{t.kinds[k]}</span>
          </label>
        ))}
      </fieldset>

      <label className="feedback-field">
        <span>{t.messageLabel}</span>
        <textarea
          name="message"
          required
          rows={4}
          maxLength={MAX_MESSAGE * 2}
          placeholder={t.placeholders[kind]}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          aria-describedby="feedback-count"
        />
        <small id="feedback-count" className={count > MAX_MESSAGE ? "feedback-count over" : "feedback-count"}>
          {count} / {MAX_MESSAGE}
        </small>
      </label>

      <label className="feedback-field">
        <span>
          {t.emailLabel} <em>{t.optional}</em>
        </span>
        <input
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={t.emailPlaceholder}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-describedby="feedback-email-hint"
        />
        <small id="feedback-email-hint">{t.emailHint}</small>
      </label>

      {/* Off-screen and skipped by keyboard and screen readers: only bots fill it in. */}
      <div className="feedback-trap" aria-hidden="true">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </label>
      </div>

      <button type="submit" className="btn" disabled={!ready || status.kind === "sending"}>
        {status.kind === "sending" ? t.sending : t.send}
      </button>
      {status.kind === "error" && status.error && (
        <p className="error" role="alert">
          {t.errors[status.error]}
        </p>
      )}
    </form>
  );
}
