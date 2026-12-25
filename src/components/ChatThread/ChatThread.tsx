'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { MOTION_SCROLL_SETTLE_MS } from '../../tokens/motion';
import './ChatThread.css';
import '../../fonts/material-symbols.css';

/* Content within this many pixels of the fold counts as "nothing left to
   scroll to" — the scroll-to-bottom control hides inside it. */
const JUMP_THRESHOLD_PX = 24;

/* The keys that scroll a focused thread, or move focus to somewhere it scrolls to. */
const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Tab']);

/** Where a turn sits when it is pinned: at the top, under the content's own inset. */
const pinnedTop = (content: HTMLElement, turn: HTMLElement) =>
  turn.offsetTop - (parseFloat(getComputedStyle(content).paddingTop) || 0);

/** Props owned by ChatThread itself — everything else falls through to the root element. */
type ChatThreadOwnProps = {
  /**
   * Scroll a newly appended turn to the top of the viewport, pushing the
   * prior conversation upward. When a user turn and the agent's pending
   * turn are appended in the same update, the first new child is the one
   * anchored — the response streams in below it. Detection diffs the DOM
   * child count, so replacing turns in place (a future regenerate or
   * edit-last-turn) neither re-anchors nor resizes the spacer.
   */
  anchor?: boolean;
  /**
   * Which way the conversation reads. `top-down` (the default) is the send
   * choreography above: each new turn floats to the top of the viewport and
   * the answer streams in below it. `bottom-up` is the classic message
   * thread: turns stack from the bottom edge, the newest always just above
   * the composer, and the view follows a streaming answer down for as long
   * as the reader stays at the bottom. Scrolling up to reread lets go;
   * returning to the bottom, or the next send, takes hold again.
   */
  flow?: 'top-down' | 'bottom-up';
  /**
   * Legacy accessible-name prop for the scrollable conversation region. Defaults to "Conversation"; a native `aria-label` wins when both are passed.
   *
   * @deprecated Pass the native `aria-label` attribute instead.
   */
  ariaLabel?: string;
  /** Accessible name for the scroll-to-bottom control. */
  jumpLabel?: string;
  /** Additional CSS classes */
  className?: string;
  /** The conversation, in order: ChatMessages, ChatMarkers. */
  children?: React.ReactNode;
};

export interface ChatThreadProps
  extends ChatThreadOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof ChatThreadOwnProps> {}

/**
 * ChatThread is the scrollable conversation column: consistent gutters, a
 * pure-CSS fade at either end so content scrolling out passes through it,
 * and the send choreography — a newly appended turn floats to the top of
 * the viewport while the prior conversation is pushed upward, leaving the
 * response room to stream in below. `flow="bottom-up"` swaps that for the
 * classic thread, stacked from the bottom and following the newest turn.
 *
 * A trailing spacer grows just enough that even a short newest exchange can
 * reach the top, so the anchor position never depends on how much has been
 * said. The scrollbar stays hidden until the thread is actually scrolling,
 * and rides the component's far edge — the content gutters live on an inner
 * wrapper, overridable via `--ds-chat-thread-padding-inline`.
 *
 * The smooth scroll respects reduced motion (the motion tokens' guard forces
 * instant scrolling). Forwards a ref to the scrollable root element.
 */
