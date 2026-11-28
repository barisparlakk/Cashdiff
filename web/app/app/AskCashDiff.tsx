"use client";

import { useCallback, useEffect, useRef, useState, type ComponentProps } from "react";
import { ConversationProvider, useConversationControls, useConversationStatus } from "@elevenlabs/react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { protectionStatus } from "@/lib/voice";
import Purchases from "./Purchases";

type Props = ComponentProps<typeof Purchases> & {
  db: SupabaseClient;
  session: Session;
  activeKey: string | null;
  setActiveKey: (key: string | null) => void;
};

export default function AskCashDiff(props: Props) {
  return (
    <ConversationProvider>
      <VoicePurchases {...props} />
    </ConversationProvider>
  );
}

function VoicePurchases({ db, session, activeKey, setActiveKey, ...props }: Props) {
  const { items, lang, t } = props;
  const { startSession, endSession } = useConversationControls();
  const { status } = useConversationStatus();
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const itemsRef = useRef(items ?? []);
  const activeKeyRef = useRef<string | null>(null);
  const attemptRef = useRef(0);
  const requestRef = useRef<AbortController | null>(null);
  itemsRef.current = items ?? [];

  const stop = useCallback(() => {
    // Invalidate pending tokens and callbacks before a different row can become active.
    attemptRef.current += 1;
    activeKeyRef.current = null;
    setActiveKey(null);
    requestRef.current?.abort();
    requestRef.current = null;
    try {
      endSession();
    } catch {
      // Ending voice must not interrupt the dashboard.
    }
  }, [endSession, setActiveKey]);

  useEffect(() => {
    return () => stop();
  }, [lang, stop]);

  useEffect(() => {
    if (activeKeyRef.current && !items?.some((i) => i.key === activeKeyRef.current)) stop();
  }, [items, stop]);

  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((_event, next) => {
      if (!next || next.user.id !== session.user.id) stop();
    });
    return () => data.subscription.unsubscribe();
  }, [db, session.user.id, stop]);

  async function ask(key: string) {
    const ending = activeKeyRef.current === key;
    stop();
    if (ending) return;
    const item = itemsRef.current.find((i) => i.key === key);
    if (!item || item.status === "rejected") return;

    activeKeyRef.current = key;
    setActiveKey(key);
    setErrorKey(null);
    const attempt = attemptRef.current;
    const current = () => attemptRef.current === attempt && activeKeyRef.current === key;
    const fail = () => {
      if (!current()) return;
      setErrorKey(key);
      stop();
    };
    const controller = new AbortController();
    requestRef.current = controller;

    try {
      const { data, error } = await db.auth.getSession();
      if (!current()) return;
      if (error || !data.session || data.session.user.id !== session.user.id) {
        fail();
        return;
      }
      const res = await fetch("/api/voice/session", {
        method: "POST",
        headers: { Authorization: `Bearer ${data.session.access_token}` },
        signal: controller.signal,
      });
      if (!current()) return;
      if (!res.ok) {
        fail();
        return;
      }
      const body = await res.json();
      if (!current()) return;
      if (typeof body?.token !== "string" || !body.token) {
        fail();
        return;
      }
      requestRef.current = null;
      startSession({
        conversationToken: body.token,
        overrides: { agent: { language: lang, firstMessage: t.voiceFirstMessage(protectionStatus(item, lang).product) } },
        clientTools: {
          get_protection_status: async () => {
            const latest = itemsRef.current.find((i) => i.key === activeKeyRef.current);
            return JSON.stringify(current() && latest ? protectionStatus(latest, lang) : { error: "not_available" });
          },
        },
        onError: fail,
        onDisconnect: (details) => {
          if (!current()) return;
          if (details.reason === "error") fail();
          else stop();
        },
      });
    } catch {
      fail();
    }
  }

  return (
    <Purchases
      {...props}
      onAsk={ask}
      activeKey={activeKey}
      voiceState={status === "connected" ? "listening" : "connecting"}
      voiceErrorKey={errorKey}
    />
  );
}
