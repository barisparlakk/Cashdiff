"use client";

import { useEffect, useState } from "react";
import type { Copy, WaitlistError } from "./i18n-copy";

type Status = { kind: "idle" | "sending" | "done" | "error"; error?: WaitlistError };

const KNOWN: WaitlistError[] = ["invalid_request", "invalid_email", "consent_required", "not_open", "server_error"];

export default function WaitlistForm({ t }: { t: Copy["waitlist"] }) {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState(""); // hidden from people; bots fill it in
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  // Before hydration the form would submit as a plain request and put the email in the URL.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus({ kind: "sending" });
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, consent, website }),
      });
      if (res.ok) return setStatus({ kind: "done" });
      // The API answers with an error code; the text comes from the page's language.
      const data = await res.json().catch(() => ({}));
      setStatus({ kind: "error", error: KNOWN.includes(data.code) ? data.code : "server_error" });
    } catch {
      // The request never reached the server.
      setStatus({ kind: "error", error: "offline" });
    }
  }

  if (status.kind === "done") {
    // Move focus to the confirmation so it's announced and not lost with the form.
    return (
      <p className="waitlist-done" tabIndex={-1} ref={(el) => { el?.focus(); }}>
        {t.done}
      </p>
    );
  }

  return (
    <form className="waitlist" method="post" action="/api/waitlist" onSubmit={submit}>
      <div className="waitlist-row">
        <input
          type="email"
          name="email"
          required
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={t.placeholder}
          aria-label={t.emailLabel}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button type="submit" disabled={!ready || status.kind === "sending"}>
          {status.kind === "sending" ? t.joining : t.join}
        </button>
      </div>
      <label className="consent">
        <input
          type="checkbox"
          required
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
        />
        <span>{t.consent}</span>
      </label>
      {/* Off-screen and skipped by keyboard and screen readers: only bots fill it in. */}
      <div className="feedback-trap" aria-hidden="true">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </label>
      </div>
      {status.kind === "error" && status.error && (
        <p className="error" role="alert">
          {t.errors[status.error]}
        </p>
      )}
    </form>
  );
}