export const ChatThread = React.forwardRef<HTMLDivElement, ChatThreadProps>(
  (
    {
      anchor = true,
      flow = 'top-down',
      ariaLabel = 'Conversation',
      jumpLabel = 'Scroll to the latest message',
      className = '',
      children,
      onScroll,
      ...rest
    },
    ref,
  ) => {
    const baseClass = 'ds-chat-thread';

    const scrollRef = useRef<HTMLDivElement | null>(null);
    const contentRef = useRef<HTMLDivElement | null>(null);
    const spacerRef = useRef<HTMLDivElement | null>(null);
    const prevCount = useRef(0);
    /* Distinguishes a thread that mounted empty (first send floats up) from
       one that mounted with a restored transcript (renders in place). */
    const mounted = useRef(false);
    /* The scroll offset the newest turn is anchored at, kept reachable by
       the spacer for the whole exchange — not just at send time. */
    const anchorTop = useRef<number | null>(null);
    /* The turn that offset belongs to, when a send pinned one: what is above
       it can still change height (a card pressed earlier gets its buttons
       back once the reply ends), and the turn keeps its place, not the
       offset. */
    const anchorTurn = useRef<HTMLElement | null>(null);
    /* Whether the view is resting on that offset. True from the moment the
       send's glide arrives until the reader scrolls away, and again when
       they come back to it. While it is, anything else that moves the
       position is undone. */
    const holding = useRef(false);
    /* Whether the reader has reached for the scroll since the view last
       rested on the anchor: what tells their scroll from a clamp. */
    const readerScrolls = useRef(false);
    /* Bottom-up only: whether the view is holding the newest content in
       sight. Let go when the reader scrolls up; taken again at the bottom
       or on send. A ref, read by the observer and the layout effect alike. */
    const bottomUp = flow === 'bottom-up';
    const flowRef = useRef(flow);
    flowRef.current = flow;
    const stuck = useRef(true);
    const lastScrollTop = useRef(0);
    /* Where the reader last was, as of the latest scroll event: the position
       a send starts its glide from. See restoreClamp. */
    const settledTop = useRef(0);
    const scrollToEnd = (behavior?: ScrollBehavior) => {
      const container = scrollRef.current;
      if (!container) return;
      const top = container.scrollHeight - container.clientHeight;
      if (behavior) container.scrollTo({ top, behavior });
      else container.scrollTo({ top });
    };

    /* Size the trailing spacer so the anchor position stays scrollable, and
       so it holds no more room than that. The spacer is exactly the shortfall
       between the anchor and what the content can already reach, which makes
       the scroll range end precisely at the anchor: the pinned turn stays
       reachable, and nothing below it is reachable that should not be.

       Tracking the shortfall in both directions is what keeps the dead space
       honest. Sized once at send — when the response is still empty — the
       spacer would hold a viewport of room forever, long after a growing
       answer had filled that room itself, leaving a void under the last
       line. It shrinks to nothing as the answer grows, with no jump at the
       end, because the range it defines never moves.

       Growing it back is the direction that needs the clamp guard below:
       content shrinking mid-exchange (the reasoning row unmounting at the
       handoff) pulls the range under the anchor a frame before this can
       react. */
    const sizeSpacer = () => {
      const container = scrollRef.current;
      const content = contentRef.current;
      const spacer = spacerRef.current;
      const top = anchorTop.current;
      if (!container || !content || !spacer || top == null) return;
      const needed = Math.max(0, top + container.clientHeight - content.offsetHeight);
      if (Math.abs(needed - spacer.offsetHeight) > 1) spacer.style.height = `${needed}px`;
    };

    useEffect(() => {
      const container = scrollRef.current;
      const content = contentRef.current;
      if (!container || !content) return;
      /* Publish the measured scrollbar gutter so the CSS can subtract it
         from the content's right padding: the column stays perfectly
         symmetric and the scrollbar rides outside it, tucked to the far
         edge. Zero on overlay-scrollbar platforms. (offsetWidth minus
         clientWidth also counts borders — the root has none, and the CSS
         clamps at zero if a consumer ever adds one.) */
      const syncGutter = () => {
        const gutter = container.offsetWidth - container.clientWidth;
        container.style.setProperty('--ds-chat-thread-gutter', `${gutter}px`);
      };
      /* Moves the anchor with its turn, by as much as what is above it has
         grown or shrunk, and takes a view resting on it along. A glide still
         on its way is sent on to the new offset. */
      const followTurn = () => {
        const turn = anchorTurn.current;
        const was = anchorTop.current;
        if (was == null || !turn || !content.contains(turn)) return;
        const top = pinnedTop(content, turn);
        if (Math.abs(top - was) <= 1) return;
        anchorTop.current = top;
        sizeSpacer();
        if (holding.current) container.scrollTo({ top, behavior: 'instant' });
        else if (!readerScrolls.current) container.scrollTo({ top });
      };

      const observer = new ResizeObserver(() => {
        syncGutter();
        /* Growing the spacer restores the scroll RANGE, but never in time:
           the browser clamps the scroll POSITION during the same layout pass
           that shrank the content, and a ResizeObserver only runs afterwards.
           So the anchored turn sags by whatever height the content just gave
           up: most visibly when the thinking block folds as the reply lands.

           Put the position back as well, whenever the view was resting on the
           anchor. Where it is now cannot say so by itself: a reply that lands
           in the same frame as the fold has filled the range again by the
           time this runs, and the clamped position then looks like a reader
           partway up.

           A reader who left the anchor, or a glide still on its way, is
           somewhere inside the range and stays there, except at the very
           bottom of it, which is the signature of a clamp. */
        followTurn();
        const top = anchorTop.current;
        const wasClamped =
          top != null &&
          container.scrollTop < top &&
          (holding.current || container.scrollTop >= container.scrollHeight - container.clientHeight - 1);
        sizeSpacer();
        // Instant: this is undoing a jump, not performing one.
        if (top != null && wasClamped) container.scrollTo({ top, behavior: 'instant' });
        /* Bottom-up: content growing under a reader at the bottom (a
           streaming answer, a card landing) keeps the newest line in view.
           Instant, so the follow never lags behind the text. */
        if (flowRef.current === 'bottom-up' && stuck.current) scrollToEnd('instant');
        updateJump();
      });
      observer.observe(container);
      observer.observe(content);
      /* Only an input can say a scroll is the reader's: the scroll event of a
         clamp looks the same. A press counts on the thread itself, which is
         its scrollbar, and not on what is in it. */
      const reach = () => {
        readerScrolls.current = true;
      };
      const reachByPress = (event: PointerEvent) => {
        if (event.target === container) reach();
      };
      const reachByKey = (event: KeyboardEvent) => {
        if (SCROLL_KEYS.has(event.key)) reach();
      };
      container.addEventListener('wheel', reach, { passive: true });
      container.addEventListener('touchmove', reach, { passive: true });
      container.addEventListener('pointerdown', reachByPress);
      container.addEventListener('keydown', reachByKey);
      return () => {
        observer.disconnect();
        container.removeEventListener('wheel', reach);
        container.removeEventListener('touchmove', reach);
        container.removeEventListener('pointerdown', reachByPress);
        container.removeEventListener('keydown', reachByKey);
      };
    }, []);

    const [scrolling, setScrolling] = useState(false);
    const settleTimer = useRef<number | undefined>(undefined);

    /* Whether there is any CONTENT left to scroll to — drives the
       scroll-to-bottom control's visibility. Measured against the content
       column, not the scroll range: the trailing spacer adds dead space
       below the last turn, and dead space is not something to scroll to. */
    const [canScrollDown, setCanScrollDown] = useState(false);
    /* Read after every render, so it asks for another only when the answer has
       changed: an update that changes nothing still counts towards React's limit
       on nested ones, and a long streamed reply reaches it. */
    const couldScrollDown = useRef(false);
    const updateJump = () => {
      const container = scrollRef.current;
      const content = contentRef.current;
      if (!container || !content) return;
      const remaining = content.offsetHeight - container.scrollTop - container.clientHeight;
      const next = remaining > JUMP_THRESHOLD_PX;
      if (next === couldScrollDown.current) return;
      couldScrollDown.current = next;
      setCanScrollDown(next);
    };

    /** Keep the internal ref (used for anchoring) while honouring a forwarded one. */
    const setRef = (node: HTMLDivElement | null) => {
      scrollRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    };

    /* The send choreography. On append, size the trailing spacer so the
       first new turn can sit exactly at the top of the viewport, then let
       the CSS scroll-behavior carry the animation. Content that later
       streams in below the viewport never moves the scroll position, so
       the anchored turn stays put while the response grows.

       The effect runs after every render and diffs the *DOM* child count —
       React.Children.count would count conditional `{x && ...}` slots that
       render nothing, drifting the anchor index off the real children. It
       is a layout effect so the spacer and scroll are in place before the
       appended turn ever paints — an ordinary effect lets one frame paint
       un-anchored first, which reads as a jitter on send. */
    /* A send can clamp the scroll position inside its own commit, before
       this effect runs. The mutation phase can force a layout partway
       through: removing a focused element is the case that bites (a
       QuestionCard's Send button, folded away in the same render that
       appends the reply). The DOM is half-updated at that moment, the range
       is briefly shorter, and a reader sitting at its very end is pulled up
       with it. Gliding from there reads as a stutter: the conversation drops
       a few hundred pixels, then rises. The clamp's own scroll event has not
       fired yet, so settledTop still holds where the reader really was, and
       the glide starts from that position instead. */
    const restoreClamp = (container: HTMLDivElement) => {
      const before = settledTop.current;
      if (container.scrollTop < before - 1) container.scrollTo({ top: before, behavior: 'instant' });
    };

    /** A new offset to anchor at, or none: the view rests on it once it arrives there. */
    const anchorAt = (top: number | null, turn: HTMLElement | null = null) => {
      anchorTop.current = top;
      anchorTurn.current = turn;
      holding.current = false;
      readerScrolls.current = false;
    };

    useLayoutEffect(() => {
      const container = scrollRef.current;
      const content = contentRef.current;
      const spacer = spacerRef.current;
      if (!container || !content || !spacer) return;

      const childCount = content.children.length;
      const previous = prevCount.current;
      const isFirstRun = !mounted.current;
      mounted.current = true;
      if (childCount === previous) return;
      prevCount.current = childCount;

      /* Bottom-up has no anchor and no spacer: a new turn lands at the
         bottom, and the view goes to meet it. */
      if (bottomUp) {
        anchorAt(null);
        spacer.style.height = '0px';
        if (childCount < previous) {
          container.scrollTo({ top: 0 });
          return;
        }
        if (childCount === 0 || !anchor) return;
        stuck.current = true;
        if (!isFirstRun) restoreClamp(container);
        // Restored transcripts open at the end instantly; a send glides.
        scrollToEnd(isFirstRun ? 'instant' : undefined);
        updateJump();
        return;
      }

      if (childCount < previous) {
        // Conversation reset — collapse the spacer and return to the top.
        anchorAt(null);
        spacer.style.height = '0px';
        container.scrollTo({ top: 0 });
        return;
      }
      if (isFirstRun) {
        /* Mounted with a restored transcript (the widget reopening on an
           existing conversation): open at the latest message, instantly —
           there is no send to choreograph. Re-establishing the anchor also
           restores the spacer's clamp protection for a still-live stream. */
        if (childCount > 0 && anchor) {
          const target = Math.max(0, content.offsetHeight - container.clientHeight);
          anchorAt(target);
          sizeSpacer();
          container.scrollTo({ top: target, behavior: 'instant' });
          holding.current = true;
          updateJump();
        }
        return;
      }
      if (!anchor) return;

      const contentStyle = getComputedStyle(content);
      const paddingTop = parseFloat(contentStyle.paddingTop) || 0;

      if (previous === 0) {
        /* First send into an empty thread: there is no scroll distance yet,
           so the send choreography is a transform instead — the new turn
           starts at composer level and floats up to the anchor position.
           The transition lives in the CSS; reduced motion zeroes it. */
        const target = content.children[0] as HTMLElement | undefined;
        if (!target) return;
        anchorAt(0);
        sizeSpacer();
        const paddingBottom = parseFloat(contentStyle.paddingBottom) || 0;
        const rise = Math.max(
          0,
          container.clientHeight - target.offsetHeight - paddingTop - paddingBottom,
        );
        content.style.transition = 'none';
        content.style.transform = `translateY(${rise}px)`;
        void content.offsetHeight; // flush, so the glide starts from the offset
        content.style.transition = '';
        content.style.transform = '';
        return;
      }

      const target = content.children[previous] as HTMLElement | undefined;
      if (!target) return;

      /* No intermediate zeroing: sizeSpacer measures the content directly,
         and collapsing the (still grown) spacer first would clamp the
         scroll position upward for the start of the glide — a flash of
         the earlier conversation before the new turn scrolls up. */
      const targetTop = pinnedTop(content, target);
      anchorAt(targetTop, target);
      sizeSpacer();
      // After sizing, so the range reaches back to where the reader was.
      restoreClamp(container);

      // No behavior option: the element's CSS scroll-behavior decides, so
      // the reduced-motion guard makes this instant without any JS branch.
      container.scrollTo({ top: targetTop });
    });

    /* Content streaming in below the fold changes what there is to scroll
       to without firing scroll or resize on the container itself. */
    useEffect(updateJump);

    /* The scrollbar shows only while scrolling is actually happening. */
    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
      onScroll?.(e);
      settledTop.current = e.currentTarget.scrollTop;
      const top = anchorTop.current;
      if (top != null) {
        const past = e.currentTarget.scrollTop - top;
        if (Math.abs(past) <= 1) {
          holding.current = true;
          readerScrolls.current = false;
        } else if (past > 0 || readerScrolls.current) {
          // A clamp only ever pulls up, so anything past the anchor is a scroll.
          holding.current = false;
        }
      }
      if (bottomUp) {
        const container = e.currentTarget;
        const atEnd =
          container.scrollHeight - container.scrollTop - container.clientHeight <= JUMP_THRESHOLD_PX;
        /* Only a move upward lets go: a glide down to the end passes
           through positions short of it, and must not count as leaving. */
        if (atEnd) stuck.current = true;
        else if (container.scrollTop < lastScrollTop.current) stuck.current = false;
        lastScrollTop.current = container.scrollTop;
      }
      updateJump();
      setScrolling(true);
      window.clearTimeout(settleTimer.current);
      settleTimer.current = window.setTimeout(
        () => setScrolling(false),
        MOTION_SCROLL_SETTLE_MS,
      );
    };

    /* Smooth via the container's CSS scroll-behavior; instant under
       reduced motion. Targets the bottom of the content column, not the
       scroll range — past it lies only the spacer's dead space. */
    const jumpToBottom = () => {
      const container = scrollRef.current;
      const content = contentRef.current;
      if (!container || !content) return;
      container.scrollTo({ top: content.offsetHeight - container.clientHeight });
    };

    useEffect(() => () => window.clearTimeout(settleTimer.current), []);

    const classes = [
      baseClass,
      bottomUp ? `${baseClass}--bottom-up` : '',
      scrolling ? `${baseClass}--scrolling` : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <div
        {...rest}
        ref={setRef}
        className={classes}
        role="region"
        aria-label={rest['aria-label'] ?? ariaLabel}
        tabIndex={0}
        onScroll={handleScroll}
      >
        <div ref={contentRef} className={`${baseClass}__content`}>
          {children}
        </div>
        <div ref={spacerRef} className={`${baseClass}__spacer`} aria-hidden="true" />
        <div className={`${baseClass}__jump-slot`} aria-hidden={!canScrollDown}>
          <button
            type="button"
            className={`${baseClass}__jump${canScrollDown ? ` ${baseClass}__jump--visible` : ''}`}
            tabIndex={canScrollDown ? 0 : -1}
            aria-label={jumpLabel}
            onClick={jumpToBottom}
          >
            <span className={`${baseClass}__jump-icon material-symbols-rounded`} aria-hidden="true">
              arrow_downward
            </span>
          </button>
        </div>
      </div>
    );
  },
);

ChatThread.displayName = 'ChatThread';
