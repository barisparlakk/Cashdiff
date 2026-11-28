"use client";

// Ask CashDiff (ElevenLabs voice agent, docs/INTERFACES.md §14), for the one row the shopper
// clicked. Loaded in the browser only (Dashboard imports it with ssr: false). The conversation
// starts when this mounts, right after the click, and ends when it unmounts: End, another row's
// Ask, the row disappearing, a language switch and sign-out all unmount it (the SDK's provider
// also ends a session that's still connecting).
import { useEffect, useRef, useState } from "react";
import { ConversationProvider, useConversation } from "@elevenlabs/react";
import type { Session } from "@supabase/supabase-js";
import type { Item } from "@/lib/items";
import { protectionStatus } from "@/lib/voice";
import type { Lang } from "../i18n-copy";
import type { DashCopy } from "./copy";

type Props = {
  session: Session;
  /** The row's current item, read from the dashboard's live list (so a payout mid-call counts). */
  getItem: () => Item | null;
  product: string | null;
  lang: Lang;
  t: DashCopy;
  onEnd: () => void;
};

export default function AskCashDiff(props: Props) {
  return (
    <ConversationProvider>
      <Conversation {...props} />
    </ConversationProvider>
  );
}

type Problem = "mic" | "unavailable" | "busy" | null;

function Conversation({ session, getItem, product, lang, t, onEnd }: Props) {
  const [problem, setProblem] = useState<Problem>(null);
  const [ended, setEnded] = useState(false); // the call was live and then ended by itself
  const wasLive = useRef(false);
  const latest = useRef<{ getItem: Props["getItem"]; end: () => void }>({ getItem, end: () => {} });
  const conversation = useConversation({
    onError: (message) => {
      console.warn("ask cashdiff:", message);
      setProblem((p) => p ?? "unavailable");
      // Never show "unavailable" while the microphone is still streaming: end the call too.
      latest.current.end();
    },
    onDisconnect: () => {
      // The agent hung up, the 120 s limit hit, or the connection dropped.
      if (wasLive.current) setEnded(true);
    },
  });
  latest.current = { getItem, end: conversation.endSession };
  if (conversation.status === "connected") wasLive.current = true;

  useEffect(() => {
    // Each run has its own `cancelled` flag: React's dev double-run cancels the first run before
    // it asks for a session, and the second run starts the real one.
    let cancelled = false;
    let begun = false;
    (async () => {
      // The microphone first: if it's refused, no session is started at all.
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
      } catch {
        if (!cancelled) setProblem("mic");
        return;
      }
      if (cancelled) return; // closed during the microphone prompt: don't start a session
      const res = await fetch("/api/voice/session", {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}` },
      }).catch(() => null);
      if (cancelled) return;
      if (!res?.ok) {
        setProblem(res?.status === 429 ? "busy" : "unavailable");
        return;
      }
      const { token } = (await res.json()) as { token: string };
      if (cancelled) return;
      begun = true;
      conversation.startSession({
        conversationToken: token,
        connectionType: "webrtc",
        overrides: { agent: { language: lang, firstMessage: t.askFirstMessage(product) } },
        clientTools: {
          // No parameters: always the row the shopper clicked, from data they already loaded.
          // Never throws: a bad value answers "unavailable", and the agent points to the dashboard.
          get_protection_status: () => {
            try {
              return JSON.stringify(protectionStatus(latest.current.getItem(), lang));
            } catch {
              return JSON.stringify(protectionStatus(null, lang));
            }
          },
        },
      });
    })();
    return () => {
      cancelled = true;
      if (begun) latest.current.end();
    };
    // Once per mount: the dashboard remounts this for another row, user or language.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { status, isSpeaking } = conversation;
  const live = status === "connected" && !problem && !ended;
  const text = problem
    ? { mic: t.askMicDenied, unavailable: t.askUnavailable, busy: t.askBusy }[problem]
    : ended
      ? t.askEnded
      : !live
        ? t.askConnecting
        : isSpeaking
          ? t.askSpeaking
          : t.askListening;

  return (
    <div className="ask-panel" role="region" aria-label={t.askTitle}>
      <p className="ask-status" aria-live="polite">
        {live && <span className="ask-mic" aria-hidden="true" />}
        {text}
      </p>
      {live && <p className="ask-hint">{t.askHint}</p>}
      <button type="button" className="btn btn-small btn-quiet" onClick={onEnd}>
        {problem || ended ? t.askClose : t.askEnd}
      </button>
    </div>
  );
}
