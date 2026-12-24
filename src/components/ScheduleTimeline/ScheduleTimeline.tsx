'use client';

/**
 * The people timeline: one row per person, grouped by team, on one
 * continuous time axis that runs across a few days. The view a desk
 * calendar's scheduling assistant takes.
 *
 * - A sticky name column (a find-a-time checkbox when `onFreePress` is set,
 *   the portrait, the name and the role) and a sticky header (each day, its
 *   hour ticks), inside one scroller that scrolls both ways.
 * - Each row's events are laid out by `layoutLanes` with time running
 *   across: overlapping events stack in lanes, and a row grows by a lane
 *   rather than squeezing. A box is never narrower than MIN_BOX_PX, and the
 *   layout counts that width, so a short event drawn wider than its time
 *   never covers its neighbour.
 * - Off hours (outside a person's working hours, and their days off) are a
 *   hatch under the row; where every chosen person is free, their rows show
 *   a band and the find-a-time row offers each band as a button.
 * - A one-day axis can be cut to `startHour` and `endHour`, so a page can
 *   stack a day after a day, each filling its width.
 * - `zoomHours` is how many hours the visible track holds; the axis is the
 *   whole window at every zoom, and a zoom keeps the time at the start of
 *   the view where it was.
 *
 * Drags go through the shared schedule drag session: the ghost is written
 * through refs at most once a frame, and the host hears once, on release.
 */

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import '../../behaviors/schedule-accent.css';
import './ScheduleTimeline.css';
import { isRtl, logicalArrowKey } from '../../behaviors/direction';
import { useLocale } from '../../behaviors/LocaleProvider';
import { edgeScroll, useScheduleDrag } from '../../behaviors/useScheduleDrag';
import { useScheduleNow } from '../../behaviors/useScheduleNow';
import { commonFree, workingFor } from '../../schedule/availability';
import { scheduleFormat } from '../../schedule/format';
import { layoutLanes } from '../../schedule/lanes';
import { eventsFor, type ResolvedEvent, type ScheduleCalendar, type SchedulePerson } from '../../schedule/model';
import { DAY_MINUTES, clip, dayString, gaps, snap, startOfDay, toStamp, type Interval, type Stamp } from '../../schedule/time';
import { Avatar } from '../Avatar/Avatar';
import { Checkbox } from '../Checkbox/Checkbox';
import { Popover } from '../Popover/Popover';

/** The narrowest an event box is drawn, in CSS pixels: a grip at each end and the accent between. */
const MIN_BOX_PX = 24;
/** The least room an hour label needs; the tick interval grows until a label has it. */
const TICK_ROOM_PX = 56;
/** A zoom spreads its hours over at least this much track, so on a phone a zoom
 * still reads (a 12-hour view shows about three hours and pans for the rest)
 * rather than squeezing a day into slivers; also the guess before the first measure. */
const MIN_TRACK_PX = 960;
/** The same floor for a one-day axis cut to its hours: it holds fewer of them, so it fits a narrow column before it pans. */
const MIN_HOUR_PX = 44;
const TICK_STEPS = [1, 2, 3, 6, 12, 24];

