'use client';

import React, { useCallback, useLayoutEffect, useRef } from 'react';

type ActionCardRootProps = React.ComponentPropsWithRef<'div'> & {
  /** Where the change stands: when it moves on, focus this card is holding moves to Undo. */
  status: string;
};

/**
 * ActionCard's root element, and the one place its focus rule is written: a card
 * that takes a button away takes on the focus the button held.
 *
 * The reader's own press (Confirm, Always allow, Dismiss, Undo) settles the card,
 * at once or when the host's work is done, and the button they pressed goes with
 * it. Focus then goes to Undo where the card offers it, else to the card itself,
 * never to the page's `<body>`. A reader who has moved on meanwhile, to the
 * composer or by pressing elsewhere, is left where they are.
 *
 * A client island of its own, so ActionCard stays hook-free and its records render
 * from a Server Component. Internal to the package.
 */
export function ActionCardRoot({ status, ref, onFocus, onBlur, onClick, ...rest }: ActionCardRootProps) {
  const root = useRef<HTMLDivElement | null>(null);
  /* What the reader is on in this card: the last thing focused or pressed (Safari focuses no button it is clicked on). */
  const held = useRef<Element | null>(null);
  /* Set while the card itself stands in for a button that went. */
  const standingIn = useRef(false);
  const drawn = useRef(status);

  useLayoutEffect(() => {
    const card = root.current;
    const settled = drawn.current !== status;
    drawn.current = status;
    if (!card) return;
    const active = document.activeElement;
    const dropped = held.current !== null && !held.current.isConnected && (active === null || active === document.body);
    /* Always allow can go before the change it allows is made: the card waits for it, then hands on to Undo. */
    if (!dropped && !(settled && standingIn.current && active === card)) return;
    const undo = card.querySelector<HTMLElement>('.ds-action-card__undo');
    (undo ?? card).focus({ preventScroll: true });
    standingIn.current = !undo;
  });

  const setRef = useCallback(
    (node: HTMLDivElement | null) => {
      root.current = node;
      if (typeof ref === 'function') return ref(node);
      if (ref) ref.current = node;
    },
    [ref]
  );

  return (
    <div
      {...rest}
      ref={setRef}
      onFocus={(event) => {
        held.current = event.target;
        onFocus?.(event);
      }}
      onBlur={(event) => {
        /* Moved on, unless it is the whole window that lost focus. React sends no blur for a node it removes. */
        if (document.hasFocus() && !event.currentTarget.contains(event.relatedTarget)) {
          held.current = null;
          standingIn.current = false;
        }
        onBlur?.(event);
      }}
      onClick={(event) => {
        const button = (event.target as Element).closest('button, a');
        if (button) held.current = button;
        onClick?.(event);
      }}
    />
  );
}
