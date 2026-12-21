'use client';

/**
 * The trail through a panel whose content links on to more content: what
 * the reader opened from inside it, in order, ending on what is in view.
 *
 * A record's panel links to other records (a client's invoices). A press on
 * one opens it in the same panel, and without a trail the reader has no way
 * back to where they were. The rule is the same wherever it is drawn
 * (Drawer's `breadcrumb`, an app bar's trail, a page header):
 *
 * - A press from outside the panel opens an item and starts the trail
 *   afresh (`open`).
 * - A press inside the panel steps into an item (`into`): it joins the end
 *   of the trail, or, when the trail already holds it, the trail is cut
 *   back to it. That one rule serves a link in the content and a crumb
 *   alike, so a crumb needs no handler of its own.
 * - Closing the panel ends the trail (`close`).
 *
 * `same` says when two items are the same thing (`Object.is` by default; an
 * app's records are usually the same when their kind and id match). The
 * pure functions are exported beside the hook for a host that keeps the
 * trail in state of its own, such as a trail that belongs to a route:
 * `trailTo` cuts a trail back to an item, `stepInto` is the rule above, and
 * `trailCrumbs` writes a trail as breadcrumb items, each a link but the
 * last, which is where the reader is.
 *
 *   const { trail, current, open, into, close } = useTrail<RecordRef>(sameRecord);
 *   <Drawer open={Boolean(current)} onOpenChange={(next) => !next && close()}
 *     breadcrumb={trailCrumbs(trail, { label: nameOf, href: pathOf })}
 *     linkComponent={LinkThatStepsInto} … />
 *
 * design.md's Drawer spec ("A panel whose content links on keeps the way
 * back") owns the contract.
 */
import { useCallback, useMemo, useState } from 'react';

/** When two items of a trail are the same thing. */
export type SameTrailItem<T> = (a: T, b: T) => boolean;

/** A trail as a breadcrumb draws it: Breadcrumb's own item shape. */
export type TrailCrumb = { label: string; href?: string };

/** The trail cut back to end on `item`, or null when the trail does not hold it. */
export function trailTo<T>(trail: readonly T[], item: T, same: SameTrailItem<T> = Object.is): readonly T[] | null {
  const at = trail.findIndex((step) => same(step, item));
  return at < 0 ? null : trail.slice(0, at + 1);
}

/** The trail after a press on `item` from inside the panel: cut back to it when the trail holds it, with it added when not. */
export function stepInto<T>(trail: readonly T[], item: T, same: SameTrailItem<T> = Object.is): readonly T[] {
  return trailTo(trail, item, same) ?? [...trail, item];
}

/** The trail as breadcrumb items: every step a link to its `href` but the last, which is the one in view. */
export function trailCrumbs<T>(trail: readonly T[], write: { label: (item: T) => string; href: (item: T) => string }): TrailCrumb[] {
  return trail.map((item, i) => (i < trail.length - 1 ? { label: write.label(item), href: write.href(item) } : { label: write.label(item) }));
}

export interface Trail<T> {
  /** Every item opened from inside the panel, in order, ending on the one in view. Empty while the panel is closed. */
  trail: readonly T[];
  /** The item in view, or null while the panel is closed. */
  current: T | null;
  /** Opens an item from outside the panel: the trail starts afresh on it. */
  open: (item: T) => void;
  /** Steps into an item from inside the panel: it joins the trail, or the trail is cut back to it. */
  into: (item: T) => void;
  /** Closes the panel and ends the trail. */
  close: () => void;
}

const NO_ITEMS: readonly never[] = [];

export function useTrail<T>(same: SameTrailItem<T> = Object.is): Trail<T> {
  const [trail, setTrail] = useState<readonly T[]>(NO_ITEMS);
  const open = useCallback((item: T) => setTrail([item]), []);
  const into = useCallback((item: T) => setTrail((was) => stepInto(was, item, same)), [same]);
  const close = useCallback(() => setTrail(NO_ITEMS), []);
  return useMemo(() => ({ trail, current: trail.at(-1) ?? null, open, into, close }), [trail, open, into, close]);
}
