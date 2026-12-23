"use client";

/**
 * How every page of the Rift demo arrives. The page is on screen at once: its
 * titles and controls rise in as the site's own pages do, and every part worked
 * out from the ledger holds its place in its own shape (each component's
 * `loading`). Then the figures, charts and rows rise in over it, one part after
 * another.
 *
 * `PageArrival` wraps the page, once per page (RiftDemoFrame), and works the
 * ledger out in a task of its own, so the placeholders paint before the sums
 * hold the thread. That happens once a visit: from then on the figures are at
 * hand, so every page opens with them in place and rises in as one, with no
 * placeholder. `Arrives` is one part: it is handed whether to draw itself
 * loading. No time is added beyond the stagger, and nothing replays once a part is in:
 * a filter, a sort or an edit changes it in place. Outside a PageArrival (the
 * record panel, Fernwork Studio, the merchant board) a part is simply there.
 *
 * The motion is arrival.module.css.
 */

import { createContext, startTransition, useContext, useEffect, useLayoutEffect, useMemo, useState, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { MOTION_CHART_ENTRANCE_MS, MOTION_HOVER_QUICK_SHOW_DELAY_MS } from "rift-ds/tokens/motion";
import { builtLedgerRows, ledgerRows } from "@/data/order-ledger";
import styles from "./arrival.module.css";

/** Between one part and the next: the step the site's own entrances take (`.animate-delay-1` in globals.css). */
const STEP_MS = MOTION_HOVER_QUICK_SHOW_DELAY_MS;
/** The parts past this one come in together, so a long page is never waited for. */
const LAST_STEP = 6;
/** How long a part's rise can take, its last row included; after it, new rows (a page turned, a sort) are drawn in place. */
const RISE_MS = MOTION_CHART_ENTRANCE_MS * 3;

const Arrival = createContext<{ ready: boolean } | null>(null);

const never = () => () => {};
/**
 * True while the browser takes over the server's page. The server always draws a page waiting, so until this is false a part draws
 * itself waiting too, even with the rows at hand: a page that reads the ledger as it renders (a record's) can have built it
 * before React has finished matching the page to what was served.
 */
const useHydrating = () => useSyncExternalStore(never, () => false, () => true);

/** One page's arrival. Keyed by the page, so each opens afresh; `page` is the element that holds it (`arrivalPage`). */
export function PageArrival({ page, children }: { page: RefObject<HTMLElement | null>; children: ReactNode }) {
  const hydrating = useHydrating();
  const [loaded] = useState(() => !hydrating && builtLedgerRows() !== null);
  const [ready, setReady] = useState(loaded);
  /* Before the page paints: whether it rises as one, or part by part as it loads. */
  useLayoutEffect(() => {
    page.current?.toggleAttribute("data-loaded", loaded);
  }, [page, loaded]);
  useEffect(() => {
    if (loaded) return;
    let task = 0;
    const frame = requestAnimationFrame(() => {
      task = window.setTimeout(() => {
        ledgerRows();
        startTransition(() => setReady(true));
      });
    });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(task);
    };
  }, [loaded]);
  return <Arrival.Provider value={useMemo(() => ({ ready }), [ready])}>{children}</Arrival.Provider>;
}

/** Whether the page's rows can be read yet: false only while a page is arriving. */
export function useArrived() {
  const page = useContext(Arrival);
  const hydrating = useHydrating();
  return !page || (page.ready && !hydrating);
}

/** One part of a page. `order` is its place in the cascade; `children` draws it, loading or not. */
export function Arrives({ order = 0, className, children }: { order?: number; className?: string; children: (loading: boolean) => ReactNode }) {
  const arrived = useArrived();
  const [phase, setPhase] = useState<"waiting" | "rising" | "in">(arrived ? "in" : "waiting");
  const go = arrived && phase === "waiting";
  useEffect(() => {
    if (!go) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setPhase("rising"), still ? 0 : Math.min(order, LAST_STEP) * STEP_MS);
    return () => clearTimeout(timer);
  }, [go, order]);
  useEffect(() => {
    if (phase !== "rising") return;
    const timer = setTimeout(() => setPhase("in"), RISE_MS);
    return () => clearTimeout(timer);
  }, [phase]);
  return (
    <div className={className ? `${styles.part} ${className}` : styles.part} data-arrival={phase}>
      {children(phase === "waiting")}
    </div>
  );
}

/** Marks a page block whose parts arrive on their own: the block holds still and only its heading rises (`arrivalHead`). */
export const arrivalBlock = { "data-arrival-block": "" };
/** A block that never moves, whichever way the page arrives, for one with a PageBackdrop: the scene is placed against the page's
    column, and a block being moved becomes what it is placed against, so the scene would jump in width as the rise ends. Its
    `arrivalParts` rise instead. */
export const arrivalStill = { "data-arrival-block": "still" };
export const arrivalHead = styles.head;
/** On an element whose children rise one after another: the greeting, its composer, its starters. */
export const arrivalParts = styles.parts;
/** A page's own top-level blocks, on the element that holds them. */
export const arrivalPage = styles.page;
