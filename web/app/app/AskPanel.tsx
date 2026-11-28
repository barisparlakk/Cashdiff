"use client";

// "Ask CashDiff" (ElevenLabs voice agent, issue #64), for one protection. Loaded in the browser
// only (Dashboard imports it with ssr: false). The conversation starts when the panel mounts,
// right after the shopper's click, and ends when it unmounts: End, sign-out, another row or a
// language switch all unmount it.
import { useEffect, useRef, useState } from "react";
import { ConversationProvider, useConversation } from "@elevenlabs/react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { protectionStatus } from "@/lib/ask";
import { loadItems } from "@/lib/items";
import type { Lang } from "../i18n-copy";
import type { DashCopy } from "./copy";

type Props = { db: SupabaseClient; session: Session; itemKey: string; lang: Lang; t: DashCopy; onEnd: () => void };

export default function AskPanel(props: Props) {
  return (
    <ConversationProvider>
      <Conversation {...props} />
    </ConversationProvider>
  );
}

type Problem = "mic" | "unavailable" | "busy" | null;

function Conversation({ db, session, itemKey, lang, t, onEnd }: Props) {
  const [problem, setProblem] = useState<Problem>(null);
  const conversation = useConversation({
    onError: (message) => {
      console.warn("ask cashdiff:", message);
      setProblem((p) => p ?? "unavailable");
    },
  });
  const started = useRef(false);
  // The latest values, read by the long-lived callbacks below.
  const ctx = useRef({ db, itemKey, conversation });
  ctx.current = { db, itemKey, conversation };

  useEffect(() => {
    if (started.current) return; // React's dev double-run
    started.current = true;
    let cancelled = false;
    (async () => {
      // The microphone first: if it's refused, no session is started at all.
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
      } catch {
        if (!cancelled) setProblem("mic");
        return;
      }
      const res = await fetch("/api/ask/session", {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}` },
      }).catch(() => null);
      if (cancelled) return;
      if (!res?.ok) {
        setProblem(res?.status === 429 ? "busy" : "unavailable");
        return;
      }
      const { signedUrl } = (await res.json()) as { signedUrl: string };
      if (cancelled) return;
      ctx.current.conversation.startSession({
        signedUrl,
        connectionType: "websocket",
        overrides: { agent: { language: lang } },
        clientTools: {
          // Bound to this row: no parameters, always the protection the shopper picked, read
          // fresh under their own session (RLS limits it to their own data).
          get_protection_status: async () => {
            try {
              const items = await loadItems(ctx.current.db);
              const item = items.find((i) => i.key === ctx.current.itemKey) ?? null;
              return JSON.stringify(protectionStatus(item, Date.now()));
            } catch {
              return JSON.stringify(protectionStatus(null, Date.now()));
            }
          },
        },
      });
    })();
    return () => {
      cancelled = true;
      ctx.current.conversation.endSession();
    };
    // Mount once per panel: the parent remounts it for another row, user or language.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { status, isSpeaking } = conversation;
  const live = status === "connected";
  const text = problem
    ? { mic: t.askMicDenied, unavailable: t.askUnavailable, busy: t.askBusy }[problem]
    : !live
      ? t.askConnecting
      : isSpeaking
        ? t.askSpeaking
        : t.askListening;

  return (
    <div className="ask-panel" role="region" aria-label={t.askTitle}>
      <p className="ask-status" aria-live="polite">
        {live && !problem && <span className="ask-mic" aria-hidden="true" />}
        {text}
      </p>
      {live && !problem && <p className="ask-hint">{t.askHint}</p>}
      <button type="button" className="btn btn-small btn-quiet" onClick={onEnd}>
        {problem ? t.askClose : t.askEnd}
      </button>
    </div>
  );
}
