"use client";

import { Fragment, useState, type FormEvent } from "react";
import Link from "@/app/SiteLink";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DashCopy } from "./copy";

/**
 * Email one-time code, the same flow as the extension (docs/INTERFACES.md §7). While `waiting` (the
 * page is loading or still checking for a session) the form keeps its place but can't be used.
 */
export default function SignIn({ db, t, waiting }: { db: SupabaseClient; t: DashCopy; waiting: boolean }) {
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
    <>
      <h1>{t.signInTitle}</h1>
      <p className="lead" aria-live="polite">
        {sent ? t.codeSent(email) : t.signInBody}
      </p>
      <form className="da-form" onSubmit={submit} inert={waiting}>
        {!sent ? (
          <Fragment key="email">
            <label className="lab" htmlFor="da-email">
              {t.emailLabel}
            </label>
            <input
              id="da-email"
              className="inp"
              type="email"
              name="email"
              spellCheck={false}
              required
              autoComplete="email"
              placeholder={t.emailPlaceholder}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Fragment>
        ) : (
          <Fragment key="code">
            <label className="lab" htmlFor="da-code">
              {t.codeLabel}
            </label>
            <input
              id="da-code"
              className="inp"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              spellCheck={false}
              autoFocus
              required
              pattern="[0-9]{6,10}"
              placeholder={t.codePlaceholder}
              value={code}
              // Digits only, so a pasted code with spaces or dashes still matches the pattern.
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            />
          </Fragment>
        )}
        <button type="submit" className="btn" disabled={waiting || busy} aria-busy={waiting || busy}>
          {waiting ? t.loading : busy ? (sent ? t.signingIn : t.sending) : sent ? t.signIn : t.sendCode}
        </button>
      </form>
      {sent && (
        <button
          type="button"
          className="da-textbtn"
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
        <p className="msg bad da-state" role="alert">
          {error}
        </p>
      )}
      <div className="da-more">
        <p>{t.signInMobileNote}</p>
        <Link className="link" href="/start#seeker">
          {t.signInMobileLink}
        </Link>
      </div>
    </>
  );
}
