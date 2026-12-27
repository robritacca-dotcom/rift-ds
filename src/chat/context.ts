'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { ChatPlacement, ChatSide } from './placement';
import type { ThreadsState } from './threads';
import type { ChatArtifact, ChatFeedbackVerdict } from './types';
import type { ChatState } from './useChat';

/** Panel is the docked rail; full is the viewport takeover. */
export type ChatView = 'panel' | 'full';

/**
 * Draws a `card` event's data as a React node. Keyed by the card's `kind`;
 * a kind with no renderer draws nothing.
 */
export type ChatCardRenderers = Record<string, (data: unknown) => ReactNode>;

/**
 * Draws an artifact's preview as a React node, keyed by the artifact's
 * `kind`. A kind with no renderer falls back to the built-in frames.
 */
export type ChatArtifactRenderers = Record<string, (artifact: ChatArtifact) => ReactNode>;

/**
 * Whether the widget rendering this subtree seats the artifact panel (its
 * `artifacts` prop). With no seat an artifact has nowhere to open, so the
 * thread draws no tile for it: the feature is whole or it is absent.
 */
export const ArtifactSeatContext = createContext(false);

/** How the widget renders a link the model wrote. */
export type ChatLinkRenderer = (props: {
  href: string;
  children: ReactNode;
  /** Call on navigation: closes the panel when it covers the page. */
  onNavigate: () => void;
}) => ReactNode;

/** Sends a thumbs verdict somewhere. */
export type FeedbackSink = (exchangeId: string, verdict: ChatFeedbackVerdict) => Promise<void>;

export interface ChatWidgetContextValue extends ChatState {
  /** The visitor's explicit model pick (a wire value), null while following the server's default. */
  chosenModel: string | null;
  /** Records an explicit pick; it rides on every send until changed or cleared by a lock. */
  setChosenModel: (value: string | null) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  toggleOpen: () => void;
  /** Where the panel is in its lifecycle: `closing` is the exit beat after a close, during which the launcher keeps the panel rendered so its exit animation is seen. Everything behavioural keys on `open`; only presence reads this. */
  panelPhase: 'open' | 'closing' | 'closed';
  /** Which starters key has played its staged reveal, so a reopen shows the set standing rather than generating again. */
  starterRevealKey: string | null;
  setStarterRevealKey: (key: string | null) => void;
  /** The draw for the starter pools: rolled once per load and again by reset(). */
  starterSeed: number;
  /** The turn whose follow-ups landed most recently in this open session, or null. Its row plays the entrance. */
  freshFollowupsId: string | null;
  /** The cards waiting on the reader's Confirm, by card key, each with the id of the turn it stands in. The one record the reply's status line and `useChatAgentState` both read. Written through `setAwaiting`, usually by `useTurnAwaiting`. */
  awaiting: ReadonlyMap<string, string>;
  /** Record that the card under `key` waits on the reader in the turn `turnId`, or, given `null`, that it no longer does. */
  setAwaiting: (key: string, turnId: string | null) => void;
  view: ChatView;
  setView: (view: ChatView) => void;
  /** The panel's seat: a dock edge or floating. Provider-lifetime, so a reload returns to the host's default. */
  placement: ChatPlacement;
  setPlacement: (placement: ChatPlacement) => void;
  /** The seats the panel may take (ChatProvider's `placements`), which the position menu offers. */
  placements: ChatPlacement[];
  /** The dock edge, remembered while floating, so the card has an edge to return to and to overlay from. */
  side: ChatSide;
  /** Popped out of the dock: a non-modal card the visitor moves and sizes. */
  floating: boolean;
  draft: string;
  setDraft: (draft: string) => void;
  /** The element to restore focus to when the panel closes. */
  returnFocusRef: React.MutableRefObject<HTMLElement | null>;
  /** The thread lifecycle behind the built-in threads and tabs. */
  threads: ThreadsState;
  renderers: ChatCardRenderers;
  /** The artifact on stage in the artifact panel, or null while it is closed. */
  artifact: ChatArtifact | null;
  /** Puts an artifact on stage. The widget seats the panel; this only says which. */
  openArtifact: (artifact: ChatArtifact) => void;
  closeArtifact: () => void;
  artifactRenderers: ChatArtifactRenderers;
  renderLink: ChatLinkRenderer;
  isInternalHref: (href: string) => boolean;
  /** Whether the chat sends what the reader points at (a ReaderFocusProvider is above and `followReader` is on), so the composer's note names it. */
  followsReader: boolean;
  /** Record and send a thumbs verdict; null when feedback is off. */
  submitFeedback: ((turnId: string, exchangeId: string, verdict: ChatFeedbackVerdict) => void) | null;
}

export const ChatWidgetContext = createContext<ChatWidgetContextValue | null>(null);

/** The chat's state and actions, for anything rendered inside `ChatProvider`. */
export function useChatWidget(): ChatWidgetContextValue {
  const context = useContext(ChatWidgetContext);
  if (!context) {
    throw new Error('useChatWidget must be used inside a ChatProvider');
  }
  return context;
}

/* Model output is untrusted, so an href becomes a link only when it is a
   same-site path: lowercase slug segments, optionally rooted at "/".
   Anything else (external hosts, protocols, fragments) renders as plain
   text. A hallucinated-but-clean path is inert: it lands on the host's 404. */
const INTERNAL_PATH = /^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+){0,3})?$/;
export const isInternalPath = (href: string) => INTERNAL_PATH.test(href);

/* A page for the app's own router to open (the open-page action): any path of
   this site, with the query and capitals a record's place can carry
   (/accounts/transactions?beside=transactions%3AT-12), which an answer's link
   never needs. One leading slash and no backslash, so it can name no other
   host, and nothing a path is not written in. */
const SITE_PATH = /^\/(?!\/)[A-Za-z0-9\-._~%!$&'()*+,;=:@/?#[\]]*$/;
export const isSitePath = (path: string) => path.length <= 400 && SITE_PATH.test(path);

/** A sink that posts a verdict to an endpoint speaking the feedback protocol (`createFeedbackHandler`). */
export function createFeedbackPoster(endpoint = '/api/chat/feedback'): FeedbackSink {
  return async (id, verdict) => {
    await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, verdict }),
    });
  };
}
