"use client";

import { useEffect, useRef } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import {
  askExtension,
  chromeRuntime,
  EXTENSION_ID,
  handoffAction,
  MSG,
  parseSignInCode,
  parseStatus,
  readHandoffMemory,
  writeHandoffMemory,
  type HandoffMemory,
  type SignInCode,
} from "@/lib/extension";

const CODE_TIMEOUT_MS = 8_000; // minting a code is a round trip to Supabase

/**
 * Sign in once (docs/INTERFACES.md §7): if the CashDiff extension is signed in and the
 * dashboard isn't, the dashboard signs in with a one-time code from the extension; in the
 * other direction, the dashboard sends the extension a code. Each side keeps its own session:
 * sharing one would break, because Supabase refresh tokens are single-use. Signing out stays
 * per side: a side the user signed out of isn't signed back in (HandoffMemory). Silent and
 * best effort: without the extension, or on any error, nothing changes.
 */
export function useExtensionHandoff(db: SupabaseClient | null, session: Session | null | undefined) {
  const done = useRef<string | null>(null); // once per sign-in state

  useEffect(() => {
    if (!db || session === undefined || !EXTENSION_ID) return;
    const state = session?.user.id ?? "signed-out";
    if (done.current === state) return;
    done.current = state;

    const id = EXTENSION_ID;
    const runtime = chromeRuntime();
    (async () => {
      const user = session?.user.id ?? null;
      // Merge into what's stored now, not a copy from before the awaits below: the user may
      // press Sign out meanwhile (rememberSignOut), and that has to stick (§7).
      const remember = (patch: Partial<HandoffMemory>) => {
        const now = readHandoffMemory();
        if (now.signedOut && patch.linkedUser) return; // signed out meanwhile: don't link
        writeHandoffMemory({ ...now, ...patch });
      };
      // Signed in here again after a sign-out: pulling is allowed again.
      if (user && readHandoffMemory().signedOut) remember({ signedOut: false });

      const status = parseStatus(await askExtension({ type: MSG.status }, { id, runtime }));
      // Both sides on the same account (after a pull, or signed in on each side): linked.
      const email = session?.user.email?.toLowerCase();
      if (user && status?.signedIn && email && status.email?.toLowerCase() === email && readHandoffMemory().linkedUser !== user)
        remember({ linkedUser: user });

      const action = handoffAction(user, status, readHandoffMemory());
      if (action === "pull") {
        const code = parseSignInCode(
          await askExtension({ type: MSG.signInCode }, { id, runtime, timeoutMs: CODE_TIMEOUT_MS }),
        );
        if (code) await db.auth.verifyOtp({ email: code.email, token: code.code, type: "email" });
      } else if (action === "push") {
        const code = await mintSignInCode(db);
        const reply = code
          ? await askExtension({ type: MSG.signIn, ...code }, { id, runtime, timeoutMs: CODE_TIMEOUT_MS })
          : null;
        if ((reply as { ok?: unknown } | null)?.ok === true) remember({ linkedUser: user });
      }
    })().catch((e) => console.warn("extension sign-in handoff", e));
  }, [db, session]);
}

/** A one-time sign-in code for the signed-in user, from the `sign-in-code` Edge Function. */
async function mintSignInCode(db: SupabaseClient): Promise<SignInCode | null> {
  const { data, error } = await db.functions.invoke("sign-in-code", { method: "POST" });
  return error ? null : parseSignInCode(data);
}
