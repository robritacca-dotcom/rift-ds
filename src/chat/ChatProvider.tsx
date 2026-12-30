'use client';

import { readerFocusForRequest } from './readerFocusContext';
import { ReaderFocusContext } from './useReaderFocus';
import { useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { MOTION_EXIT_SYNC_MS } from '../tokens/motion';
import {
  ChatWidgetContext,
  createFeedbackPoster,
  isInternalPath,
  isSitePath,
  type ChatArtifactRenderers,
  type ChatCardRenderers,
  type ChatLinkRenderer,
  type ChatView,
  type ChatWidgetContextValue,
  type FeedbackSink,
} from './context';
import {
  DEFAULT_FALLBACK_FOLLOWUPS,
  createFollowupsFetcher,
  followupTarget,
  pickFallbackFollowups,
  type FollowupsSource,
} from './followups';
import type { ChatPlacement, ChatSide } from './placement';
import { useThreads, type ThreadsOptions } from './threads';
import { createFetchTransport } from './transport';
import { keepFittingSuggestions } from './suggestions';
import type { ChatArtifact, ChatFeedbackVerdict, ChatPageAction, ChatTransport } from './types';
import { warnOnce } from '../behaviors/devWarning';
import { DEFAULT_PLACEHOLDER_COPY, useChat, type ChatPlaceholderCopy } from './useChat';
import { useLinkComponent } from '../behaviors/LinkProvider';
import { OPEN_PAGE_ACTION, SET_CONTROL_ACTION, type AppChangeCardCopy } from './changeCard';
import { appRenderers } from './deferredAppChange';
import { controlReceipts } from './controlReceipts';
import { useAppControl, useAppControls } from '../behaviors/AppControls';

/* The default answer link renders through the app's router when a
   LinkProvider sets one, the same link the library's own components use,
   so a provider set once covers the chat too. A component, so it can read
   the provider; the renderer itself is a plain function. */
function DefaultChatLink({ href, children, onNavigate }: Parameters<ChatLinkRenderer>[0]) {
  const Link = useLinkComponent();
  return (
    // The hook returns a stable reference from context (or 'a'), never a
    // component created here, which is what the rule guards against.
    // eslint-disable-next-line react-hooks/static-components
    <Link href={href} onClick={onNavigate}>
      {children}
    </Link>
  );
}

/* Opens a page the way a link on it would, by pressing one: the app's own router takes it, so the chat and the page's state stay, with no navigate function to hand over. */
function PageOpener({ path }: { path: string }) {
  const Link = useLinkComponent();
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => link.current?.click(), []);
  return (
    // eslint-disable-next-line react-hooks/static-components
    <Link ref={link} href={path} hidden tabIndex={-1} aria-hidden="true" />
  );
}

const defaultRenderLink: ChatLinkRenderer = (props) => <DefaultChatLink {...props} />;

/* The page's starter draw, read once in the browser; the server's is a constant. */
let pageSeed: number | undefined;
const readPageSeed = () => (pageSeed ??= Math.random());
const serverSeed = () => 0;
const subscribeNothing = () => () => {};

