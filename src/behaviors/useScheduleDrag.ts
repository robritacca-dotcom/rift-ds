'use client';

/**
 * The drag session every schedule view shares (ScheduleMonth, the time
 * grid, the timeline): the mechanics of pressing,
 * dragging and releasing an event or empty time, with what a point *means*
 * left to the view. The time grid's columns are days and its axis runs
 * down; the people timeline's rows are people and its axis runs across. The
 * view says how a viewport point becomes its own kind of point (`locate`),
 * how a press and a point become a new interval (`resolve`), and how to draw
 * it (`preview`); this hook owns everything else, once:
 *
 * - A press becomes a drag only after DRAG_THRESHOLD pixels, so a plain
 *   press stays a click on the event's own button (which opens it).
 * - The pointer is captured on the view's root only once the drag starts:
 *   a captured press would end its click on the root.
 * - Moves write the preview at most once a frame, through refs. Nothing
 *   here sets React state while the pointer is down (CLAUDE.md, "A drag
 *   renders nothing until the pointer lets go"); the view's `onCommit`
 *   runs once, on release.
 * - The release draws one last frame from the release point before it
 *   commits, so a quick flick (press, one move, release) is never lost.
 * - Escape cancels; a cancelled pointer cancels.
 * - `autoScroll` runs every frame and, while it reports a scroll, frames
 *   keep coming with the pointer still, so resting at an edge keeps going.
 * - The click that follows a drag's release is swallowed (`consumeClick`),
 *   so dropping an event never also opens it.
 * - While a drag runs, the root carries `data-dragging="<kind>"` and the
 *   dragged element `data-drag-source`, for the view's CSS.
 *
 * Touch and pen take a hold first. A finger that moves at once is scrolling,
 * so the session lets it go and the browser pans (the views allow panning;
 * they never set `touch-action: none`). A finger held still for
 * MOTION_HOLD_DELAY_MS lifts the press: the root carries `data-lifted`, the
 * source `data-drag-source`, the device buzzes once where it can, and from
 * then on the root's touchmove is held back from the browser so the finger
 * drags instead of scrolling. A lifted press released without moving is a
 * hold (`onHold`; by default a `contextmenu` event where the finger rested, which opens the view's menu); a quick tap is still
 * a plain press, and the event's own click opens it. The browser's own
 * long-press menu is held back while a press is down (`onContextMenuCapture`).
 */

import { useCallback, useEffect, useRef } from "react";
import { MOTION_HOLD_DELAY_MS } from '../tokens/motion';
import type { Stamp } from '../schedule/time';

/** What a press grabbed: an event's body, one of its edges, or empty time. */
export type DragKind = "move" | "start" | "end" | "create";

/** The press a drag started from, as the view described it. */
export interface DragPress<P> {
  kind: DragKind;
  /** The event pressed, or null on empty time. */
  id: string | null;
  /** The event's interval before the drag (empty time: the pressed point's, as the view sees fit). */
  start: Stamp;
  end: Stamp;
  /** Where the press landed, in the view's own terms. */
  origin: P;
  /** The element the drag fades or shifts. */
  source: HTMLElement | null;
  /** Anything else the view wants back in resolve and commit (an all-day bar, a row). */
  tag?: string;
}

/** Where a drag would put the event: its interval, and the view's lane (a day, a person). */
export interface DragResult {
  start: Stamp;
  end: Stamp;
  lane: number;
  /** Set when the drop changes the event's kind: a timed event dropped on the all-day lane, or a bar dropped on the hours. */
  becomes?: "allday" | "timed";
}

export interface ScheduleDragOptions<P> {
  /** The element the drag is captured on and marked with `data-dragging`. */
  rootRef: React.RefObject<HTMLElement | null>;
  /** A viewport point in the view's terms. */
  locate: (x: number, y: number) => P;
  /** A press and the pointer's point now as an interval and a lane. `delta` is the pointer's travel in CSS pixels. */
  resolve: (press: DragPress<P>, at: P, delta: { x: number; y: number }) => DragResult;
  /** Draws the result: a ghost, a shifted bar. Called at most once a frame. */
  preview: (press: DragPress<P>, result: DragResult, delta: { x: number; y: number }) => void;
  /** Takes the preview away. */
  clear: (press: DragPress<P>) => void;
  /** Scrolls the view when the pointer rests near an edge; true while it scrolled. */
  autoScroll?: (x: number, y: number, press: DragPress<P>) => boolean;
  /** The drag ended where `result` says. Runs once, on release. */
  onCommit: (press: DragPress<P>, result: DragResult) => void;
  /** A press released without moving, and where the pointer went down. */
  onPress?: (press: DragPress<P>, x: number, y: number) => void;
  /** A touch press held until it lifted, then released without moving: the point it was held at. Without it, a hold sends a `contextmenu` event to the element under the finger. */
  onHold?: (press: DragPress<P>, x: number, y: number) => void;
}