/** Props owned by ScheduleTimeline itself — everything else falls through to the wrapper. */
type ScheduleTimelineOwnProps = {
  /** The people, one row each, in order; consecutive people with the same `team` sit under one heading. */
  people: SchedulePerson[];
  /** The calendars, which say whose calendar an event is on (`ownerId`). */
  calendars: ScheduleCalendar[];
  /** Every event, resolved (`resolveEvents` from `rift-ds/schedule`); each row shows the ones its person owns or is a guest of. */
  events: ResolvedEvent[];
  /** The first day on the axis, as `YYYY-MM-DD`. */
  from: string;
  /** How many days the axis covers from `from`. */
  days?: number;
  /** The hour a one-day axis starts at (0 to 23), so a day's work fills the track with nothing to pan past. Read only when `days` is 1; a longer axis runs whole days. */
  startHour?: number;
  /** The hour a one-day axis ends at (1 to 24). Read only when `days` is 1. An event outside the hours shown is not drawn. */
  endHour?: number;
  /** How many hours the visible track holds: the zoom. The axis is always every day; the rest pans. Defaults to 12. */
  zoomHours?: number;
  /**
   * Now, as `YYYY-MM-DDTHH:mm`, which marks today and draws the now line.
   * Unset, the device's clock, read in the browser only.
   */
  now?: string;
  /** The minutes a drag, a press or a key snaps an event to. Defaults to 15. */
  step?: number;
  /** How long an event a plain press on empty time makes, in minutes. Defaults to 30. */
  defaultMinutes?: number;
  /** The hour of today (or of the first day, when today is not on the axis) the view opens at. Defaults to 8. */
  scrollToHour?: number;
  /** Fills the height its container gives it; otherwise the timeline is at most the smaller of `44rem` and most of the screen. */
  fit?: boolean;
  /** The event whose panel is open, or null. Controlled with `onOpenEventIdChange`. A shared event opens in the row it was pressed in. */
  openEventId?: string | null;
  /** The event open at first, when uncontrolled. */
  defaultOpenEventId?: string | null;
  /** Called when an event is pressed open or its panel closes. */
  onOpenEventIdChange?: (id: string | null) => void;
  /** What a pressed event's Popover shows. Unset, a press only sets the open event, for a host that shows it elsewhere (a sheet). */
  renderEventPanel?: (event: ResolvedEvent) => React.ReactNode;
  /** An event moved or resized in time, by a drag or a key, heard once on release. Unset, events do not move. */
  onEventChange?: (id: string, start: Stamp, end: Stamp) => void;
  /** An event on its owner's row dragged (or keyed with Alt+Up or Alt+Down) onto another person's row: hand it to them. An event on someone else's calendar stays on its row. */
  onEventReassign?: (id: string, start: Stamp, end: Stamp, personId: string) => void;
  /** A new event drawn on a person's empty time, or made by a plain press when `onEmptyPress` is unset. */
  onEventCreate?: (start: Stamp, end: Stamp, personId: string) => void;
  /** Takes a plain press on empty time instead of `onEventCreate` (a drag still creates): the slot it would make, and where the pointer went down. */
  onEmptyPress?: (start: Stamp, end: Stamp, personId: string, x: number, y: number) => void;
  /** The focused event's Delete key. Unset, Delete does nothing. */
  onEventDelete?: (id: string) => void;
  /** An event being made that is not saved yet: drawn dashed, and never dragged or keyed. */
  draftEventId?: string;
  /** The people find-a-time looks across. Controlled with `onChosenIdsChange`. */
  chosenIds?: string[];
  /** The people chosen at first, when uncontrolled. */
  defaultChosenIds?: string[];
  /** Called when a person's checkbox changes the chosen people. */
  onChosenIdsChange?: (ids: string[]) => void;
  /** The shortest stretch of shared free time find-a-time offers, in minutes. Defaults to 30. */
  minFreeMinutes?: number;
  /** A free band pressed: book it. Set, every row gets its find-a-time checkbox and the find-a-time row shows. */
  onFreePress?: (start: Stamp, end: Stamp, personIds: string[]) => void;
  /** Turns drags, keys, grips and creating off; events still open. */
  readOnly?: boolean;
  /** Drops the frame (border, corner and fill), for a host that supplies its own surface. */
  bare?: boolean;
  /** The locale times and dates are written in. Defaults to the nearest LocaleProvider's, else `en-US`. */
  locale?: string;
  /** The corner's count of people. */
  peopleCountLabel?: (count: number) => string;
  /** A person's find-a-time checkbox's accessible name. */
  chooseLabel?: (name: string) => string;
  /** The find-a-time row's name. */
  findTimeLabel?: string;
  /** The find-a-time row's line while fewer than two people are chosen. */
  findTimeHintLabel?: string;
  /** The find-a-time row's line once two or more are chosen: how many free bands, for how many people. */
  freeCountLabel?: (free: number, chosen: number) => string;
  /** A free band's accessible name, given its day and times. */
  bookLabel?: (when: string) => string;
  /** The title an event with none is shown with. */
  untitledLabel?: string;
  /** Added to a tentative event's accessible name. */
  tentativeLabel?: string;
  /** Extra classes on the root. */
  className?: string;
};

export interface ScheduleTimelineProps
  extends ScheduleTimelineOwnProps,
    Omit<React.ComponentPropsWithRef<'div'>, keyof ScheduleTimelineOwnProps> {}

type RowPoint = { row: number; stamp: Stamp };

