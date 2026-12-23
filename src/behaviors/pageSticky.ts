'use client';

/**
 * A table's header and foot held in view against the page's own scroll, for one
 * with no frame of its own to scroll in: DataTable's `stickyHeader` and
 * `stickyFooter` without `maxHeight`, and Table's `stickyToPage`. Table.css
 * draws both (HELD AGAINST THE PAGE).
 *
 * Where the browser lets a frame scroll one way only (`overflow-x: auto` with
 * `overflow-y: clip`), CSS `position: sticky` does it: the frame scrolls
 * sideways, the header and the foot stick to the page, and the browser places
 * them as part of the scroll, so a fast one never leaves them behind. The
 * script then only measures the page's insets (`--ds-dt-stick-top`,
 * `--ds-dt-stick-bottom`), marked by `data-sticky-native` on the table and
 * `data-page-sticky` on its frame.
 *
 * Elsewhere any element that scrolls one way is a scroll container both ways,
 * so a sticky header would stick to the frame, which never scrolls up and
 * down, rather than to the page. There the header is shifted down and the
 * foot up by just enough to stay on screen, and no further than the table's
 * own rows.
 *
 * That shift is driven by the scroll itself where the browser can: a
 * scroll-driven animation on the page's scroller (`animation-timeline`), which
 * moves with the scroll in the same frame, so the header never trails it. The
 * script only measures, when the layout changes (never per scroll), where on
 * the page the shift starts and ends: `--ds-dt-head-from` and `-to`,
 * `--ds-dt-foot-from` and `-to`, and how far it runs, `--ds-dt-room`. A browser
 * without scroll-driven animations gets the shift written once a frame as the
 * page scrolls (`--ds-dt-head-shift`, `--ds-dt-foot-shift`), which works but
 * can trail the scroll by a frame. Either way a scroll renders nothing (the
 * rule every gesture on the site follows).
 *
 * Held, the header paints its surface up to the page's top (`--ds-dt-head-cover`),
 * under a bar the host pins there, which may be glass, so no row shows between
 * the bar and the header; and the table is marked `data-head-stuck` or
 * `data-foot-stuck`, which its CSS draws a shadow from.
 *
 * Where the page's top is: the nearest ancestor that scrolls, else the window,
 * less whatever the host pins over it, which a host says with
 * `--ds-sticky-top` (AppLayout sets it) and the table reads by measuring it.
 */

import { useEffect } from 'react';

/** The scroll timeline's name, set on the page's scroller while a table holds against it. */
const TIMELINE = '--ds-data-table-page';

