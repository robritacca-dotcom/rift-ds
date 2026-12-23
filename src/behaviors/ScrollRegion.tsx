'use client';

/**
 * A scroll container that is a keyboard stop only while it actually
 * scrolls. A table wider than its column scrolls sideways, and a keyboard
 * user can only scroll what can take focus, so while it overflows the
 * wrapper becomes `role="region"`, named by the caption inside it, with
 * `tabIndex={0}`. While it fits it is a plain div: a focus stop that
 * scrolls nothing would only be one more Tab press. Overflow is measured
 * on mount and whenever the wrapper or its content resizes, sideways, and
 * down as well when the owner says its rows scroll (`vertical`).
 *
 * It also says which way there is more to see: while content is scrolled
 * out of sight toward the start it carries `data-scroll-start`, toward the
 * end `data-scroll-end` (logical sides, so they follow the reading
 * direction). The attributes are written straight to the node on scroll,
 * never through React state, and draw nothing by themselves: the owner's
 * stylesheet turns them into its scroll cue (Table.css fades the edge).
 *
 * Internal to the library (not a published subpath); Table's bordered
 * wrapper is the first user, so Table itself stays server-renderable.
 */

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export function ScrollRegion({
  className,
  style,
  children,
  vertical = false,
  holdsFirst = false,
  onNode,
}: {
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  /** Its content scrolls down inside it too, so taller content makes it a keyboard stop. */
  vertical?: boolean;
  /** Its first column stays put while the others scroll under it: the column's width is written to `--ds-scroll-held`, for the owner to keep focus clear of it. */
  holdsFirst?: boolean;
  /** Hands the scrolling element to its owner (a virtualised table scrolls its rows inside it). */
  onNode?: (node: HTMLDivElement | null) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Stable, so the owner hears of the node once, not on every render.
  const setNode = useCallback(
    (node: HTMLDivElement | null) => {
      ref.current = node;
      onNode?.(node);
    },
    [onNode],
  );
  const captionId = useId();
  const [overflows, setOverflows] = useState(false);
  const [labelledBy, setLabelledBy] = useState<string | undefined>();

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const caption = node.querySelector('caption');
    if (caption) {
      if (!caption.id) caption.id = captionId;
      setLabelledBy(caption.id);
    }
    // scrollLeft runs negative in a right-to-left container, so its size
    // is the distance from the start edge in either direction.
    const mark = () => {
      const hidden = node.scrollWidth - node.clientWidth;
      const from = Math.abs(node.scrollLeft);
      node.toggleAttribute('data-scroll-start', hidden > 1 && from > 1);
      node.toggleAttribute('data-scroll-end', hidden > 1 && from < hidden - 1);
    };
    const measure = () => {
      setOverflows(node.scrollWidth > node.clientWidth + 1 || (vertical && node.scrollHeight > node.clientHeight + 1));
      mark();
      const held = holdsFirst ? node.querySelector('tr > :first-child') : null;
      if (held) node.style.setProperty('--ds-scroll-held', `${held.getBoundingClientRect().width}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    if (node.firstElementChild) observer.observe(node.firstElementChild);
    node.addEventListener('scroll', mark, { passive: true });
    return () => {
      observer.disconnect();
      node.removeEventListener('scroll', mark);
    };
  }, [captionId, vertical, holdsFirst]);

  return (
    <div
      ref={setNode}
      className={className}
      style={style}
      role={overflows ? 'region' : undefined}
      aria-labelledby={overflows ? labelledBy : undefined}
      tabIndex={overflows ? 0 : undefined}
    >
      {children}
    </div>
  );
}
