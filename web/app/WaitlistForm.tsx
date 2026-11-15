"use client";

import { useState } from "react";

type Status = { kind: "idle" | "sending" | "done" | "error"; message?: string };

export default function WaitlistForm() {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus({ kind: "sending" });
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, consent }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      setStatus({ kind: "done" });
    } catch (err) {
      // A TypeError here means the request never reached the server.
      const message =
        err instanceof TypeError
          ? "Couldn't reach the server. Check your connection and try again."
          : (err as Error).message;
      setStatus({ kind: "error", message });
    }
  }

  if (status.kind === "done") {
    // Move focus to the confirmation so it's announced and not lost with the form.
    return (
      <p className="waitlist-done" tabIndex={-1} ref={(el) => { el?.focus(); }}>
        You're on the list. We'll email you when CashDiff opens.
      </p>
    );
  }

  return (
    <form className="waitlist" onSubmit={submit}>
      <div className="waitlist-row">
        <input
          type="email"
          name="email"
          required
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="you@example.com"
          aria-label="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button type="submit" disabled={status.kind === "sending"}>
          {status.kind === "sending" ? "Joining…" : "Join the waitlist"}
        </button>
      </div>
      <label className="consent">
        <input
          type="checkbox"
          required
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
        />
        <span>
          We only use your email to tell you when CashDiff launches. You can ask us to delete it
          anytime.
        </span>
      </label>
      {status.kind === "error" && (
        <p className="error" role="alert">
          {status.message}
        </p>
      )}
    </form>
  );
}