export interface ChatProviderProps {
  /**
   * Where the conversation goes. Defaults to the fetch transport against
   * `endpoint`, carrying the visitor's model pick. A script from
   * `scriptChat()` runs the widget with no backend at all.
   */
  transport?: ChatTransport;
  /**
   * Wraps the default transport instead of replacing it: handed the fetch
   * transport, which carries the reader's model pick and `getContext`, it
   * returns the transport the chat uses, so a host can add to the stream (a
   * card the reply opens with, a log) and keep that wiring. Pass a stable
   * function, declared outside the component or memoised, that reads what it
   * needs when it runs rather than from render. Ignored with a `transport`.
   */
  wrapTransport?: (base: ChatTransport) => ChatTransport;
  /**
   * What the page does when a reply sends an `action` event, by the action's
   * `name`: go to a page, set a table's view, open a tab. Each runs once, as
   * the event arrives, never again on a redraw. The input came from the model,
   * so a handler checks it before acting on it. A name with no handler is
   * ignored, with a warning in development.
   */
  pageActions?: Record<string, (input: unknown, action: ChatPageAction) => void>;
  /** The endpoint the default transport posts to. */
  endpoint?: string;
  /**
   * What the default transport sends as the request's context, read at each
   * send: the page by default (`window.location.pathname`). A host whose chat
   * follows more than the page (a highlight, a selection) returns its own
   * string, which its handler's `sanitiseContext` checks. Pass a stable
   * function (one that reads the latest state itself), since a new one makes
   * a new transport. A `transport` carries its own; the follow-ups still
   * read this one. While the widget's `context` is set, each message keeps
   * the value read at its send, for the handler's `messageContext`.
   */
  getContext?: () => string | null;
  /**
   * Send the controls on the reader's screen with each message, so the
   * assistant of a handler given an `app` or a `screen` can set any of them: a table's
   * filters, the look, a panel. They are the ones registered under an
   * `AppControlsProvider`; with none there is nothing to send. They go with
   * the default transport only: a host that passes its own `transport`
   * sends what it chooses. A handler with neither ignores them. Defaults to
   * true; a host that sends them in its own `getContext` turns it off.
   */
  sendControls?: boolean;
  /**
   * Under a ReaderFocusProvider, send what the reader points at (ticked rows, a
   * highlight, the open record) with each request and name it on the composer.
   * On by default; turn it off for a host that words and sends the focus
   * itself. A `transport` of the host's own carries none.
   */
  followReader?: boolean;
  /** The seat the panel opens in. */
  defaultPlacement?: ChatPlacement;
  /** The seats the panel may take, which the position menu offers in the roster's order; a panel in a seat left out moves to the first seat in this list. Empty or left out, all three. */
  placements?: ChatPlacement[];
  /**
   * Where follow-up questions come from after an answer commits: a source
   * function, an endpoint for the built-in fetcher, or `false` for none:
   * with `false` no chips show under an answer at all, not even the written
   * `fallbackFollowups`. Defaults to the fetcher against `/api/chat/followups`.
   */
  followups?: FollowupsSource | string | false;
  /** The written questions offered when the source returns none or fails. Unused when `followups` is `false`. */
  fallbackFollowups?: readonly string[];
  /**
   * Where a thumbs verdict goes: a sink function, an endpoint for the
   * built-in poster, or `false` to hide the thumbs. Defaults to the poster
   * against `/api/chat/feedback`. Thumbs only ever show on a turn the
   * server logged (one with an exchange id).
   */
  feedback?: FeedbackSink | string | false;
  /** Draws `card` events by kind. */
  renderers?: ChatCardRenderers;
  /** Replacement words for the cards an app's changes are drawn on (rift-ds/app), merged over the English defaults. Pass a stable object. */
  changeCopy?: Partial<AppChangeCardCopy>;
  /** Draws an artifact's preview by kind, for artifacts that are live React content rather than a document or a URL. */
  artifactRenderers?: ChatArtifactRenderers;
  /**
   * Renders a same-site link in an answer. The default renders through the
   * nearest LinkProvider's link component, else a plain anchor; passing
   * this wins over both.
   */
  renderLink?: ChatLinkRenderer;
  /** Which hrefs in an answer become links. Everything else renders as text. */
  isInternalHref?: (href: string) => boolean;
  /** Seeds the thread lifecycle behind the `threads` and `tabs` slots. */
  threads?: ThreadsOptions;
  /** Replacement copy for the words the hook writes itself, merged over the English defaults: the status line of a reply that has not started ("Thinking") and the placeholder replies for an empty, stopped or failed turn. */
  placeholders?: Partial<ChatPlaceholderCopy>;
  children: ReactNode;
}

/**
 * The chat's whole client state. Mount it once, high in the tree: a root
 * layout never remounts on client-side navigation, so the transcript, a
 * stream in flight, the half-typed draft and the open state survive
 * clicking between pages for free. A hard reload starts clean by design:
 * no storage, no persistence.
 */
