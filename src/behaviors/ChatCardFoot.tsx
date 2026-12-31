'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import './chat-card.css';

/**
 * A chat card's foot: the one row its buttons stand in, whichever card draws
 * it (ActionCard's answers and ways on, InterruptCard's options, MessageCard's
 * actions). Every button leads with its icon, and the row keeps to one line:
 * when the buttons with their icons ask for more room than the card has, the
 * icons step aside and the words alone answer, and they come back when the
 * room does. Only a row too long for its words alone takes a second line,
 * each button whole.
 *
 * The measure is the row's own: what its buttons ask for while drawn whole,
 * against the width the card gives it, read when that width changes and kept
 * in state only as it crosses. So it holds for any label (a record's name is
 * as long as its owner made it), which a fixed width never did.
 *
 * A client island of its own, so the cards that draw it stay hook-free and
 * render from a Server Component, where the row is drawn whole first.
 * Internal to the package.
 */
export function ChatCardFoot({ className = '', children, ...rest }: React.ComponentPropsWithoutRef<'div'>) {
  const foot = useRef<HTMLDivElement | null>(null);
  /* What the row asks for with every icon shown, in pixels. */
  const needed = useRef(0);
  const [bare, setBare] = useState(false);

  useLayoutEffect(() => {
    const row = foot.current;
    if (!row || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      const style = getComputedStyle(row);
      /* The attribute is present and empty when the icons are aside, so it is asked for by name. */
      if (!('bare' in row.dataset)) {
        /* The boxes of its buttons, never the row's scroll width, which a wrapped row does not have. */
        const buttons = [...row.children] as HTMLElement[];
        needed.current = buttons.reduce((sum, button) => sum + button.offsetWidth, 0) + (parseFloat(style.columnGap) || 0) * Math.max(0, buttons.length - 1);
      }
      const room = row.clientWidth - (parseFloat(style.paddingInlineStart) || 0) - (parseFloat(style.paddingInlineEnd) || 0);
      /* Half a pixel of slack: a row that fits exactly reads a fraction over at some zooms. */
      setBare(needed.current > room + 0.5);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    /* Different buttons, or different words on them, ask for a different width: drawn whole again, then measured. */
    const changes = typeof MutationObserver === 'undefined' ? null : new MutationObserver(() => ('bare' in row.dataset ? setBare(false) : measure()));
    changes?.observe(row, { childList: true, subtree: true, characterData: true });
    return () => {
      observer.disconnect();
      changes?.disconnect();
    };
    /* Measured again whenever the icons come back, so a row that still does not fit sets them aside on the same measure. */
  }, [bare]);

  /* An icon drawn before its font arrives is as wide as its name, so a row measured then asks for far more than it needs: once the fonts are in, it is drawn whole and measured again. */
  useEffect(() => {
    const fonts = document.fonts;
    if (!fonts) return;
    const again = () => setBare(false);
    fonts.addEventListener('loadingdone', again);
    return () => fonts.removeEventListener('loadingdone', again);
  }, []);

  return (
    <div {...rest} ref={foot} className={['ds-chat-card-foot', className].filter(Boolean).join(' ')} data-bare={bare ? '' : undefined}>
      {children}
    </div>
  );
}