/** How far a pointer travels before a press becomes a drag, in CSS pixels. */
export const DRAG_THRESHOLD = 4;


interface Session<P> {
  press: DragPress<P>;
  pointerId: number;
  x0: number;
  y0: number;
  x: number;
  y: number;
  started: boolean;
  result: DragResult | null;
  /** A touch or pen press, which waits to lift before it can drag. */
  touch: boolean;
  /** The hold has elapsed: the press may drag, and the page no longer scrolls under it. */
  lifted: boolean;
  holdTimer: ReturnType<typeof setTimeout> | null;
}

export function useScheduleDrag<P>(options: ScheduleDragOptions<P>) {
  // The options as of the last render, read through a ref so handlers stay stable.
  const opts = useRef(options);
  useEffect(() => {
    opts.current = options;
  });

  const session = useRef<Session<P> | null>(null);
  const frameId = useRef<number | null>(null);
  const swallow = useRef(false);

  const draw = useCallback(function draw() {
    frameId.current = null;
    const s = session.current;
    if (!s || !s.started) return;
    const o = opts.current;
    const scrolled = o.autoScroll?.(s.x, s.y, s.press) ?? false;
    const delta = { x: s.x - s.x0, y: s.y - s.y0 };
    s.result = o.resolve(s.press, o.locate(s.x, s.y), delta);
    o.preview(s.press, s.result, delta);
    // Resting at an edge: keep scrolling and redrawing with the pointer still.
    if (scrolled) frameId.current = requestAnimationFrame(draw);
  }, []);

  const end = useCallback((commit: boolean) => {
    const s = session.current;
    session.current = null;
    if (frameId.current !== null) cancelAnimationFrame(frameId.current);
    frameId.current = null;
    if (!s) return;
    if (s.holdTimer !== null) clearTimeout(s.holdTimer);
    const root = opts.current.rootRef.current;
    if (root?.hasPointerCapture(s.pointerId)) root.releasePointerCapture(s.pointerId);
    root?.removeAttribute("data-dragging");
    root?.removeAttribute("data-lifted");
    s.press.source?.removeAttribute("data-drag-source");
    if (s.started) opts.current.clear(s.press);
    if (!commit) return;
    if (!s.started) {
      // Only a finger is held: a mouse press is lifted from the start (so it
      // drags at once), and released unmoved it is a plain press, never a hold.
      if (s.touch && s.lifted) {
        // A held press is the event's, not a tap: its click must not also open it.
        if (s.press.id) swallow.current = true;
        const hold = opts.current.onHold;
        if (hold) hold(s.press, s.x, s.y);
        // By default a hold is a right-click where the finger rested, so the view's context menu opens there.
        else
          document
            .elementFromPoint(s.x, s.y)
            ?.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: s.x, clientY: s.y }));
      } else opts.current.onPress?.(s.press, s.x, s.y);
      return;
    }
    if (s.press.id) swallow.current = true;
    if (s.result) opts.current.onCommit(s.press, s.result);
  }, []);

  useEffect(() => {
    const root = options.rootRef.current;
    // A lifted finger drags: its moves are held back from the browser, which would otherwise pan.
    // Only a non-passive listener can do that, and React's touch listeners are passive.
    const hold = (event: TouchEvent) => {
      if (session.current?.lifted) event.preventDefault();
    };
    root?.addEventListener("touchmove", hold, { passive: false });
    // A drop that moves the event's element away sends no click, so any new press, one on an event that does not drag included, starts clean.
    const press = () => {
      swallow.current = false;
    };
    root?.addEventListener("pointerdown", press, { capture: true });
    return () => {
      root?.removeEventListener("touchmove", hold);
      root?.removeEventListener("pointerdown", press, { capture: true });
      if (frameId.current !== null) cancelAnimationFrame(frameId.current);
      const s = session.current;
      if (s?.holdTimer) clearTimeout(s.holdTimer);
    };
    // The root element is the view's own and is mounted once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Starts a session from a press the view has read. */
  const begin = useCallback((event: React.PointerEvent, press: DragPress<P>) => {
    swallow.current = false;
    const touch = event.pointerType !== "mouse";
    const s: Session<P> = {
      press,
      pointerId: event.pointerId,
      x0: event.clientX,
      y0: event.clientY,
      x: event.clientX,
      y: event.clientY,
      started: false,
      result: null,
      touch,
      lifted: !touch,
      holdTimer: null,
    };
    if (touch) {
      s.holdTimer = setTimeout(() => {
        s.holdTimer = null;
        if (session.current !== s) return;
        s.lifted = true;
        opts.current.rootRef.current?.setAttribute("data-lifted", "");
        s.press.source?.setAttribute("data-drag-source", "");
        navigator.vibrate?.(10);
      }, MOTION_HOLD_DELAY_MS);
    }
    session.current = s;
  }, []);

  /** True when a session took the move (so the view skips its hover marker). */
  const onPointerMove = useCallback(
    (event: React.PointerEvent) => {
      const s = session.current;
      if (!s) return false;
      if (event.pointerId !== s.pointerId) return true;
      s.x = event.clientX;
      s.y = event.clientY;
      if (!s.started) {
        if (Math.hypot(s.x - s.x0, s.y - s.y0) < DRAG_THRESHOLD) return true;
        // A finger that moves before it lifts is scrolling: let it go to the browser.
        if (!s.lifted) {
          end(false);
          return false;
        }
        s.started = true;
        const root = opts.current.rootRef.current;
        root?.setPointerCapture(s.pointerId);
        root?.setAttribute("data-dragging", s.press.kind);
        s.press.source?.setAttribute("data-drag-source", "");
      }
      if (frameId.current === null) frameId.current = requestAnimationFrame(draw);
      return true;
    },
    [draw, end],
  );

  const onPointerUp = useCallback(
    (event: React.PointerEvent) => {
      const s = session.current;
      if (s?.pointerId !== event.pointerId) return;
      if (s.started) {
        // The release point is the last word: draw it now, then commit.
        s.x = event.clientX;
        s.y = event.clientY;
        if (frameId.current !== null) cancelAnimationFrame(frameId.current);
        draw();
      }
      end(true);
    },
    [draw, end],
  );

  const onPointerCancel = useCallback(
    (event: React.PointerEvent) => {
      if (session.current?.pointerId === event.pointerId) end(false);
    },
    [end],
  );

  /** Escape cancels a running drag. Prevents the key's default, so an overlay around the view stays open. */
  const onKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key === "Escape" && session.current) {
        event.preventDefault();
        end(false);
      }
    },
    [end],
  );

  /** True once after a drag released on an event: the view ignores that click. */
  const consumeClick = useCallback(() => {
    const was = swallow.current;
    swallow.current = false;
    return was;
  }, []);

  const isActive = useCallback(() => session.current !== null, []);

  /** Holds back the browser's own long-press menu while a touch press is down; the view passes it as onContextMenuCapture. */
  const onContextMenuCapture = useCallback((event: React.MouseEvent) => {
    if (session.current?.touch) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, []);

  return { begin, onPointerMove, onPointerUp, onPointerCancel, onKeyDown, onContextMenuCapture, consumeClick, isActive };
}

/**
 * Scrolls `el` when (x, y) rests within `edge` pixels of its sides on the
 * given axis, faster the nearer the edge; true when it moved. The browser
 * clamps the scroll in either reading direction, so "moved" is measured,
 * never predicted.
 */
export function edgeScroll(el: HTMLElement, x: number, y: number, axis: "x" | "y" | "both", edge = 48): boolean {
  const r = el.getBoundingClientRect();
  const nudge = (distance: number) => Math.ceil(distance / 4);
  const top = el.scrollTop;
  const left = el.scrollLeft;
  if (axis !== "x") {
    if (y < r.top + edge) el.scrollTop -= nudge(r.top + edge - y);
    else if (y > r.bottom - edge) el.scrollTop += nudge(y - (r.bottom - edge));
  }
  if (axis !== "y") {
    if (x < r.left + edge) el.scrollLeft -= nudge(r.left + edge - x);
    else if (x > r.right - edge) el.scrollLeft += nudge(x - (r.right - edge));
  }
  return el.scrollTop !== top || el.scrollLeft !== left;
}