export function ChatProvider({
  transport,
  wrapTransport,
  pageActions,
  endpoint = '/api/chat',
  getContext,
  sendControls = true,
  followReader = true,
  defaultPlacement = 'right',
  placements: placementsProp,
  followups = '/api/chat/followups',
  fallbackFollowups = DEFAULT_FALLBACK_FOLLOWUPS,
  feedback = '/api/chat/feedback',
  renderers,
  changeCopy,
  artifactRenderers,
  renderLink = defaultRenderLink,
  isInternalHref = isInternalPath,
  threads: threadsOptions,
  placeholders,
  children,
}: ChatProviderProps) {
  /* The visitor's explicit model pick. Null means "follow the server's
     default", which is a different fact from having picked the model that
     happens to be the default: a budget tier can move the default under a
     visitor who never chose, but never under one who did. The default
     transport closes over the current value, so a pick re-creates it and
     rides on the next send; a stream already in flight keeps the model it
     started on. */
  const [chosenModel, setChosenModel] = useState<string | null>(null);

  const readerFocus = useContext(ReaderFocusContext);
  const follows = followReader && !transport ? readerFocus : null;
  /* The controls on screen, read when a message goes and set when the assistant asks. */
  const appControls = useAppControls();
  const fallbackTransport = useMemo(
    () =>
      createFetchTransport(endpoint, {
        getModel: () => chosenModel,
        getContext,
        getFocus: follows ? () => readerFocusForRequest(follows.read()) : undefined,
        getControls: sendControls && appControls ? () => appControls.list().map(({ id, label, does, accepts, value, settable, values }) => ({ id, label, does, accepts, value, settable, values })) : undefined,
      }),
    [endpoint, chosenModel, getContext, follows, sendControls, appControls]
  );
  const placeholderCopy = useMemo(
    () => ({ ...DEFAULT_PLACEHOLDER_COPY, ...placeholders }),
    [placeholders]
  );
  const wrappedTransport = useMemo(
    () => (wrapTransport ? wrapTransport(fallbackTransport) : fallbackTransport),
    [wrapTransport, fallbackTransport]
  );
  const [opening, setOpening] = useState<{ id: string; path: string } | null>(null);
  /* A page opened from a chat that covers the page would open unseen, so a full chat steps down to its panel first. Set below, where the view is held. */
  const leaveFull = useRef<() => void>(() => {});
  const runPageAction = useCallback(
    (action: ChatPageAction) => {
      const handler = pageActions?.[action.name];
      if (action.name === OPEN_PAGE_ACTION) leaveFull.current();
      if (!handler && action.name === OPEN_PAGE_ACTION) {
        const path = (action.input as { path?: unknown } | null)?.path;
        /* A page of this site and nothing else: the path came over the network. */
        if (typeof path === 'string' && isSitePath(path)) setOpening({ id: action.id, path });
        return;
      }
      if (!handler && action.name === SET_CONTROL_ACTION) {
        /* The control's own registration checks the value and applies it, as a press on it would. */
        const { control, value } = (action.input ?? {}) as { control?: unknown; value?: unknown };
        if (typeof control === 'string' && typeof value === 'string') controlReceipts.set(action.id, appControls ? appControls.set(control, value) : { ok: false, problem: 'This page has no controls to set.' });
        return;
      }
      if (!handler) {
        warnOnce(`ChatProvider: no pageActions handler named "${action.name}", so the action was ignored.`);
        return;
      }
      handler(action.input, action);
    },
    [pageActions, appControls]
  );
  const chat = useChat(transport ?? wrappedTransport, placeholderCopy, runPageAction);
  const act = useCallback<ChatWidgetContextValue['act']>(
    (action) => {
      const id = action.id ?? crypto.randomUUID();
      runPageAction({ ...action, id, pressed: true });
      return id;
    },
    [runPageAction]
  );
  const threads = useThreads(chat, threadsOptions);

  /* Follow-up chips for the answer that just landed. Fired here rather than
     from the turn's own component so it happens once per answer, whether or
     not anything is rendering it: the panel can be closed, or the turn
     scrolled far above the fold, and the chips are still there when the
     visitor arrives. Turn ids are minted in sequence and never reused, so
     the set of ids already asked about is all the bookkeeping this needs. */
  const followupsSource = useMemo<FollowupsSource | null>(() => {
    if (followups === false) return null;
    return typeof followups === 'string' ? createFollowupsFetcher(followups) : followups;
  }, [followups]);
  const { setTurnFollowups } = chat;
  const target = useMemo(() => followupTarget(chat.turns), [chat.turns]);
  const askedRef = useRef<Set<string>>(new Set());
  /* The host's context, read when the follow-ups are asked for and never a reason to ask again. */
  const getContextRef = useRef(getContext);
  useEffect(() => {
    getContextRef.current = getContext;
  }, [getContext]);
  const [freshFollowupsId, setFreshFollowupsId] = useState<string | null>(null);

  /* The cards waiting on the reader, kept here rather than in the turn that
     draws them so the status line and the opener's state read one record. */
  const [awaiting, setAwaitingMap] = useState<ReadonlyMap<string, string>>(() => new Map());
  const setAwaiting = useCallback((key: string, turnId: string | null) => {
    setAwaitingMap((current) => {
      if ((current.get(key) ?? null) === turnId) return current;
      const next = new Map(current);
      if (turnId === null) next.delete(key);
      else next.set(key, turnId);
      return next;
    });
  }, []);

  useEffect(() => {
    if (!target || askedRef.current.has(target.id)) return;
    askedRef.current.add(target.id);
    const offer = (suggestions: string[]) => {
      // An empty result substitutes the written fallbacks: the pending row
      // promised chips, and a shimmer that resolves to nothing reads as broken.
      const offered =
        suggestions.length > 0
          ? suggestions
          : pickFallbackFollowups(
              keepFittingSuggestions(fallbackFollowups, (label) => label, 'ChatProvider fallbackFollowups'),
              target.id,
              target.question
            );
      setTurnFollowups(target.id, offered);
      setFreshFollowupsId(target.id);
    };
    if (!followupsSource) {
      // `followups={false}` means no chips at all, written fallbacks included.
      // The empty set still lands on the turn, which settles the pending row
      // rather than leaving it shimmering.
      setTurnFollowups(target.id, []);
      return;
    }
    // A write to a turn that has since been cleared by a new chat is a
    // no-op, so there is nothing here to abort or guard.
    /* Read now, not at the send: a highlight still held keeps the chips on it, and one cleared lets them go. */
    void followupsSource(target.question, target.answer, AbortSignal.timeout(10_000), getContextRef.current?.() ?? null)
      .catch(() => [] as string[])
      .then(offer);
  }, [target, setTurnFollowups, followupsSource, fallbackFollowups]);

  const feedbackSink = useMemo<FeedbackSink | null>(() => {
    if (feedback === false) return null;
    return typeof feedback === 'string' ? createFeedbackPoster(feedback) : feedback;
  }, [feedback]);
  const { setTurnFeedback } = chat;
  const submitFeedback = useMemo(
    () =>
      feedbackSink
        ? (turnId: string, exchangeId: string, verdict: ChatFeedbackVerdict) => {
            // Optimistic on purpose: the verdict is the visitor's fact, so it
            // shows immediately; a write the network loses is worth less than
            // a spinner.
            setTurnFeedback(turnId, verdict);
            void feedbackSink(exchangeId, verdict).catch(() => {});
          }
        : null,
    [feedbackSink, setTurnFeedback]
  );

  /* The starters' staged-reveal memory, provider-lifetime by design. */
  const [starterRevealKey, setStarterRevealKey] = useState<string | null>(null);

  /* The starter pools' draw. Provider-lifetime, so client-side navigation
     and re-renders never reshuffle chips the visitor is reading; a hard
     reload rolls it fresh. Read from the browser only, never in a prerender: a prerender
     rejects a random read itself (Next's cacheComponents fails the build on
     it), and the starters only draw inside the open panel, which cannot open
     before mount, so nobody sees the constant. */
  const pageSeed = useSyncExternalStore(subscribeNothing, readPageSeed, serverSeed);
  const [rolledSeed, setStarterSeed] = useState<number | null>(null);
  const starterSeed = rolledSeed ?? pageSeed;

  /* The artifact on stage. Provider-lifetime like the transcript it came
     from, so it survives the panel closing and reopening around it. */
  const [artifact, setArtifact] = useState<ChatArtifact | null>(null);
  const openArtifact = useCallback((next: ChatArtifact) => setArtifact(next), []);
  const closeArtifact = useCallback(() => setArtifact(null), []);
  /* An artifact belongs to the conversation that made it. Every road back to
     an empty thread (New chat, another thread, a deleted one) takes it off
     stage; adjusted during render so the panel never paints over a welcome
     screen. */
  if (artifact && chat.turns.length === 0 && !chat.live) setArtifact(null);

  /* New chat re-rolls the draw and forgets the staged reveal, so the welcome
     screen replays its short generation beat over a different set. It also
     closes the artifact: the conversation that made it is gone. */
  const { reset: resetChat } = chat;
  const reset = useCallback(() => {
    resetChat();
    setArtifact(null);
    setStarterSeed(Math.random());
    setStarterRevealKey(null);
  }, [resetChat]);

  const [open, setOpenState] = useState(false);
  /* The panel's presence, one beat behind `open` on the way out: closing
     holds the node on screen for MOTION_EXIT_SYNC_MS so the exit animation
     plays before the unmount. Reopening mid-exit cancels the timer. */
  const [panelPhase, setPanelPhase] = useState<'open' | 'closing' | 'closed'>('closed');
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    []
  );
  const setOpen = useCallback((next: boolean) => {
    if (next) {
      if (closeTimer.current) {
        clearTimeout(closeTimer.current);
        closeTimer.current = null;
      }
      setPanelPhase('open');
      setOpenState(true);
      return;
    }
    /* Closing also forgets which follow-ups were "fresh": everything the
       next open shows has been seen. */
    setFreshFollowupsId(null);
    setOpenState(false);
    setPanelPhase((phase) => (phase === 'open' ? 'closing' : phase));
    closeTimer.current = setTimeout(() => {
      closeTimer.current = null;
      setPanelPhase('closed');
    }, MOTION_EXIT_SYNC_MS);
  }, []);
  const [view, setView] = useState<ChatView>('panel');
  useEffect(() => {
    leaveFull.current = () => setView('panel');
  }, []);
  /* Two facts rather than one: floating must not forget the dock edge, or
     the way back (and the overlay below the dock threshold) has no side. */
  const [side, setSide] = useState<ChatSide>(
    defaultPlacement === 'floating' ? 'right' : defaultPlacement
  );
  const [floating, setFloating] = useState(defaultPlacement === 'floating');
  const placement: ChatPlacement = floating ? 'floating' : side;
  const setPlacement = useCallback((next: ChatPlacement) => {
    if (next === 'floating') {
      setFloating(true);
      return;
    }
    setFloating(false);
    setSide(next);
  }, []);
  /* The seats on offer, held by their content so a host's fresh array each render changes nothing. */
  const placementsKey = placementsProp?.join(' ') ?? '';
  const placements = useMemo<ChatPlacement[]>(
    () => (placementsKey ? (placementsKey.split(' ') as ChatPlacement[]) : ['right', 'left', 'floating']),
    [placementsKey]
  );
  /* The seat the panel takes: the chosen one while it is on offer, else the
     first offered, worked out here rather than corrected after a paint. */
  const seat: ChatPlacement = placements.includes(placement) ? placement : placements[0];
  const seatFloating = seat === 'floating';
  const seatSide: ChatSide = seat === 'floating' ? side : seat;
  const [draft, setDraft] = useState('');
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const toggleOpen = useCallback(() => setOpen(!open), [open, setOpen]);

  /* The chat's own controls, registered for an app's assistant and an agent (behaviors/AppControls.tsx): the same setters its launcher, header menu and composer call. ChatWidget registers the model, from the models it offers. */
  useAppControl({ id: 'chat.open', label: 'Chat panel', does: 'Opens or closes the chat panel.', values: ['open', 'closed'], value: open ? 'open' : 'closed', set: (next) => setOpen(next === 'open') });
  useAppControl({ id: 'chat.view', label: 'Chat view', does: 'Shows the chat as a panel beside the page, or full over it.', values: ['panel', 'full'], value: view, set: (next) => setView(next as ChatView) });
  useAppControl(
    placements.length > 1
      ? { id: 'chat.placement', label: 'Chat placement', does: 'Docks the chat on a side, or floats it.', values: placements, value: seat, set: (next) => setPlacement(next as ChatPlacement) }
      : null
  );
  useAppControl({
    id: 'chat.message',
    label: 'Chat message',
    does: 'Opens the chat and sends this message to its assistant, as if the person typed it.',
    values: { kind: 'text', maxLength: 500 },
    value: '',
    set: (text) => {
      setOpen(true);
      void chat.send(text);
    },
  });

  /* The app's cards are known to every chat; a host's own renderer of the same kind wins. */
  const renderersValue = useMemo(() => ({ ...appRenderers(changeCopy), ...renderers }), [renderers, changeCopy]);
  const artifactRenderersValue = useMemo(() => artifactRenderers ?? {}, [artifactRenderers]);

  const value = useMemo<ChatWidgetContextValue>(
    () => ({
      ...chat,
      act,
      reset,
      chosenModel,
      setChosenModel,
      open,
      setOpen,
      toggleOpen,
      panelPhase,
      starterRevealKey,
      setStarterRevealKey,
      starterSeed,
      freshFollowupsId,
      awaiting,
      setAwaiting,
      view,
      setView,
      placement: seat,
      setPlacement,
      placements,
      side: seatSide,
      floating: seatFloating,
      draft,
      setDraft,
      returnFocusRef,
      threads,
      renderers: renderersValue,
      artifact,
      openArtifact,
      closeArtifact,
      artifactRenderers: artifactRenderersValue,
      renderLink,
      isInternalHref,
      submitFeedback,
      followsReader: follows !== null,
    }),
    [
      chat,
      reset,
      chosenModel,
      open,
      act,
      setOpen,
      toggleOpen,
      panelPhase,
      starterRevealKey,
      starterSeed,
      freshFollowupsId,
      awaiting,
      setAwaiting,
      view,
      seat,
      setPlacement,
      placements,
      seatSide,
      seatFloating,
      draft,
      threads,
      renderersValue,
      artifact,
      openArtifact,
      closeArtifact,
      artifactRenderersValue,
      renderLink,
      isInternalHref,
      submitFeedback,
      follows,
    ]
  );

  return (
    <ChatWidgetContext.Provider value={value}>
      {children}
      {opening ? <PageOpener key={opening.id} path={opening.path} /> : null}
    </ChatWidgetContext.Provider>
  );
}