/** The nearest ancestor that scrolls up and down, or null for the window. */
function scrollerOf(node: HTMLElement): HTMLElement | null {
  for (let el = node.parentElement; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    const { overflowY } = getComputedStyle(el);
    if (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') return el;
  }
  return null;
}

/** The host's `--ds-sticky-top` at this node, in pixels: a custom property computes to its source text, so it is measured on a probe. */
function stickyTopAt(node: HTMLElement): number {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;block-size:var(--ds-sticky-top, 0px);inline-size:0';
  node.appendChild(probe);
  const top = probe.getBoundingClientRect().height;
  probe.remove();
  return top;
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** Whether this browser runs animations on a scroll timeline. */
const scrollDriven = () => typeof CSS !== 'undefined' && CSS.supports('animation-timeline', `${TIMELINE}`);

let oneWay: boolean | undefined;

/** Whether this browser keeps a frame that scrolls sideways from being a scroll container up and down too. It has no `CSS.supports` test, as the values always parse, so it is read once off a probe. */
function scrollsOneWay(): boolean {
  if (oneWay === undefined) {
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;visibility:hidden;overflow-x:auto;overflow-y:clip';
    document.body.appendChild(probe);
    oneWay = getComputedStyle(probe).overflowY === 'clip';
    probe.remove();
  }
  return oneWay;
}

/**
 * Holds `table`'s header (`head`) and foot (`foot`) on screen while the page
 * scrolls. Does nothing when neither is asked for or there is no table.
 */
export function usePageSticky(table: HTMLTableElement | null, { head, foot }: { head: boolean; foot: boolean }) {
  useEffect(() => {
    if (!table || (!head && !foot)) return;
    const host = table.parentElement ?? table;
    const scroller = scrollerOf(host);
    const timelineHost = scroller ?? document.documentElement;
    const native = scrollsOneWay();
    const driven = !native && scrollDriven();
    let offset = 0;
    /* Where, in the scroller's own scroll offset, the header starts and stops holding, and the foot. */
    let headFrom = 0;
    let room = 0;
    let footTo = 0;
    let frame = 0;

    const scrollTop = () => (scroller ? scroller.scrollTop : window.scrollY);
    const viewTop = () => (scroller ? scroller.getBoundingClientRect().top : 0);
    const viewHeight = () => (scroller ? scroller.clientHeight : window.innerHeight);

    /* The marks a shadow and the cover read, from the scroll offset alone. */
    const mark = () => {
      const at = scrollTop();
      table.toggleAttribute('data-head-stuck', head && room > 0 && at > headFrom);
      table.toggleAttribute('data-foot-stuck', foot && room > 0 && at < footTo);
    };

    /* The shift itself, for a browser without scroll-driven animations. */
    const shift = () => {
      const at = scrollTop();
      table.style.setProperty('--ds-dt-head-shift', `${head ? clamp(at - headFrom, 0, room) : 0}px`);
      table.style.setProperty('--ds-dt-foot-shift', `${foot ? clamp(at - footTo, -room, 0) : 0}px`);
    };

    const measure = () => {
      offset = stickyTopAt(host);
      const rect = table.getBoundingClientRect();
      const headHeight = table.tHead?.getBoundingClientRect().height ?? 0;
      const footHeight = table.tFoot?.getBoundingClientRect().height ?? 0;
      room = Math.max(0, rect.height - headHeight - footHeight);
      const top = rect.top - viewTop() + scrollTop();
      headFrom = top - offset;
      footTo = top + rect.height - viewHeight();
      /* A scroll offset is never below zero, so a stretch that would start above the page's top starts at zero,
         at the shift the part already has there; each runs from that shift to its last. */
      const headStart = Math.max(0, headFrom);
      const footStart = Math.max(0, footTo - room);
      table.style.setProperty('--ds-dt-room', `${room}px`);
      table.style.setProperty('--ds-dt-head-from', `${headStart}px`);
      table.style.setProperty('--ds-dt-head-to', `${Math.max(headStart, headFrom + room)}px`);
      table.style.setProperty('--ds-dt-head-start', `${clamp(headStart - headFrom, 0, room)}px`);
      table.style.setProperty('--ds-dt-foot-from', `${footStart}px`);
      table.style.setProperty('--ds-dt-foot-to', `${Math.max(footStart, footTo)}px`);
      table.style.setProperty('--ds-dt-foot-start', `${clamp(footStart - footTo, -room, 0)}px`);
      table.style.setProperty('--ds-dt-head-cover', `${offset}px`);
      if (native) {
        /* A sticky box pins inside its scroller's own padding, so that comes off to reach the scroller's edges. */
        const pad = scroller ? getComputedStyle(scroller) : null;
        table.style.setProperty('--ds-dt-stick-top', `${offset - (pad ? parseFloat(pad.paddingTop) : 0)}px`);
        table.style.setProperty('--ds-dt-stick-bottom', `${pad ? -parseFloat(pad.paddingBottom) : 0}px`);
      } else if (!driven) shift();
      mark();
    };

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!native && !driven) shift();
        mark();
      });
    };

    if (native) {
      host.setAttribute('data-page-sticky', '');
      table.setAttribute('data-sticky-native', '');
    }
    if (driven) {
      timelineHost.style.setProperty('scroll-timeline', `${TIMELINE} block`);
      table.setAttribute('data-sticky-timeline', '');
    }
    const target: HTMLElement | Window = scroller ?? window;
    target.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure);
    /* The table's own size, and anything above it that moves it down the page. */
    const observer = new ResizeObserver(measure);
    observer.observe(table);
    const content = scroller ? scroller.firstElementChild : document.body;
    if (content) observer.observe(content);
    measure();
    return () => {
      target.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
      for (const name of ['--ds-dt-head-shift', '--ds-dt-foot-shift', '--ds-dt-head-cover', '--ds-dt-room', '--ds-dt-head-from', '--ds-dt-head-to', '--ds-dt-foot-from', '--ds-dt-foot-to', '--ds-dt-head-start', '--ds-dt-foot-start', '--ds-dt-stick-top', '--ds-dt-stick-bottom']) table.style.removeProperty(name);
      for (const name of ['data-head-stuck', 'data-foot-stuck', 'data-sticky-timeline', 'data-sticky-native']) table.removeAttribute(name);
      host.removeAttribute('data-page-sticky');
      /* The timeline stays on a scroller another held table still reads; a name with no animation on it costs nothing. */
    };
  }, [table, head, foot]);
}

/**
 * The foot's row as tall as the table's body rows: a body row may hold marks
 * and badges taller than a total's text, and a shorter foot under them reads
 * as a different kind of row. Measures the first body row whenever the body
 * resizes and writes its height to the table (`--ds-dt-body-row-height`),
 * which the foot's row takes as its height.
 */
export function useFootRowHeight(table: HTMLTableElement | null, enabled: boolean) {
  useEffect(() => {
    if (!table || !enabled) return;
    const body = table.tBodies[0];
    if (!body) return;
    const measure = () => {
      const row = Array.from(body.rows).find((candidate) => candidate.cells.length > 1);
      if (row) table.style.setProperty('--ds-dt-body-row-height', `${row.getBoundingClientRect().height}px`);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(body);
    measure();
    return () => {
      observer.disconnect();
      table.style.removeProperty('--ds-dt-body-row-height');
    };
  }, [table, enabled]);
}
