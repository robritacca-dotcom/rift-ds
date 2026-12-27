import { useEffect, useRef } from 'react';
import { useChatWidget } from './context';
import type { ChatScreenPress } from './screen';

/* A press made while the reply that carried the card still arrives waits for it to end, so no press goes unsaid.
   A press is said once the app has kept it, by when the reply may have ended, so it reads whether one is arriving
   from the ref and never from the render it was pressed in. `did` is what the press already did on the screen
   (a screen receipt's Return or Undo), sent with its words. */
const optionsOf = (id?: string, did?: ChatScreenPress) => (id || did ? { ...(id ? { change: id } : {}), ...(did ? { did } : {}) } : undefined);

export function useSay(id?: string) {
  const { send, streaming } = useChatWidget();
  const arriving = useRef(streaming);
  const queued = useRef<{ text: string; did?: ChatScreenPress } | null>(null);
  useEffect(() => {
    arriving.current = streaming;
    if (streaming || queued.current === null) return;
    const { text, did } = queued.current;
    queued.current = null;
    send(text, optionsOf(id, did));
  }, [streaming, send, id]);
  return (text: string, did?: ChatScreenPress) => {
    if (arriving.current || !send(text, optionsOf(id, did))) queued.current = { text, did };
  };
}
