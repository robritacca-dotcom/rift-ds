import { useCallback, useEffect, useRef } from 'react';
import { arrivedAt } from './arrived';
import { OPEN_PAGE_ACTION, SET_CONTROL_ACTION } from './changeCard';
import { useChatWidget } from './context';
import { controlReceipts } from './controlReceipts';
import type { ChatScreenPress } from './screen';

/* A press made while the reply that carried the card still arrives waits for it to end, so no press goes unsaid.
   A press is said once the app has kept it, by when the reply may have ended, so it reads whether one is arriving
   from the ref and never from the render it was pressed in. `did` is what the press already did on the screen
   (a screen receipt's Return or Undo), sent with its words. */
const optionsOf = (id?: string, did?: ChatScreenPress) => (id || did ? { ...(id ? { change: id } : {}), ...(did ? { did } : {}) } : undefined);

/**
 * Says a card's press as the person's message. `id` is the change the card is about (its preview's id), sent with the words. The function it returns takes the words and, for a press that already acted on the screen, what it did (`did`).
 */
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

/* A control asked to hold nothing, however that was said: clearing one that was already clear moves nothing. */
const cleared = (value: string) => value === '' || value === '[]' || value.trim().toLowerCase() === 'none';

/**
 * A card's way to a page, as every one in a chat works: the page opens at
 * once, and once it is the one in front the press is said as the person's
 * message, carrying where it went (`did`), so the reply opens with the
 * receipt of it and no tool opens it twice. One press at a time.
 */
export function useGoTo() {
  const { act } = useChatWidget();
  const say = useSay();
  const going = useRef(false);
  return useCallback(
    async (to: { path: string; /** Controls of that page to set once it is in front, so it shows what the press was about: the records a change touched. */ controls?: readonly { control: string; value: string }[] }, words: string) => {
      if (going.current) return;
      going.current = true;
      try {
        const here = `${window.location.pathname}${window.location.search}`;
        const there = here.split(/[?#]/)[0] === to.path.split(/[?#]/)[0];
        const id = act({ name: OPEN_PAGE_ACTION, input: { path: to.path } });
        await arrivedAt(to.path);
        const sets = (to.controls ?? []).map((one) => ({ ...one, done: controlReceipts.get(act({ name: SET_CONTROL_ACTION, input: { control: one.control, value: one.value } })) }));
        /* Already on that page, nothing was opened: what the press did is what it set there, said as one view, so the reply's receipt has its one Undo. */
        const moved = sets.flatMap((one) => (one.done?.ok && one.done.before !== one.value && !(cleared(one.done.before) && cleared(one.value)) ? [{ control: one.control, value: one.value, before: one.done.before, done: one.done }] : []));
        if (there && moved.length) {
          const view = globalThis.crypto.randomUUID();
          moved.forEach((one, index) => controlReceipts.set(`${view}:${index}`, one.done));
          say(words, { id: view, controls: moved.map(({ control, value, before }) => ({ control, value, before })) });
        } else say(words, { id, open: to.path, from: here });
      } finally {
        going.current = false;
      }
    },
    [act, say]
  );
}
