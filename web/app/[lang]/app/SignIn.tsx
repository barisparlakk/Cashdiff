"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DashCopy } from "./copy";

/** Email one-time code, the same flow as the extension (docs/INTERFACES.md §7). */
export default function SignIn({ db, t }: { db: SupabaseClient; t: DashCopy }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = sent
      ? await db.auth.verifyOtp({ email, token: code.trim(), type: "email" })
      : await db.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
    setBusy(false);
    if (error) {
      console.warn("sign-in", error);
      // Supabase's messages are English and technical; show our own (same mapping as the extension).
      const tooSoon = error.status === 429 || error.code?.startsWith("over_");
      const wrong = sent && (error.code === "otp_expired" || error.status === 403);
      setError(
        tooSoon
          ? sent
            ? t.tooManyTries
            : t.tooSoon
          : wrong
            ? t.codeWrong
            : sent
              ? t.signInFailed
              : t.sendFailed,
      );
    }
    else if (!sent) setSent(true);
  };

  return (
    <div className="side-box">
      <h2>{t.signInTitle}</h2>
      <p aria-live="polite">{sent ? t.codeSent(email) : t.signInBody}</p>
      <form className="signin" onSubmit={submit}>
        {!sent ? (
          <input
            key="email"
            type="email"
            name="email"
            spellCheck={false}
            required
            autoComplete="email"
            placeholder={t.emailPlaceholder}
            aria-label={t.emailLabel}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        ) : (
          <input
            key="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            spellCheck={false}
            autoFocus
            required
            pattern="[0-9]{6,10}"
            placeholder={t.codePlaceholder}
            aria-label={t.codeLabel}
            value={code}
            // Digits only, so a pasted code with spaces or dashes still matches the pattern.
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          />
        )}
        <button type="submit" className="btn" disabled={busy} aria-busy={busy}>
          {busy ? (sent ? t.signingIn : t.sending) : sent ? t.signIn : t.sendCode}
        </button>
      </form>
      {sent && (
        <button
          type="button"
          className="link-button"
          onClick={() => {
            setSent(false);
            setCode("");
            setError(null);
          }}
        >
          {t.otherEmail}
        </button>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <p className="side-note">
        {t.signInMobileNote} <Link href="/start#seeker">{t.signInMobileLink}</Link>
      </p>
    </div>
  );
}
