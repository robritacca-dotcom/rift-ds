import { useEffect, useRef } from 'react';
import { useChatWidget } from './context';

/* A press made while the reply that carried the card still arrives waits for it to end, so no press goes unsaid.
   A press is said once the app has kept it, by when the reply may have ended, so it reads whether one is arriving
   from the ref and never from the render it was pressed in. */
export function useSay(id?: string) {
  const { send, streaming } = useChatWidget();
  const arriving = useRef(streaming);
  const queued = useRef<string | null>(null);
  useEffect(() => {
    arriving.current = streaming;
    if (streaming || queued.current === null) return;
    const text = queued.current;
    queued.current = null;
    send(text, id ? { change: id } : undefined);
  }, [streaming, send, id]);
  return (text: string) => {
    if (arriving.current || !send(text, id ? { change: id } : undefined)) queued.current = text;
  };
}
