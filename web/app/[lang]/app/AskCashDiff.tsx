"use client";

import { useCallback, useEffect, useRef, useState, type ComponentProps } from "react";
import { ConversationProvider } from "@elevenlabs/react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import CallCard from "./CallCard";
import PhoneIcon from "./PhoneIcon";
import Purchases from "./Purchases";
import "./voice.css";

type Props = ComponentProps<typeof Purchases> & {
  db: SupabaseClient;
  session: Session;
};

/** The purchases plus one floating button that calls the voice agent about all of them. */
export default function AskCashDiff({ db, session, ...props }: Props) {
  const { items, lang, t } = props;
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const wasOpen = useRef(false);
  const close = useCallback(() => setOpen(false), []);

  // Hang-up, Esc, a language switch and sign-out all end the call; unmounting does too.
  useEffect(() => close, [lang, close]);

  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((_event, next) => {
      if (next?.user.id !== session.user.id) close();
    });
    return () => data.subscription.unsubscribe();
  }, [db, session.user.id, close]);

  // Focus goes back to the button once the card collapses.
  useEffect(() => {
    if (wasOpen.current && !open) buttonRef.current?.focus();
    wasOpen.current = open;
  }, [open]);

  return (
    <>
      <Purchases {...props} />
      {items && items.length > 0 && (
        <button ref={buttonRef} type="button" className="vo-fab" hidden={open}
          aria-label={t.voiceCallLabel} onClick={() => setOpen(true)}>
          <PhoneIcon />
        </button>
      )}
      {/* Tied to `open` only, so a refresh of the list never ends the call. */}
      {open && (
        <ConversationProvider>
          <CallCard itemsRef={itemsRef} rate={props.rate} lang={lang} t={t} db={db} userId={session.user.id} close={close} />
        </ConversationProvider>
      )}
    </>
  );
}
