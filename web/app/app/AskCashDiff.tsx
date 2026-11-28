"use client";

import { useCallback, useEffect, useRef, type ComponentProps } from "react";
import { ConversationProvider } from "@elevenlabs/react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import CallDialog from "./CallDialog";
import Purchases from "./Purchases";

type Props = ComponentProps<typeof Purchases> & {
  db: SupabaseClient;
  session: Session;
  activeKey: string | null;
  setActiveKey: (key: string | null) => void;
};

export default function AskCashDiff({ db, session, activeKey, setActiveKey, ...props }: Props) {
  const { items, lang, t } = props;
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const selected = items?.find(item => item.key === activeKey && item.status !== "rejected");
  const close = useCallback(() => setActiveKey(null), [setActiveKey]);

  useEffect(() => close, [lang, close]);

  useEffect(() => {
    if (activeKey && !selected) close();
  }, [activeKey, selected, close]);

  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((_event, next) => {
      if (next?.user.id !== session.user.id) close();
    });
    return () => data.subscription.unsubscribe();
  }, [db, session.user.id, close]);

  return (
    <>
      <Purchases {...props} onAsk={setActiveKey} />
      {selected && (
        <ConversationProvider key={selected.key}>
          <CallDialog item={selected} itemsRef={itemsRef} lang={lang} t={t}
            db={db} userId={session.user.id} close={close} />
        </ConversationProvider>
      )}
    </>
  );
}
