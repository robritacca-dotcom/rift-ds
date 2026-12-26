'use client';

import { Suspense, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { usePreloadWhenIdle } from '../behaviors/deferComponent';
import { focusQuietly } from '../behaviors/quietFocus';
import { useScrollLock } from '../behaviors/useScrollLock';
import { AiButton, type AiButtonProps, type AiButtonSummary } from '../components/AiButton/AiButton';
import { Spinner } from '../components/Spinner/Spinner';
import type { ChatWidgetProps } from './ChatWidget';
import { useChatAgentState } from './agentState';
import { useChatWidget } from './context';
import { DeferredChatWidget } from './deferredChatWidget';
import {
  FLOAT_EDGE_GAP,
  FLOAT_MAX_SCALE,
  clampFloatPosition,
  dockWidthFromDrag,
  isFloatDragStart,
} from './placement';
import { TAKEOVER_QUERY, useDockViewport } from './queries';
import { hidePageAround } from './takeover';
import { followWidth, prepareWidthFollowers } from './widthFollowers';
import { keepFittingSuggestions } from './suggestions';
import './ChatWidget.css';

/** The id the panel carries, for a host control's `aria-controls`. */
export const CHAT_PANEL_ID = 'ds-chat-panel';

/* The eight size grips of the floating card: which way each edge or corner
   pulls, per axis. */
const FLOAT_GRIPS = [
  { dir: 'n', dx: 0, dy: -1 },
  { dir: 's', dx: 0, dy: 1 },
  { dir: 'e', dx: 1, dy: 0 },
  { dir: 'w', dx: -1, dy: 0 },
  { dir: 'ne', dx: 1, dy: -1 },
  { dir: 'nw', dx: -1, dy: -1 },
  { dir: 'se', dx: 1, dy: 1 },
  { dir: 'sw', dx: -1, dy: 1 },
] as const;

const viewportBounds = () => ({
  left: 0,
  top: 0,
  right: window.innerWidth,
  bottom: window.innerHeight,
});

const subscribeQuery = (query: string) => (onChange: () => void) => {
  const media = window.matchMedia(query);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};
const subscribeTakeover = subscribeQuery(TAKEOVER_QUERY);
const readTakeover = () => window.matchMedia(TAKEOVER_QUERY).matches;

export interface ChatLauncherProps {
  /** The floating button's text. */
  label?: string;
  /** The button's icon: a Material Symbol name, or a custom element (a brand mark) drawn in the icon slot. */
  icon?: string | ReactNode;
  /**
   * A TLDR panel the button summons on hover: a pre-written summary and
   * prompt chips. A tapped chip opens the chat and sends the chip's
   * `prompt`. The launcher hands it to the closed button's AiButton, which
   * opens the panel on pointer hover; it does no device or hydration gating
   * of its own, so a host that wants the panel on hover-capable devices only,
   * or kept out of server HTML, passes `summary` only there.
   */
  summary?: AiButtonSummary & { chips?: { id: string; label: string; prompt: string }[] };
  /**
   * Render nothing at all: for routes that carry no chrome.
   * Note: not the native `hidden` attribute, which keeps an element mounted and only hides it; the launcher unmounts its button and panel, and spreads no native attributes.
   */
  hidden?: boolean;
  /**
   * Whether the closed launcher shows its floating button. Defaults to true.
   * `false` keeps the panel and drops only the button, for a host that opens
   * the chat from a control of its own, such as an AiButton in its top bar:
   * that control calls `setOpen(true)` from `useChatWidget()` and sets
   * `returnFocusRef.current` to itself, so closing the panel hands focus back.
   * It also calls `preloadChatWidget` on hover and focus, as the floating
   * button does.
   */
  fab?: boolean;
  /**
   * Keeps room at the end of the page for the floating button, so nothing is
   * left under it once the page is scrolled to its end. Inside an AppLayout, or
   * after one, the layout keeps the room at the foot of its own content;
   * anywhere else the launcher takes it where it is mounted, after the page.
   * There is none while the button is not showing. Defaults to false, for a
   * host that makes its own room or hides the button itself.
   */
  reserveSpace?: boolean;
  /** The panel's DOM id, for a host control's `aria-controls`. */
  panelId?: string;
  /**
   * The attribute the launcher writes on `<html>` to say how the panel sits
   * (`docked`, `docked-left`, `takeover`), so the host's stylesheet can pad
   * the page beside it. On a phone the launcher hides the page behind the panel
   * itself. `false` writes none and leaves the page alone at every width, but
   * for the room `reserveSpace` asks for.
   */
  hostAttribute?: string | false;
  /** Accessible name for the panel. */
  panelLabel?: string;
  /** The words of the floating button's summary panel, over AiButton's English defaults: the panel's name, given the summary's title ("Summary: <title>"), its dismiss button ("Dismiss summary") and its chips' group ("Suggested prompts"). */
  aiButtonLabels?: Pick<AiButtonProps, 'summaryRegionLabel' | 'dismissLabel' | 'suggestionsLabel'>;
  /**
   * Accessible name of the spinner the panel shows while the chat's code is
   * still arriving: the panel was opened before the preload finished, or the
   * visitor asked to save data and nothing was preloaded.
   */
  loadingLabel?: string;
  /** Everything the widget takes. The launcher sets the responsive ones itself. */
  widget?: Omit<ChatWidgetProps, 'fullscreenEnabled' | 'placementEnabled' | 'compact' | 'phone'>;
  /** Rendered inside the panel after the widget: for a host's extra chrome. */
  children?: ReactNode;
  /**
   * How the docked panel sits on the page. `raised` (the default) is a glass
   * card with the floating shadow, inset by `--ds-chat-inset`. `inset` is
   * AppLayout's `inset` content surface beside it, solid on the app surface
   * colour with the same raised edge (the hairline and the floating
   * shadow), no blur, and the `--ds-shell-inset` gap. The overlay below the dock threshold takes the same
   * gap but keeps its shadow, since it still covers the page; the floating
   * card and the takeover keep their own look. `flush` is the flush shell's
   * dock: full height and edge to edge on the content's crisp surface, a
   * hairline on its inner edge and nothing raised, with the page's room
   * the panel's width alone (no gap); beside AppLayout's flush app bar its
   * header row sits on the bar's line. Only the dock is flush: the overlay,
   * the floating card and the takeover keep the raised card.
   */
  surface?: 'raised' | 'inset' | 'flush';
}

/**
 * The site-wide panel. Mount it once, after the page content, so it sits
 * last in the tab order and never remounts on navigation, which is what
 * lets a mid-stream answer keep streaming while the visitor reads a
 * different page.
 *
 * Docked (wide screens) it is a non-modal complementary region: no scrim,
 * no focus trap, the page stays fully usable beside it. Overlaying (below
 * the threshold, and in fullscreen view) it is modal: scrim, focus trap,
 * body scroll locked, Escape closes.
 *
 * The visitor picks the seat from the header's Chat position menu: either
 * edge for the dock (and for the overlay below the threshold), or floating,
 * a non-modal card that is moved by its header and sized by its edges.
 * Phones get none of it: the takeover is the only form there.
 *
 * The host contract: the launcher sets `hostAttribute` on `<html>` and
 * writes the chosen dock width to `--ds-chat-width` there; a host's
 * stylesheet pads the page beside a docked panel from those two facts. On a
 * phone the page behind the panel is hidden, and brought back where it was
 * scrolled, with no rule in the host (takeover.ts). An app shell needs no rule of its own: the shell
 * recipe (src/behaviors/shell.css) gives the outermost `data-ds-shell` host,
 * AppLayout and the app-shell block among them, the panel's width plus its
 * edge gap on the docked side. The panel's geometry reads `--ds-chat-width`,
 * `--ds-chat-inset` and `--ds-chat-float-height`, defaulted on `:root`.
 */
export function ChatLauncher({
  label = 'Ask',
  icon = 'forum',
  summary,
  hidden = false,
  panelId = CHAT_PANEL_ID,
  hostAttribute = 'data-chat',
  panelLabel = 'Chat',
  aiButtonLabels,
  loadingLabel = 'Loading chat',
  widget,
  children,
  surface = 'raised',
  fab = true,
  reserveSpace = false,
}: ChatLauncherProps) {
  const { open, setOpen, panelPhase, view, side, floating, returnFocusRef, send } =
    useChatWidget();

  /* Read up here, where it outlives the button: the button unmounts while the
     panel is open, and a reply that ended back then is not news on its return. */
  const agentState = useChatAgentState();

  usePreloadWhenIdle(DeferredChatWidget.preload);

  const launchSuggestion = (id: string) => {
    const chip = summary?.chips?.find((c) => c.id === id);
    if (!chip) return;
    setOpen(true);
    send(chip.prompt);
  };
  /* Docks above the threshold, and only while the page keeps the room it
     promises: a panel widened past that overlays instead. */
  const docked = useDockViewport();
  /* Phone widths: the panel fills the viewport, so it is a takeover whatever
     the view says; the expand toggle is hidden there rather than offering a
     switch from full screen to full screen. */
  const takeover = useSyncExternalStore(subscribeTakeover, readTakeover, () => false);

  const isFull = view === 'full' || takeover;
  /* Floating, the panel is a free card over the page: never modal, never
     insetting the page, at any width above the takeover. */
  const isFloating = floating && !isFull;
  const isDocked = docked && !isFull && !isFloating;
  const modal = open && !hidden && (isFull || (!docked && !isFloating));
  const showPanel = open && !hidden;
  /* Presence outlives `open` by the exit beat, so the close animation is
     seen; every behaviour above keys on `open` and lets go immediately. */
  const renderPanel = (open || panelPhase === 'closing') && !hidden;

  /* The closed button, as an attribute on <html>: a docked Drawer always keeps its
     foot above it (Drawer.css), and with `reserveSpace` the page's end does too, which
     an app shell keeps inside its own scroller (AppLayout.css reads the length). */
  const showsFab = fab && !hidden && !renderPanel;
  const keepsRoom = reserveSpace && showsFab;
  useLayoutEffect(() => {
    /* Asked for by name, the room is kept even where the launcher writes nothing else. */
    if (!showsFab || !(hostAttribute || keepsRoom)) return;
    document.documentElement.setAttribute('data-chat-launcher', keepsRoom ? 'reserve' : '');
    return () => document.documentElement.removeAttribute('data-chat-launcher');
  }, [showsFab, keepsRoom, hostAttribute]);

  const panelRef = useRef<HTMLElement | null>(null);

  /* The page's relationship to the panel, as an attribute on <html> so the
     host's styling needs no subscription anywhere else:

     - docked: html[data-chat="docked"] is the host's cue to pad the body
       and offset a sticky header, so the page slides over beside the
       panel. The left dock is the same on the other side, under its own
       value, "docked-left". Floating sets nothing: the page keeps its full
       width under the card.
     - takeover (phone widths): html[data-chat="takeover"]. The panel leaves
       the fixed layer for normal flow at the visual viewport's height, and
       the page around it is hidden (takeover.ts), unless the host's own
       rules have done it: the chat is the document. That is what lets
       the soft keyboard be the browser's problem rather than the panel's.
       A viewport-sized position: fixed panel is exactly what iOS Safari
       renders short under the keyboard, so no fixed geometry is trusted
       there. Hiding the page collapses the document, so the scroll offset
       is read before the attribute lands and restored, instantly, when the
       page comes back. A layout effect, so the in-flow panel never paints
       once below the footer before the page hides. */
  useLayoutEffect(() => {
    /* A hidden launcher owns nothing on the page: another launcher (a route's
       own, while the site-wide one is hidden there) may be the one holding
       the attribute, and clearing it here would strand that one's panel. */
    if (!hostAttribute || hidden) return;
    const root = document.documentElement;
    if (showPanel && takeover) {
      const scrollY = window.scrollY;
      root.setAttribute(hostAttribute, 'takeover');
      const showPage = panelRef.current ? hidePageAround(panelRef.current) : null;
      window.scrollTo({ top: 0, behavior: 'instant' });
      return () => {
        root.removeAttribute(hostAttribute);
        showPage?.();
        window.scrollTo({ top: scrollY, behavior: 'instant' });
      };
    }
    if (showPanel && isDocked) {
      root.setAttribute(hostAttribute, side === 'left' ? 'docked-left' : 'docked');
      // A flush dock meets the page with no gap, and an inset dock with the
      // shell's own gap, so the shell recipe sizes the page's room from the
      // surface (src/behaviors/shell.css).
      const surfaceAttribute = `${hostAttribute}-surface`;
      if (surface === 'flush' || surface === 'inset') root.setAttribute(surfaceAttribute, surface);
      return () => {
        root.removeAttribute(hostAttribute);
        root.removeAttribute(surfaceAttribute);
      };
    }
    root.removeAttribute(hostAttribute);
  }, [showPanel, isDocked, side, takeover, hostAttribute, surface, hidden]);

  /* Modal mode owns the page behind it. Not on phones: there the page is
     hidden rather than covered, so there is nothing behind to hold still.
     The library's shared counter, so a Dialog opened over the panel and the
     panel can close in either order without unlocking the page under the
     survivor. */
  useScrollLock(modal && !takeover);

  /* The takeover is as tall as what the visitor can see. iOS Safari never
     shrinks 100dvh for the soft keyboard (and ignores interactive-widget), so
     a 100dvh document leaves Safari to scroll the composer into view by its
     own rules: the header scrolls off the top and a band of empty panel
     opens under the composer. The visual viewport is the one number that
     shrinks with the keyboard, so the panel takes its height and follows its
     pan, written to the DOM per frame rather than through state. */
  useLayoutEffect(() => {
    const panel = panelRef.current;
    const vv = window.visualViewport;
    if (!showPanel || !takeover || !panel || !vv) return;
    let frame = 0;
    const sync = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        panel.style.setProperty('--ds-chat-viewport-height', `${vv.height}px`);
        panel.style.setProperty('--ds-chat-viewport-top', `${vv.offsetTop}px`);
      });
    };
    sync();
    vv.addEventListener('resize', sync);
    vv.addEventListener('scroll', sync);
    return () => {
      cancelAnimationFrame(frame);
      vv.removeEventListener('resize', sync);
      vv.removeEventListener('scroll', sync);
      panel.style.removeProperty('--ds-chat-viewport-height');
      panel.style.removeProperty('--ds-chat-viewport-top');
    };
  }, [showPanel, takeover]);

  /* Closing restores focus to whichever launcher opened the panel, when it
     is still on the page. The panel's own button left the page as it opened
     and is drawn anew once the panel has gone, so it takes focus then. */
  const wasOpen = useRef(false);
  const fabRef = useRef<HTMLDivElement>(null);
  const fabTakesFocus = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !open) {
      const target = returnFocusRef.current;
      if (target?.isConnected) target.focus();
      else fabTakesFocus.current = true;
    } else if (open) fabTakesFocus.current = false;
    wasOpen.current = open;
  }, [open, returnFocusRef]);
  useEffect(() => {
    if (!showsFab || !fabTakesFocus.current) return;
    fabTakesFocus.current = false;
    const button = fabRef.current?.querySelector('button');
    if (button && (!document.activeElement || document.activeElement === document.body)) focusQuietly(button);
  }, [showsFab, open]);

  /* Drag-to-widen, docked or overlaying. Pointer capture, primary button,
     cancel-safe; the panel's outer edge is fixed, so the width delta is the
     inverted pointer delta. A mouse affordance: the panel stays fully usable
     at its resting width without it. */
  const dragRef = useRef<{ startX: number; width: number; follow: ReturnType<typeof followWidth> } | null>(null);
  const [resizing, setResizing] = useState(false);

  const beginResize = (e: React.PointerEvent<HTMLElement>) => {
    if ((e.pointerType === 'mouse' && e.button !== 0) || dragRef.current) return;
    const rect = panelRef.current?.getBoundingClientRect();
    if (!rect) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* A pointer that is already gone. */
    }
    setResizing(true);
    /* Suppresses the glides and page text selection while the pointer drives
       the geometry frame by frame (the panel's own rule, and the host's). */
    document.documentElement.setAttribute('data-chat-resizing', '');
    /* From the width as it is set: the box measures its border too on a page without border-box, and would jump by it. */
    const set = getComputedStyle(document.documentElement).getPropertyValue('--ds-chat-width').trim();
    const width = /^[\d.]+px$/.test(set) ? parseFloat(set) : rect.width;
    dragRef.current = { startX: e.clientX, width, follow: followWidth(width) };
  };

  const moveResize = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    /* Everything sized from the width (the host's body inset, a sticky
       header's offset) slides with the panel's edge, and <html> takes the
       chosen width on release, where it holds for the session. */
    drag.follow.move(dockWidthFromDrag(drag.width, e.clientX - drag.startX, side));
  };

  const endResize = () => {
    dragRef.current?.follow.release();
    dragRef.current = null;
    setResizing(false);
    document.documentElement.removeAttribute('data-chat-resizing');
  };

  /* The panel can close under a held grip (Escape), which never lets go of it. */
  useEffect(
    () => () => {
      if (!dragRef.current) return;
      dragRef.current.follow.release();
      dragRef.current = null;
      setResizing(false);
      document.documentElement.removeAttribute('data-chat-resizing');
    },
    [open],
  );

  /* Drag-to-move, floating view only. The position is null until the first
     drag (the stylesheet's default corner applies), then lives in state as
     viewport pixels. During the drag the pointer writes the two variables
     straight onto the node, so the transcript underneath does not re-render
     per frame; the state commit on release makes React agree. */
  const [floatPos, setFloatPos] = useState<{ x: number; y: number } | null>(null);
  const moveRef = useRef<{ dx: number; dy: number; x: number; y: number } | null>(null);

  const clampFloat = (x: number, y: number, rect: DOMRect) =>
    clampFloatPosition(x, y, rect, viewportBounds());

  const beginMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!isFloating || moveRef.current) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!isFloatDragStart(e.target)) return;
    const rect = e.currentTarget.getBoundingClientRect();
    moveRef.current = { dx: e.clientX - rect.left, dy: e.clientY - rect.top, x: rect.left, y: rect.top };
    /* Capture keeps the drag alive when the pointer outruns the card. It
       throws for a pointer the browser no longer considers active, and a
       drag that merely loses that is better than one that never starts. */
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* see above */
    }
    document.documentElement.setAttribute('data-chat-resizing', '');
  };

  const moveMove = (e: React.PointerEvent<HTMLElement>) => {
    const move = moveRef.current;
    if (!move) return;
    const node = e.currentTarget;
    const next = clampFloat(e.clientX - move.dx, e.clientY - move.dy, node.getBoundingClientRect());
    move.x = next.x;
    move.y = next.y;
    node.style.setProperty('--ds-chat-float-x', `${next.x}px`);
    node.style.setProperty('--ds-chat-float-y', `${next.y}px`);
  };

  const endMove = () => {
    const move = moveRef.current;
    if (!move) return;
    moveRef.current = null;
    setFloatPos({ x: move.x, y: move.y });
    document.documentElement.removeAttribute('data-chat-resizing');
  };

  /* Drag-to-size, floating view only. The resting size is both the default
     and the floor; each axis grows to FLOAT_MAX_SCALE of it, or to the
     viewport edge if that comes first. An edge that is pulled moves; the
     opposite one holds still, so a north or west grip rewrites the position
     as well. */
  const [floatSize, setFloatSize] = useState<{ w: number; h: number } | null>(null);
  const sizeRef = useRef<{
    dx: number;
    dy: number;
    startX: number;
    startY: number;
    rect: DOMRect;
    minW: number;
    minH: number;
    next: { x: number; y: number; w: number; h: number };
  } | null>(null);

  const beginSize = (e: React.PointerEvent<HTMLElement>, dx: number, dy: number) => {
    if ((e.pointerType === 'mouse' && e.button !== 0) || sizeRef.current) return;
    const rect = panelRef.current?.getBoundingClientRect();
    if (!rect) return;
    e.stopPropagation();
    const root = getComputedStyle(document.documentElement);
    const inset = parseFloat(root.getPropertyValue('--ds-chat-inset')) || 0;
    const minW = parseFloat(root.getPropertyValue('--ds-chat-width')) || rect.width;
    /* The resting height is the stylesheet's: the variable, or the viewport
       between the insets when that is shorter. */
    const restH = parseFloat(root.getPropertyValue('--ds-chat-float-height')) || rect.height;
    const minH = Math.min(restH, window.innerHeight - inset * 2);
    sizeRef.current = {
      dx,
      dy,
      startX: e.clientX,
      startY: e.clientY,
      rect,
      minW,
      minH,
      next: { x: rect.left, y: rect.top, w: rect.width, h: rect.height },
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* see beginMove */
    }
    document.documentElement.setAttribute('data-chat-resizing', '');
  };

  const moveSize = (e: React.PointerEvent<HTMLElement>) => {
    const drag = sizeRef.current;
    const node = panelRef.current;
    if (!drag || !node) return;
    const { rect, next } = drag;
    if (drag.dx !== 0) {
      /* The room between the held edge and the viewport, on the pulled side. */
      const room =
        drag.dx > 0 ? window.innerWidth - FLOAT_EDGE_GAP - rect.left : rect.right - FLOAT_EDGE_GAP;
      const max = Math.max(drag.minW, Math.min(drag.minW * FLOAT_MAX_SCALE, room));
      next.w = Math.round(
        Math.min(max, Math.max(drag.minW, rect.width + drag.dx * (e.clientX - drag.startX)))
      );
      next.x = Math.round(drag.dx > 0 ? rect.left : rect.right - next.w);
    }
    if (drag.dy !== 0) {
      const room =
        drag.dy > 0 ? window.innerHeight - FLOAT_EDGE_GAP - rect.top : rect.bottom - FLOAT_EDGE_GAP;
      const max = Math.max(drag.minH, Math.min(drag.minH * FLOAT_MAX_SCALE, room));
      next.h = Math.round(
        Math.min(max, Math.max(drag.minH, rect.height + drag.dy * (e.clientY - drag.startY)))
      );
      next.y = Math.round(drag.dy > 0 ? rect.top : rect.bottom - next.h);
    }
    node.style.setProperty('--ds-chat-float-x', `${next.x}px`);
    node.style.setProperty('--ds-chat-float-y', `${next.y}px`);
    node.style.setProperty('--ds-chat-float-w', `${next.w}px`);
    node.style.setProperty('--ds-chat-float-h', `${next.h}px`);
  };

  const endSize = () => {
    const drag = sizeRef.current;
    if (!drag) return;
    sizeRef.current = null;
    setFloatPos({ x: drag.next.x, y: drag.next.y });
    setFloatSize({ w: drag.next.w, h: drag.next.h });
    document.documentElement.removeAttribute('data-chat-resizing');
  };

  /* A shrinking window must not strand the card off screen. */
  useEffect(() => {
    if (!isFloating || !floatPos) return;
    const onResize = () => {
      const rect = panelRef.current?.getBoundingClientRect();
      if (!rect) return;
      setFloatPos((pos) => {
        if (!pos) return pos;
        const next = clampFloat(pos.x, pos.y, rect);
        return next.x === pos.x && next.y === pos.y ? pos : next;
      });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [isFloating, floatPos]);

  if (hidden) return null;

  /* Closed: the FAB is the persistent entry point, bottom right on every
     page, never remounting on navigation (so focus restore works everywhere). */
  if (!renderPanel) {
    if (!fab) return null;
    return (
      <>
      {keepsRoom ? <div className="ds-chat-launcher__room" aria-hidden="true" /> : null}
      <div
        ref={fabRef}
        className="ds-chat-launcher__fab"
        onPointerEnter={DeferredChatWidget.preload}
        onFocusCapture={DeferredChatWidget.preload}
      >
        <AiButton
          {...aiButtonLabels}
          label={label}
          icon={icon}
          state={agentState}
          aria-expanded={false}
          aria-controls={panelId}
          summary={
            summary
              ? {
                  overline: summary.overline,
                  title: summary.title,
                  caption: summary.caption,
                  text: summary.text,
                  suggestions:
                    keepFittingSuggestions(
                      summary.suggestions ?? summary.chips?.map(({ id, label: chipLabel }) => ({ id, label: chipLabel })) ?? [],
                      (chip) => chip.label,
                      'ChatLauncher summary chips',
                    ),
                }
              : undefined
          }
          onSummarySuggestion={launchSuggestion}
          onClick={(event) => {
            returnFocusRef.current = event.currentTarget;
            setOpen(true);
          }}
        />
      </div>
      </>
    );
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    /* The widget handles Escape-in-fullscreen itself (and stops propagation);
       this one closes the panel from panel view. */
    if (event.key === 'Escape') {
      /* An Escape a menu or picker inside the panel already handled closed
         that layer, not the panel. */
      if (!event.defaultPrevented) setOpen(false);
      return;
    }
    /* A minimal focus trap, only while modal: Tab wraps within the panel.
       Docked mode is non-modal by design: focus flows through the page. */
    if (modal && event.key === 'Tab' && panelRef.current) {
      const focusables = panelRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], textarea:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  const panelClass = [
    'ds-chat-launcher__panel',
    side === 'left' ? 'ds-chat-launcher__panel--left' : '',
    isFloating ? 'ds-chat-launcher__panel--floating' : '',
    isFull ? 'ds-chat-launcher__panel--full' : '',
    // Docked beside the page it is part of the app's shell, so it takes the
    // shell's quieter edge; floating and the overlay sit over the page.
    isDocked ? 'ds-chat-launcher__panel--docked' : '',
    // Inset: the dock and the overlay both sit at the shell's gap; only the
    // dock goes flat, since the overlay still covers the page.
    surface === 'inset' && !isFloating && !isFull ? 'ds-chat-launcher__panel--inset' : '',
    surface === 'inset' && docked && !isFloating && !isFull ? 'ds-chat-launcher__panel--flat' : '',
    // Flush: only the dock; below the threshold the overlay keeps the card.
    surface === 'flush' && isDocked ? 'ds-chat-launcher__panel--flush' : '',
    panelPhase === 'closing' ? 'ds-chat-launcher__panel--closing' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      {modal && !isFull && (
        <div className="ds-chat-launcher__scrim" onClick={() => setOpen(false)} aria-hidden="true" />
      )}
      {/* A section, not a div: whichever role it carries, the widget's
          header and footer scope to it, so docked they read as the panel's
          own rows rather than a second banner and contentinfo nested in the
          complementary landmark. Its tag never changes with the role, so
          crossing a breakpoint keeps the conversation mounted. */}
      <section
        ref={panelRef}
        id={panelId}
        className={panelClass}
        style={
          isFloating && (floatPos || floatSize)
            ? ({
                ...(floatPos && {
                  '--ds-chat-float-x': `${floatPos.x}px`,
                  '--ds-chat-float-y': `${floatPos.y}px`,
                }),
                ...(floatSize && {
                  '--ds-chat-float-w': `${floatSize.w}px`,
                  '--ds-chat-float-h': `${floatSize.h}px`,
                }),
              } as React.CSSProperties)
            : undefined
        }
        onPointerDown={beginMove}
        onPointerMove={moveMove}
        onPointerUp={endMove}
        onPointerCancel={endMove}
        role={modal ? 'dialog' : 'complementary'}
        aria-modal={modal || undefined}
        aria-label={panelLabel}
        onKeyDown={handleKeyDown}
      >
        {/* compact tracks the host's width, not the view: a takeover on a
            phone still wants phone insets, where one on a desktop does not. */}
        {/* Seen only when the panel opens before its code has arrived: the
            frame is already drawn, and the spinner says the rest is coming. */}
        <Suspense
          fallback={
            <div className="ds-chat-launcher__loading">
              <Spinner size="lg" tone="neutral" label={loadingLabel} />
            </div>
          }
        >
          <DeferredChatWidget.Component
            {...widget}
            fullscreenEnabled={!takeover}
            placementEnabled={!takeover}
            compact={takeover || !isFull}
            phone={takeover}
          />
        </Suspense>
        {children}
        {/* The size grips, inside the card's edge rather than straddling it,
            because the panel clips its own overflow. Pointer-only, like the
            dock's widen grip. */}
        {isFloating &&
          FLOAT_GRIPS.map(({ dir, dx, dy }) => (
            <div
              key={dir}
              className="ds-chat-launcher__float-grip"
              data-dir={dir}
              aria-hidden="true"
              onPointerDown={(e) => beginSize(e, dx, dy)}
              onPointerMove={moveSize}
              onPointerUp={endSize}
              onPointerCancel={endSize}
            />
          ))}
      </section>
      {/* The widen grip, docked and as the overlay (not full screen, not
          floating), within the same range either way: narrowed back inside
          the page's room, an overlay docks again as the grip lets go. It
          rides the panel's inner edge as a fixed sibling (the panel clips
          its own overflow, so a straddling child would be cut in half). */}
      {showPanel && !isFull && !isFloating && (
        <div
          className={[
            'ds-chat-launcher__dock-handle',
            side === 'left' ? 'ds-chat-launcher__dock-handle--left' : '',
            surface === 'inset' ? 'ds-chat-launcher__dock-handle--inset' : '',
            surface === 'flush' && isDocked ? 'ds-chat-launcher__dock-handle--flush' : '',
            resizing ? 'ds-chat-launcher__dock-handle--resizing' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          aria-hidden="true"
          onPointerDown={beginResize}
          onPointerEnter={prepareWidthFollowers}
          onPointerMove={moveResize}
          onPointerUp={endResize}
          onPointerCancel={endResize}
        />
      )}
    </>
  );
}
