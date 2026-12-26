'use client';

/**
 * A line of text that changes in place: the one way the library shows that
 * what a label names has moved on. When `text` changes, the old words rise
 * and fade out while the new ones rise in behind them, one continuous upward
 * motion; with `sweep`, a single shimmer then passes across the new words
 * once, so a change the reader did not make (the page they moved to, the rows
 * they ticked) is noticed without being announced twice.
 *
 * The first render never animates: only a change does. Only strings swap; a
 * host with markup of its own renders it as it is. A change that lands
 * mid-swap restarts the swap from the words on screen.
 *
 * The motion lives on modifier classes that come off once it settles, never on
 * the resting text. A host with a text effect of its own (AgentStatus's
 * working shimmer) puts it on the line through `textClassName`, never on an
 * element around the swap: each line clips its overflow, and WebKit does not
 * paint such a descendant into an ancestor's `background-clip: text`, which
 * leaves the words invisible. It stands the effect down while
 * `onSwappingChange` reports true, so the swap's animation has the line.
 *
 * Colours: the sweep runs from `--ds-text-swap-base` (the text's resting
 * colour, which the host sets to its own, since a clipped gradient cannot read
 * `currentColor`) to `--ds-text-swap-sweep`. Timing is the motion tokens', so
 * reduced motion settles it at once.
 *
 * Internal to the library (not a published subpath). design.md's Components
 * intro names it among the shared primitives, and
 * scripts/validate-shared-primitives.mjs holds the swap's classes to this
 * module.
 */

import { useLayoutEffect, useRef, useState, type AnimationEvent } from 'react';
import './text-swap.css';

export interface TextSwapProps {
  /** The words to show. A change swaps them; the first render does not. */
  text: string;
  /** After a swap, pass one shimmer across the new words. */
  sweep?: boolean;
  /** A class on the root, for the host's own placement. */
  className?: string;
  /** A class on each line of text, for the host's own truncation or type. */
  textClassName?: string;
  /** Told when a swap starts and when it settles, for a host whose own effect must stand down meanwhile. */
  onSwappingChange?: (swapping: boolean) => void;
}

export function TextSwap({ text, sweep = false, className, textClassName, onSwappingChange }: TextSwapProps) {
  const [outgoing, setOutgoing] = useState<string | null>(null);
  const [sweeping, setSweeping] = useState(false);
  const shown = useRef(text);

  /* Before the browser paints, or the new words show at rest for a frame before they roll in. */
  useLayoutEffect(() => {
    if (shown.current === text) return;
    setOutgoing(shown.current);
    setSweeping(false);
    shown.current = text;
  }, [text]);

  const swapping = outgoing !== null;
  /* Before the browser paints, so a host never shows a frame of its resting
     effect on a line that is already swapping. */
  useLayoutEffect(() => {
    onSwappingChange?.(swapping);
  }, [swapping, onSwappingChange]);

  const settle = (event: AnimationEvent<HTMLSpanElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.animationName === 'ds-text-swap-in') {
      setOutgoing(null);
      if (sweep) setSweeping(true);
    } else if (event.animationName === 'ds-text-swap-sweep') {
      setSweeping(false);
    }
  };

  const line = (modifier: string) => ['ds-text-swap__text', modifier, textClassName].filter(Boolean).join(' ');
  return (
    <span className={['ds-text-swap', className].filter(Boolean).join(' ')}>
      {swapping && (
        <span className={line('ds-text-swap__text--out')} aria-hidden="true">
          {outgoing}
        </span>
      )}
      <span
        key={text}
        className={line(swapping ? 'ds-text-swap__text--in' : sweeping ? 'ds-text-swap__text--sweep' : '')}
        onAnimationEnd={settle}
      >
        {text}
      </span>
    </span>
  );
}