export function ScheduleTimeline({
  people,
  calendars,
  events,
  from,
  days: dayCount = 7,
  startHour = 0,
  endHour = 24,
  zoomHours = 12,
  now: nowProp,
  step = 15,
  defaultMinutes = 30,
  scrollToHour = 8,
  fit = false,
  openEventId: openProp,
  defaultOpenEventId = null,
  onOpenEventIdChange,
  renderEventPanel,
  onEventChange,
  onEventReassign,
  onEventCreate,
  onEmptyPress,
  onEventDelete,
  draftEventId,
  chosenIds: chosenProp,
  defaultChosenIds = [],
  onChosenIdsChange,
  minFreeMinutes = 30,
  onFreePress,
  readOnly = false,
  bare = false,
  locale: localeProp,
  peopleCountLabel = (count) => `${count} people`,
  chooseLabel = (name) => `Find a time with ${name}`,
  findTimeLabel = 'Find a time',
  findTimeHintLabel = 'Choose two or more people',
  freeCountLabel = (free, chosen) => `${free} free for all ${chosen}`,
  bookLabel = (when) => `Book ${when}`,
  untitledLabel = '(No title)',
  tentativeLabel = 'tentative',
  className = '',
  style,
  ref,
  ...rest
}: ScheduleTimelineProps) {
  const locale = useLocale(localeProp);
  const format = useMemo(() => scheduleFormat(locale), [locale]);
  const now = useScheduleNow(nowProp, 'minute');

  const [openOwn, setOpenOwn] = useState<string | null>(defaultOpenEventId);
  const openId = openProp !== undefined ? openProp : openOwn;
  // The row a shared event was pressed open in; it shows in every guest's row.
  const [openRow, setOpenRow] = useState<number | null>(null);
  const setOpen = (id: string | null, row: number | null) => {
    setOpenRow(row);
    if (openProp === undefined) setOpenOwn(id);
    onOpenEventIdChange?.(id);
  };

  const [chosenOwn, setChosenOwn] = useState<string[]>(defaultChosenIds);
  const chosen = chosenProp ?? chosenOwn;
  const setChosen = (ids: string[]) => {
    if (chosenProp === undefined) setChosenOwn(ids);
    onChosenIdsChange?.(ids);
  };

  const rootRef = useRef<HTMLDivElement | null>(null);
  const setRef = (node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };
  const scrollerRef = useRef<HTMLDivElement>(null);
  const cornerRef = useRef<HTMLDivElement>(null);
  const rowsRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const ghostTextRef = useRef<HTMLSpanElement>(null);
  const hoverRef = useRef<HTMLDivElement>(null);
  const hoverTextRef = useRef<HTMLSpanElement>(null);
  // An event a key moved remounts in its new place, and focus follows it there.
  const refocus = useRef<string | null>(null);
  useEffect(() => {
    const key = refocus.current;
    if (!key) return;
    refocus.current = null;
    rootRef.current?.querySelector<HTMLElement>(`[data-event-key="${CSS.escape(key)}"]`)?.focus();
  });

  const firstDay = toStamp(from) ?? 0;
  // Only a one-day axis is cut to its hours; whole days keep the day columns and the day lines in step.
  const oneDay = dayCount <= 1;
  const fromHour = oneDay ? Math.max(0, Math.min(23, Math.floor(startHour))) : 0;
  const toHour = oneDay ? Math.max(fromHour + 1, Math.min(24, Math.ceil(endHour))) : 24;
  const cutToHours = toHour - fromHour < 24;
  const window = useMemo<Interval>(
    () => ({ start: firstDay + fromHour * 60, end: firstDay + (Math.max(1, dayCount) - 1) * DAY_MINUTES + toHour * 60 }),
    [firstDay, dayCount, fromHour, toHour],
  );
  const total = window.end - window.start;

  /* ------------------------------------------------------------- zoom */

  // The visible track's width, measured; until then a guess that keeps the server render sane.
  const [trackViewport, setTrackViewport] = useState<number | null>(null);
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    const corner = cornerRef.current;
    if (!scroller || !corner) return;
    const measure = () => setTrackViewport(Math.max(1, scroller.clientWidth - corner.offsetWidth));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, []);
  const shownHours = Math.max(1, cutToHours ? Math.min(zoomHours, total / 60) : zoomHours);
  const leastTrack = cutToHours ? shownHours * MIN_HOUR_PX : MIN_TRACK_PX;
  const hourPx = Math.max(trackViewport ?? MIN_TRACK_PX, leastTrack) / shownHours;
  const trackPx = (total / 60) * hourPx;
  const tick = TICK_STEPS.find((n) => n * hourPx >= TICK_ROOM_PX) ?? 24;
  /** The least time a box stands for: MIN_BOX_PX at this zoom. */
  const minMinutes = (MIN_BOX_PX / hourPx) * 60;

  // The time at the start of the view, kept through zooms and resizes, and reset to the morning when the axis moves.
  const anchorRef = useRef<Stamp | null>(null);
  const anchorWindowRef = useRef(window.start);
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || trackViewport === null) return;
    if (anchorRef.current === null || anchorWindowRef.current !== window.start) {
      anchorWindowRef.current = window.start;
      const today = now !== null && now >= window.start && now < window.end ? startOfDay(now) : startOfDay(window.start);
      anchorRef.current = Math.max(window.start, today + scrollToHour * 60);
    }
    const offset = ((anchorRef.current - window.start) / 60) * hourPx;
    scroller.scrollLeft = isRtl(scroller) ? -offset : offset;
    // `now` moves every tick; the view follows the reader, never the clock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hourPx, window.start, window.end, trackViewport === null]);

  const onScroll = () => {
    const scroller = scrollerRef.current;
    if (scroller) anchorRef.current = window.start + (Math.abs(scroller.scrollLeft) / hourPx) * 60;
  };

  /* ----------------------------------------------------------- layout */

  const rows = useMemo(
    () =>
      people.map((person) => {
        const mine = eventsFor(person.id, events, calendars).filter((r) => r.end > window.start && r.start < window.end);
        // Laid out on the time each box is drawn over, so a widened short box never covers its neighbour.
        const items = mine.map((r) => ({ id: r.event.id, start: r.start, end: Math.max(r.end, r.start + minMinutes) }));
        const { placements, maxLanes } = layoutLanes(items);
        const owned = new Set(calendars.filter((c) => c.ownerId === person.id).map((c) => c.id));
        return {
          person,
          lanes: Math.max(1, maxLanes),
          off: gaps(workingFor(person, window), window),
          events: mine.map((r) => ({
            r,
            place: placements.get(r.event.id) ?? { lane: 0, lanes: 1, span: 1 },
            own: owned.has(r.event.calendarId ?? ''),
          })),
        };
      }),
    [people, events, calendars, window, minMinutes],
  );

  const teams = useMemo(() => {
    const out: { team: string; rows: { index: number; row: (typeof rows)[number] }[] }[] = [];
    rows.forEach((row, index) => {
      const team = row.person.team ?? '';
      const last = out[out.length - 1];
      if (last && last.team === team) last.rows.push({ index, row });
      else out.push({ team, rows: [{ index, row }] });
    });
    return out;
  }, [rows]);

  const finds = onFreePress !== undefined;
  const chosenPeople = useMemo(() => people.filter((p) => chosen.includes(p.id)), [people, chosen]);
  const free = useMemo(
    () =>
      !finds || chosenPeople.length < 2 ? [] : commonFree(chosenPeople, events.filter((r) => r.event.id !== draftEventId), calendars, window, minFreeMinutes),
    [finds, chosenPeople, events, draftEventId, calendars, window, minFreeMinutes],
  );

  /** A share of the axis as a length along the track. */
  const along = (stamp: Stamp) => `${(((stamp - window.start) / total) * 100).toFixed(4)}%`;
  const length = (start: Stamp, end: Stamp) => `${(((end - start) / total) * 100).toFixed(4)}%`;

  /* ---------------------------------------------------- pointer → time */

  const pointAt = useCallback(
    (x: number, y: number): RowPoint => {
      const rowEls = rowsRef.current?.querySelectorAll<HTMLElement>('[data-row-index]');
      const field = fieldRef.current;
      if (!rowEls?.length || !field) return { row: 0, stamp: window.start };
      let row = 0;
      let best = Infinity;
      rowEls.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        const distance = y < r.top ? r.top - y : y >= r.bottom ? y - r.bottom : 0;
        if (distance < best) {
          best = distance;
          row = i;
        }
      });
      const r = field.getBoundingClientRect();
      // ds-allow(physical): a pointer position is measured from the screen's left; the share is read from the inline start.
      const share = isRtl(field) ? (r.right - x) / r.width : (x - r.left) / r.width;
      return { row, stamp: window.start + Math.max(0, Math.min(1, share)) * total };
    },
    [window.start, total],
  );

  /** A row's top and height inside the rows box. */
  const rowBox = (row: number) => {
    const el = rowsRef.current?.querySelector<HTMLElement>(`[data-row-index="${row}"]`);
    return { top: el?.offsetTop ?? 0, height: el?.offsetHeight ?? 0 };
  };

  const drawGhost = (row: number, start: Stamp, end: Stamp, text: string) => {
    const ghost = ghostRef.current;
    if (!ghost) return;
    const box = rowBox(row);
    ghost.style.insetBlockStart = `${box.top}px`;
    ghost.style.blockSize = `${box.height}px`;
    ghost.style.insetInlineStart = along(Math.max(start, window.start));
    ghost.style.inlineSize = length(Math.max(start, window.start), Math.min(end, window.end));
    if (ghostTextRef.current) ghostTextRef.current.textContent = text;
    ghost.hidden = false;
  };

  /* ------------------------------------------------------------ drags */

  const drag = useScheduleDrag<RowPoint>({
    rootRef,
    locate: pointAt,
    resolve: (press, at) => {
      const allday = press.tag?.includes('allday');
      const own = press.tag?.includes('own');
      let start = press.start;
      let end = press.end;
      let lane = press.origin.row;
      if (press.kind === 'move') {
        const moved = snap(at.stamp - press.origin.stamp, allday ? DAY_MINUTES : step);
        start += moved;
        end += moved;
        if (own && onEventReassign) lane = at.row;
      } else if (press.kind === 'start') {
        start = Math.min(snap(at.stamp, step), press.end - step);
      } else if (press.kind === 'end') {
        end = Math.max(snap(at.stamp, step), press.start + step);
      } else {
        const pressed = snap(press.origin.stamp, step, 'floor');
        const here = snap(at.stamp, step);
        start = Math.min(pressed, here);
        end = Math.max(pressed + step, here);
      }
      return { start, end, lane };
    },
    preview: (press, result) => {
      const allday = press.tag?.includes('allday');
      const when = allday ? format.span(startOfDay(result.start), result.end) : format.range(result.start, result.end);
      const to = result.lane !== press.origin.row ? ` · ${people[result.lane]?.name ?? ''}` : '';
      drawGhost(result.lane, result.start, result.end, `${when}${to}`);
    },
    clear: () => {
      if (ghostRef.current) ghostRef.current.hidden = true;
    },
    autoScroll: (x, y) => (scrollerRef.current ? edgeScroll(scrollerRef.current, x, y, 'both') : false),
    onCommit: (press, result) => {
      if (press.kind === 'create') {
        onEventCreate?.(result.start, result.end, people[press.origin.row].id);
        return;
      }
      if (!press.id) return;
      if (result.lane !== press.origin.row) onEventReassign?.(press.id, result.start, result.end, people[result.lane].id);
      else if (result.start !== press.start || result.end !== press.end) onEventChange?.(press.id, result.start, result.end);
    },
    onPress: (press, x, y) => {
      if (press.kind !== 'create') return;
      const start = snap(press.origin.stamp, step, 'floor');
      const personId = people[press.origin.row].id;
      if (onEmptyPress) onEmptyPress(start, start + defaultMinutes, personId, x, y);
      else onEventCreate?.(start, start + defaultMinutes, personId);
    },
  });

  const moves = !readOnly && onEventChange !== undefined;
  const creates = !readOnly && (onEventCreate !== undefined || onEmptyPress !== undefined);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (readOnly || event.button !== 0 || drag.isActive()) return;
    const target = event.target as HTMLElement;
    // A panel an event opens renders inside its slot, and the name column holds the checkboxes: neither drags.
    if (target.closest('[data-no-drag], [role="dialog"]')) return;
    const grip = target.closest<HTMLElement>('[data-grip]');
    // A grip sits beside its event's button in the slot, not inside it.
    const item = grip
      ? (grip.closest<HTMLElement>('[data-drag-root]')?.querySelector<HTMLElement>('[data-event-id]') ?? null)
      : target.closest<HTMLElement>('[data-event-id]');
    const track = target.closest<HTMLElement>('[data-track]');
    if (hoverRef.current) hoverRef.current.hidden = true;
    const origin = pointAt(event.clientX, event.clientY);

    if (item) {
      const id = item.dataset.eventId ?? '';
      const r = events.find((e) => e.event.id === id);
      if (!r || id === draftEventId || r.event.locked || !moves) return;
      const row = Number(item.closest<HTMLElement>('[data-row-index]')?.dataset.rowIndex ?? 0);
      drag.begin(event, {
        kind: grip && !r.spansDays ? (grip.dataset.grip as 'start' | 'end') : 'move',
        id,
        start: r.start,
        end: r.end,
        origin: { row, stamp: origin.stamp },
        source: item.closest<HTMLElement>('[data-drag-root]') ?? item,
        tag: [r.spansDays && 'allday', item.dataset.own && 'own'].filter(Boolean).join(' '),
      });
    } else if (track && creates) {
      drag.begin(event, { kind: 'create', id: null, start: 0, end: 0, origin, source: null });
      // Keys (Escape) reach the timeline while a new event is drawn, and the press selects no text.
      scrollerRef.current?.focus({ preventScroll: true });
      event.preventDefault();
    }
  };

  /** The slot marker: where a press on empty time would start, written straight to the DOM. */
  const showHover = (event: React.PointerEvent<HTMLDivElement>) => {
    const hover = hoverRef.current;
    if (!hover) return;
    const target = event.target as HTMLElement;
    const track = target.closest<HTMLElement>('[data-track]');
    if (!creates || event.pointerType !== 'mouse' || !track || target.closest('[data-event-id], [data-grip]')) {
      hover.hidden = true;
      return;
    }
    const at = pointAt(event.clientX, event.clientY);
    const stamp = snap(at.stamp, step, 'floor');
    const box = rowBox(at.row);
    hover.style.insetBlockStart = `${box.top}px`;
    hover.style.blockSize = `${box.height}px`;
    hover.style.insetInlineStart = along(stamp);
    if (hoverTextRef.current) hoverTextRef.current.textContent = format.time(stamp);
    hover.hidden = false;
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.onPointerMove(event)) showHover(event);
  };

  /* --------------------------------------------------- keys on events */

  const eventKey = (row: number, id: string) => `${row}|${id}`;

  const onEventKeyDown = (r: ResolvedEvent, row: number, own: boolean) => (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (readOnly || r.event.locked || r.event.id === draftEventId) return;
    const key = logicalArrowKey(event.key, event.currentTarget);
    if ((key === 'Delete' || key === 'Backspace') && onEventDelete) {
      event.preventDefault();
      onEventDelete(r.event.id);
      return;
    }
    if (!event.altKey) return;
    const unit = r.spansDays ? DAY_MINUTES : step;
    if ((key === 'ArrowLeft' || key === 'ArrowRight') && onEventChange) {
      const sign = key === 'ArrowRight' ? 1 : -1;
      let start = r.start;
      let end = r.end;
      if (event.shiftKey) end = Math.max(start + unit, end + sign * unit);
      else {
        start += sign * unit;
        end += sign * unit;
      }
      event.preventDefault();
      refocus.current = eventKey(row, r.event.id);
      onEventChange(r.event.id, start, end);
    } else if ((key === 'ArrowUp' || key === 'ArrowDown') && own && onEventReassign) {
      const to = row + (key === 'ArrowUp' ? -1 : 1);
      if (to < 0 || to >= people.length) return;
      event.preventDefault();
      refocus.current = eventKey(to, r.event.id);
      onEventReassign(r.event.id, r.start, r.end, people[to].id);
    }
  };

  /* ----------------------------------------------------------- render */

  const dayStamps: Stamp[] = [];
  for (let d = window.start; d < window.end; d += DAY_MINUTES) dayStamps.push(d);
  const ticks: Stamp[] = [];
  for (let t = window.start + tick * 60; t < window.end; t += tick * 60) if (t % DAY_MINUTES !== 0) ticks.push(t);
  const today = now === null ? null : dayString(now);
  const nowIn = now !== null && now >= window.start && now < window.end;
  const chosenSet = new Set(chosen);
  // The open event shows in the row it was pressed in, else the first row it is in.
  const shownOpenRow =
    openId === null
      ? null
      : openRow !== null && rows[openRow]?.events.some((e) => e.r.event.id === openId)
        ? openRow
        : rows.findIndex((row) => row.events.some((e) => e.r.event.id === openId));

  const eventBox = (row: number, item: (typeof rows)[number]['events'][number]) => {
    const { r, place, own } = item;
    const id = r.event.id;
    const isOpen = openId === id && shownOpenRow === row;
    const popover = isOpen && renderEventPanel !== undefined;
    const shown = clip(r, window) ?? r;
    const draft = id === draftEventId;
    const title = r.event.title || untitledLabel;
    const keys = readOnly || draft || r.event.locked
      ? undefined
      : [
          onEventChange && 'Alt+ArrowLeft Alt+ArrowRight Alt+Shift+ArrowLeft Alt+Shift+ArrowRight',
          own && onEventReassign && 'Alt+ArrowUp Alt+ArrowDown',
          onEventDelete && 'Delete',
        ]
          .filter(Boolean)
          .join(' ') || undefined;
    const button = (
      <button
        type="button"
        className={[
          'ds-schedule-timeline__event',
          r.event.tentative ? 'ds-schedule-timeline__event--tentative' : '',
          draft ? 'ds-schedule-timeline__event--draft' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        data-event-id={id}
        data-event-key={eventKey(row, id)}
        data-own={own || undefined}
        aria-expanded={renderEventPanel ? undefined : isOpen}
        aria-label={`${title}, ${
          r.spansDays ? format.span(startOfDay(r.start), r.end) : `${format.dayFull(r.start)}, ${format.range(r.start, r.end)}`
        }${r.event.tentative ? `, ${tentativeLabel}` : ''}`}
        data-locked={r.event.locked || undefined}
        aria-keyshortcuts={keys}
        onKeyDown={onEventKeyDown(r, row, own)}
        onClick={
          renderEventPanel
            ? undefined
            : () => {
                if (drag.consumeClick()) return;
                setOpen(isOpen ? null : id, isOpen ? null : row);
              }
        }
      >
        <span className="ds-schedule-timeline__content">
          <span className="ds-schedule-timeline__title">
            {r.start < window.start && <span aria-hidden="true">‹ </span>}
            {title}
          </span>
          <span className="ds-schedule-timeline__time">
            {r.spansDays ? format.span(startOfDay(r.start), r.end) : format.range(r.start, r.end)}
          </span>
        </span>
      </button>
    );
    return (
      <div
        key={id}
        data-drag-root=""
        data-schedule-color={r.color}
        className="ds-schedule-timeline__slot"
        style={{
          insetInlineStart: along(shown.start),
          inlineSize: length(shown.start, shown.end),
          insetBlockStart: `calc(${place.lane} * (var(--ds-schedule-timeline-lane) + var(--gap-050)))`,
          blockSize: `calc(${place.span} * var(--ds-schedule-timeline-lane) + ${place.span - 1} * var(--gap-050))`,
        }}
      >
        {renderEventPanel ? (
          <Popover
            open={popover}
            onOpenChange={(next) => {
              if (next && drag.consumeClick()) return;
              if (next) setOpen(id, row);
              else if (isOpen) setOpen(null, null);
            }}
            position="bottom"
            className="ds-schedule-timeline__popover"
            aria-label={title}
            content={popover ? renderEventPanel(r) : null}
          >
            {button}
          </Popover>
        ) : (
          button
        )}
        {moves && !r.event.locked && !draft && !r.spansDays && r.start >= window.start && (
          <span className="ds-schedule-timeline__grip ds-schedule-timeline__grip--start" data-grip="start" aria-hidden="true" />
        )}
        {moves && !r.event.locked && !draft && !r.spansDays && r.end <= window.end && (
          <span className="ds-schedule-timeline__grip ds-schedule-timeline__grip--end" data-grip="end" aria-hidden="true" />
        )}
      </div>
    );
  };

  const classes = [
    'ds-schedule-timeline',
    fit ? 'ds-schedule-timeline--fit' : '',
    bare ? 'ds-schedule-timeline--bare' : '',
    readOnly ? 'ds-schedule-timeline--read-only' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      role="group"
      aria-label={format.span(window.start, window.end)}
      {...rest}
      ref={setRef}
      className={classes}
      data-creates={creates || undefined}
      style={{
        ...style,
        ['--ds-schedule-timeline-track' as string]: `${trackPx}px`,
        ['--ds-schedule-timeline-hour' as string]: `${hourPx}px`,
        ['--ds-schedule-timeline-day-hours' as string]: toHour - fromHour,
        ['--ds-schedule-timeline-tick' as string]: tick,
        ['--ds-schedule-timeline-min-box' as string]: `${MIN_BOX_PX}px`,
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={drag.onPointerUp}
      onPointerCancel={drag.onPointerCancel}
      onContextMenuCapture={drag.onContextMenuCapture}
      onPointerLeave={() => {
        if (!drag.isActive() && hoverRef.current) hoverRef.current.hidden = true;
      }}
      onKeyDown={drag.onKeyDown}
    >
      <div ref={scrollerRef} className="ds-schedule-timeline__scroller" tabIndex={-1} onScroll={onScroll}>
        <div className="ds-schedule-timeline__canvas">
          <div className="ds-schedule-timeline__head">
            <div ref={cornerRef} className="ds-schedule-timeline__corner">
              <span className="ds-schedule-timeline__corner-label">{peopleCountLabel(people.length)}</span>
            </div>
            <div className="ds-schedule-timeline__axis" aria-hidden="true">
              <div className="ds-schedule-timeline__day-row">
                {dayStamps.map((d) => (
                  <div key={d} className="ds-schedule-timeline__day" data-today={dayString(d) === today || undefined}>
                    <span className="ds-schedule-timeline__day-label">
                      <span className="ds-schedule-timeline__weekday">{format.weekdayShort(d)}</span>
                      <span className="ds-schedule-timeline__day-number">{format.dayNumber(d)}</span>
                    </span>
                  </div>
                ))}
              </div>
              <div className="ds-schedule-timeline__tick-row">
                {ticks.map((t) => (
                  <span key={t} className="ds-schedule-timeline__tick" style={{ insetInlineStart: along(t) }}>
                    {format.hour(t)}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div ref={rowsRef} className="ds-schedule-timeline__rows">
            {teams.map(({ team, rows: members }) => (
              <React.Fragment key={team || members[0].row.person.id}>
                {team && (
                  <div className="ds-schedule-timeline__team">
                    <span className="ds-schedule-timeline__team-name">{team}</span>
                  </div>
                )}
                {members.map(({ index, row }) => {
                  const { person } = row;
                  const isChosen = chosenSet.has(person.id);
                  return (
                    <div
                      key={person.id}
                      className="ds-schedule-timeline__row"
                      data-row-index={index}
                      data-chosen={(finds && isChosen) || undefined}
                      style={{ ['--ds-schedule-timeline-lanes' as string]: row.lanes }}
                    >
                      <div className="ds-schedule-timeline__name" data-no-drag="">
                        {finds && (
                          <Checkbox
                            size="compact"
                            aria-label={chooseLabel(person.name)}
                            checked={isChosen}
                            onCheckedChange={(checked) =>
                              setChosen(checked ? [...chosen, person.id] : chosen.filter((p) => p !== person.id))
                            }
                          />
                        )}
                        <Avatar src={person.avatar} name={person.name} alt="" size="sm" />
                        <span className="ds-schedule-timeline__who">
                          <span className="ds-schedule-timeline__person">{person.name}</span>
                          {person.role && <span className="ds-schedule-timeline__role">{person.role}</span>}
                        </span>
                      </div>
                      <div className="ds-schedule-timeline__track" data-track="">
                        {row.off.map((i) => (
                          <span
                            key={`off${i.start}`}
                            className="ds-schedule-timeline__off"
                            style={{ insetInlineStart: along(i.start), inlineSize: length(i.start, i.end) }}
                          />
                        ))}
                        {finds &&
                          isChosen &&
                          free.map((i) => (
                            <span
                              key={`free${i.start}`}
                              className="ds-schedule-timeline__free"
                              style={{ insetInlineStart: along(i.start), inlineSize: length(i.start, i.end) }}
                            />
                          ))}
                        <div className="ds-schedule-timeline__lanes">{row.events.map((item) => eventBox(index, item))}</div>
                      </div>
                    </div>
                  );
                })}
              </React.Fragment>
            ))}

            {finds && (
              <div className="ds-schedule-timeline__find" data-no-drag="">
                <div className="ds-schedule-timeline__name">
                  <span className="ds-schedule-timeline__who">
                    <span className="ds-schedule-timeline__person">{findTimeLabel}</span>
                    <span className="ds-schedule-timeline__role">
                      {chosen.length < 2 ? findTimeHintLabel : freeCountLabel(free.length, chosenPeople.length)}
                    </span>
                  </span>
                </div>
                <div className="ds-schedule-timeline__track">
                  {free.map((i) => (
                    <button
                      key={i.start}
                      type="button"
                      className="ds-schedule-timeline__book"
                      style={{ insetInlineStart: along(i.start), inlineSize: length(i.start, i.end) }}
                      aria-label={bookLabel(`${format.dayShort(i.start)}, ${format.range(i.start, i.end)}`)}
                      onClick={() => onFreePress?.(i.start, i.end, chosenPeople.map((p) => p.id))}
                    >
                      <span className="ds-schedule-timeline__book-text">{format.range(i.start, i.end)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Over the tracks: now, the slot marker, the drag ghost. */}
            <div ref={fieldRef} className="ds-schedule-timeline__field" aria-hidden="true">
              {nowIn && <span className="ds-schedule-timeline__now" style={{ insetInlineStart: along(now) }} />}
              <div ref={hoverRef} className="ds-schedule-timeline__hover" hidden>
                <span ref={hoverTextRef} className="ds-schedule-timeline__hover-text" />
              </div>
              <div ref={ghostRef} className="ds-schedule-timeline__ghost" hidden>
                <span ref={ghostTextRef} className="ds-schedule-timeline__ghost-text" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
