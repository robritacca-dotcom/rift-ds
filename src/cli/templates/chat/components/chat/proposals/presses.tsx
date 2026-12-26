'use client';

/**
 * Sends a card's press as the reader's message. The chat takes one message at a
 * time, so a press made while a reply is still arriving waits for it to end, in
 * turn, and never goes unsaid. It sits around the chat rather than in a card, so
 * closing the panel loses nothing.
 */
import { createContext, useCallback, useContext, useEffect, useRef, type ReactNode } from 'react';
import { useChatWidget } from 'rift-ds/chat';

/** `before` runs just as the message goes, as marking a confirmation must. */
type Say = (text: string, before?: () => void) => void;
const SayContext = createContext<Say>(() => {});

export function CardPresses({ children }: { children: ReactNode }) {
  const { send, streaming } = useChatWidget();
  const latest = useRef({ send, streaming });
  const waiting = useRef<{ text: string; before?: () => void }[]>([]);
  const next = useCallback(() => {
    if (latest.current.streaming) return;
    const first = waiting.current.shift();
    if (!first) return;
    first.before?.();
    if (!latest.current.send(first.text)) waiting.current.unshift(first);
  }, []);
  useEffect(() => {
    latest.current = { send, streaming };
    next();
  }, [send, streaming, next]);
  const say = useCallback<Say>(
    (text, before) => {
      waiting.current.push({ text, before });
      next();
    },
    [next]
  );
  return <SayContext.Provider value={say}>{children}</SayContext.Provider>;
}

export const useSay = () => useContext(SayContext);
