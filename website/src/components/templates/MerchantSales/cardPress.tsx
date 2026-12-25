"use client";

/**
 * Every press on a chat card is something the reader said (design.md, "The action
 * cycle", step 1): the page does it, the press goes as their own message, and the
 * reply to it opens with what moved, from and to. `CardAction` is the one button a
 * card's foot holds, so there is no way to draw one that skips it, and
 * scripts/validate-demo-reach.mjs refuses any other. A card's Confirm, Don't allow
 * and Undo say theirs through `useSay`.
 */

import React from "react";
import { useChatWidget } from "rift-ds/chat";
import { Button, type ButtonProps } from "rift-ds/components/Button/Button";

/** What a press did, for its reply: `did` tells the model, as a fact about the reader, and `card` opens the reply. */
export type Pressed = { did: string; card?: { kind: string; data: unknown } };

/** What the last press did, held until the message it sends goes, and told once. */
export function createPressSlot() {
  let did: string | null = null;
  return {
    put: (next: string) => {
      did = next;
    },
    take: () => {
      const last = did;
      did = null;
      return last;
    },
  };
}

type Presses = { say: (text: string) => void; speak: (text: string, done: Pressed) => void };
const PressContext = React.createContext<Presses | null>(null);

/**
 * Holds the message of a press made while a reply is still arriving until it ends:
 * the chat takes one at a time, and a press must never go unsaid. It sits around the
 * chat rather than in a card, so a panel closed by the press loses nothing.
 */
export function CardPresses({ stage, children }: { stage: (done: Pressed) => void; children: React.ReactNode }) {
  const { send, streaming } = useChatWidget();
  const latest = React.useRef({ send, streaming, stage });
  const queued = React.useRef<{ text: string; done?: Pressed }[]>([]);
  const next = React.useCallback(() => {
    if (latest.current.streaming) return;
    const first = queued.current.shift();
    if (!first) return;
    if (first.done) latest.current.stage(first.done);
    if (!latest.current.send(first.text)) queued.current.unshift(first);
  }, []);
  React.useEffect(() => {
    latest.current = { send, streaming, stage };
    if (!streaming) next();
  }, [send, streaming, stage, next]);
  const presses = React.useMemo<Presses>(
    () => ({
      say: (text) => (queued.current.push({ text }), next()),
      speak: (text, done) => (queued.current.push({ text, done }), next()),
    }),
    [next],
  );
  return <PressContext.Provider value={presses}>{children}</PressContext.Provider>;
}

const UNSAID: Presses = { say: () => {}, speak: () => {} };

/** Sends a card's press as the reader's message. */
export const useSay = () => (React.useContext(PressContext) ?? UNSAID).say;

/** Sends a press made off the chat's cards, such as a change opened in the chat from a list, as the reader's message with what it was about. */
export const useSpeak = () => (React.useContext(PressContext) ?? UNSAID).speak;

export interface CardActionProps extends Pick<ButtonProps, "label" | "iconLeft" | "variant"> {
  /** The press in the reader's own words, sent as their message: "Take me back to Orders". */
  says: string;
  /** Does it, and answers with what it did once that is on screen. */
  press: () => Pressed | Promise<Pressed>;
}

/** A button on a chat card. */
export function CardAction({ says, press, variant = "secondary", ...button }: CardActionProps) {
  const { speak } = React.useContext(PressContext) ?? UNSAID;
  const busy = React.useRef(false);
  const onClick = async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      speak(says, await press());
    } finally {
      busy.current = false;
    }
  };
  return <Button {...button} variant={variant} tone={variant === "primary" ? "default" : "neutral"} /* density: compact by design, an action on a chat card */ size="compact" onClick={() => void onClick()} />;
}

/* Long enough for a page already fetched; past it the message goes anyway, and says where they were taken. */
const ARRIVES_WITHIN_MS = 1500;
const LOOK_AGAIN_MS = 40;

/** Waits for the page at this path to be the one in front, so a message sent after it speaks of that page. */
export async function arrivedAt(path: string) {
  const to = path.split("#")[0];
  const wait = () => new Promise((resolve) => setTimeout(resolve, LOOK_AGAIN_MS));
  for (let waited = 0; window.location.pathname !== to && waited < ARRIVES_WITHIN_MS; waited += LOOK_AGAIN_MS) await wait();
  /* Its parts report themselves as they mount. */
  await wait();
}
