"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { useConversationControls, useConversationMode, useConversationStatus } from "@elevenlabs/react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Item } from "@/lib/items";
import { formatCallTime, orbScale } from "@/lib/call";
import { protectionStatus } from "@/lib/voice";
import type { Lang } from "../i18n-copy";
import Wordmark from "../Wordmark";
import type { DashCopy } from "./copy";
import PhoneIcon from "./PhoneIcon";

type Props = {
  item: Item;
  itemsRef: RefObject<Item[] | null>;
  lang: Lang;
  t: DashCopy;
  db: SupabaseClient;
  userId: string;
  close: () => void;
};

export default function CallDialog({ item, itemsRef, lang, t, db, userId, close }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const orbRef = useRef<HTMLDivElement>(null);
  const { startSession, endSession, getInputVolume, getOutputVolume } = useConversationControls();
  const { status } = useConversationStatus();
  const { isSpeaking } = useConversationMode();
  const [result, setResult] = useState<"error" | "mic" | "ended" | null>(null);
  const [connectedAt, setConnectedAt] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(0);
  const connected = status === "connected" && !result;
  const key = item.key;

  useLayoutEffect(() => {
    const dialog = dialogRef.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const latestItem = () => itemsRef.current?.find(row => row.key === key);
    function finish(outcome: "error" | "mic" | "ended") {
      if (signal.aborted) return;
      controller.abort();
      setResult(outcome);
      endSession();
    }

    async function connect() {
      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        } catch (e) {
          // Only a refusal says "blocked": no microphone, one in use or an insecure page is "unavailable".
          const refused = e instanceof DOMException && (e.name === "NotAllowedError" || e.name === "SecurityError");
          return finish(refused ? "mic" : "error");
        }
        stream.getTracks().forEach(track => track.stop());
        if (signal.aborted) return;
        const { data, error } = await db.auth.getSession();
        if (signal.aborted) return;
        if (error || data.session?.user.id !== userId) return finish("error");
        const response = await fetch("/api/voice/session", {
          method: "POST",
          headers: { Authorization: `Bearer ${data.session.access_token}` },
          signal,
        });
        if (!response.ok) return finish("error");
        const { token } = await response.json();
        if (signal.aborted) return;
        const latest = latestItem();
        if (!latest || typeof token !== "string" || !token) return finish("error");
        startSession({
          conversationToken: token,
          overrides: { agent: { language: lang, firstMessage: t.voiceFirstMessage(protectionStatus(latest, lang).product) } },
          clientTools: {
            get_protection_status: async () => {
              const row = latestItem();
              return JSON.stringify(!signal.aborted && row ? protectionStatus(row, lang) : { error: "not_available" });
            },
          },
          onConnect: () => { if (!signal.aborted) setConnectedAt(performance.now()); },
          onDisconnect: details => finish(details.reason === "error" ? "error" : "ended"),
          onError: () => finish("error"),
        });
      } catch {
        finish("error");
      }
    }

    // Let the permission hint paint before the browser asks for microphone access.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(connect);
    });
    return () => {
      cancelAnimationFrame(frame);
      controller.abort();
      endSession();
    };
  }, [db, userId, key, itemsRef, lang, t, startSession, endSession]);

  useEffect(() => {
    if (result !== "ended") return;
    const timeout = setTimeout(close, 1500);
    return () => clearTimeout(timeout);
  }, [result, close]);

  useEffect(() => {
    if (connectedAt === null || result) return;
    const timer = setInterval(() => setSeconds(Math.floor((performance.now() - connectedAt) / 1000)), 250);
    return () => clearInterval(timer);
  }, [connectedAt, result]);

  useEffect(() => {
    if (!connected) return;
    const orb = orbRef.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    function animate() {
      const volume = isSpeaking ? getOutputVolume() : getInputVolume();
      orb.style.transform = `scale(${orbScale(volume, isSpeaking)})`;
      frame = requestAnimationFrame(animate);
    }
    function update() {
      cancelAnimationFrame(frame);
      orb.style.removeProperty("transform");
      if (!motion.matches) animate();
    }
    update();
    motion.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(frame);
      orb.style.removeProperty("transform");
      motion.removeEventListener("change", update);
    };
  }, [connected, isSpeaking, getInputVolume, getOutputVolume]);

  const statusText = result === "mic" ? t.voiceMicBlocked : result === "error" ? t.voiceUnavailable : result === "ended" ? t.voiceEnded
    : !connected ? t.voiceConnecting : isSpeaking ? t.voiceSpeaking : t.voiceListening;

  return (
    <dialog ref={dialogRef} className="voice-dialog" role="dialog" aria-modal="true" aria-labelledby="call-product"
      onCancel={event => { event.preventDefault(); close(); }}
      onKeyDown={event => {
        // The call action is the dialog's only tab stop.
        if (event.key === "Tab") event.preventDefault();
      }}>
      <Wordmark />
      <h2 id="call-product">{protectionStatus(item, lang).product}</h2>
      <div className="voice-orb" data-speaking={connected && isSpeaking} ref={orbRef} aria-hidden="true" />
      <p role="status">{statusText}</p>
      {!connected && !result && <p className="voice-hint">{t.voiceMicHint}</p>}
      {connectedAt !== null && <time className="voice-time">{formatCallTime(seconds)}</time>}
      <button autoFocus type="button" className="btn voice-button voice-end" onClick={close}>
        <PhoneIcon hangUp />
        {result ? t.voiceClose : t.voiceEnd}
      </button>
    </dialog>
  );
}
