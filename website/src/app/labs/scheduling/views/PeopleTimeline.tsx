"use client";

/**
 * The people timeline: one row per person, grouped by team, on one
 * continuous time axis that runs across a week. The horizontal view a desk
 * calendar's "scheduling assistant" takes, and the second view on the
 * lab's engine and drag hook.
 *
 * Layout
 * - A sticky name column (a find-a-time checkbox, the portrait, name and
 *   role) and a sticky header (each day, its hour ticks), inside one scroller
 *   that scrolls both ways.
 * - Each row's events are laid out by `layoutLanes`, the algorithm the time
 *   grid uses, with time running across: overlapping events stack in lanes,
 *   and a row grows by a lane rather than squeezing. A box is never narrower
 *   than MIN_BOX_PX, and the layout counts that width, so a short event that
 *   is drawn wider than its time never covers its neighbour.
 * - Off hours (outside a person's working hours, and their days off) are a
 *   hatch under the row; where every chosen person is free, the row shows a
 *   band, and the find-a-time row under the people offers each band as a
 *   button.
 * - Zoom is how many hours the visible track holds (`zoomHours`): the axis
 *   is the whole window at every zoom, so zooming keeps the time at the
 *   start of the view where it was.
 *
 * Interactions (the time grid's baseline, turned on its side)
 * - Press an event: opens its details in a Popover.
 * - Drag an event: moves it in time; dragging an event on its owner's row up
 *   or down hands it to another person (`onReassign`). An event on someone
 *   else's calendar stays on its row.
 * - Drag either end: changes its start or end.
 * - Drag on empty time in a row: draws a new event for that person; a plain
 *   press makes one of `defaultMinutes`.
 * - Hover empty time: a marker shows the time a press would start at.
 * - Escape cancels a drag; dragging near an edge scrolls.
 * - Keys on a focused event: Alt+Left/Right moves it a step (a day, for an
 *   all-day event) in the reading direction, Alt+Shift+Left/Right changes
 *   its end, Alt+Up/Down hands it to the person above or below (its owner's
 *   row only), Delete removes it.
 *
 * The drag rule holds as in the time grid: `useScheduleDrag` writes the
 * ghost through refs at most once a frame, and the host's state changes
 * once, on release. Every grip is registered in scripts/gestures.json.
 */

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Avatar } from "rift-ds/components/Avatar/Avatar";
import { Checkbox } from "rift-ds/components/Checkbox/Checkbox";
import { Popover } from "rift-ds/components/Popover/Popover";
import { workingFor } from "../engine/availability";
import type { ScheduleFormat } from "../engine/format";
import { layoutLanes } from "../engine/lanes";
import { ACCENT_TOKEN, eventsFor, type ResolvedEvent, type ScheduleCalendar, type SchedulePerson } from "../engine/model";
import { DAY_MINUTES, clip, dayString, gaps, snap, startOfDay, type Interval, type Stamp } from "../engine/time";
import { edgeScroll, useScheduleDrag } from "../engine/useScheduleDrag";
import { DRAFT_ID } from "./TimeGrid";
import styles from "./PeopleTimeline.module.css";

/** The narrowest an event box is drawn, in CSS pixels: a grip at each end and the accent between. */
export const MIN_BOX_PX = 24;
/** The least room an hour label needs; the tick interval grows until a label has it. */
const TICK_ROOM_PX = 56;
/** A zoom spreads its hours over at least this much track, so on a phone a
 * zoom still reads (a 12-hour view shows about three hours and pans for the
 * rest, as the mobile scheduling assistants do) instead of squeezing a day
 * into slivers; it is also the guess before the first measure. */
const MIN_TRACK_PX = 960;
const TICK_STEPS = [1, 2, 3, 6, 12, 24];

/** The key a row's copy of an event opens under: a shared event sits in every guest's row. */
export const eventKey = (personId: string, eventId: string) => `${personId}|${eventId}`;

export interface PeopleTimelineProps {
  people: SchedulePerson[];
  calendars: ScheduleCalendar[];
  /** Every event; each row shows the ones its person owns or is a guest of. */
  events: ResolvedEvent[];
  /** The stretch of time the axis covers, whole days. */
  window: Interval;
  /** How many hours the visible track holds: the zoom. */
  zoomHours: number;
  now: Stamp | null;
  format: ScheduleFormat;
  step?: number;
  defaultMinutes?: number;
  /** The hour of today (or of the window's first day) the view opens at. */
  scrollToHour?: number;
  /** The open row copy, as `eventKey` writes it, or null. Controlled. */
  openKey: string | null;
  onOpenKeyChange: (key: string | null) => void;
  onEventChange: (id: string, start: Stamp, end: Stamp) => void;
  /** An event dragged (or keyed) onto another person's row: hand it to them. */
  onReassign: (id: string, personId: string, start: Stamp, end: Stamp) => void;
  onCreate: (personId: string, start: Stamp, end: Stamp) => void;
  /** Takes a plain press on empty time instead of onCreate (a drag still creates): the slot it would make, and where the pointer went down. */
  onEmptyPress?: (personId: string, start: Stamp, end: Stamp, x: number, y: number) => void;
  onDelete: (id: string) => void;
  renderPanel: (event: ResolvedEvent) => React.ReactNode;
  /** The station shows the open event in a sheet of its own (a phone), so no popover opens here; a press still sets the open event. */
  sheet?: boolean;
  /** The people find-a-time looks across. Controlled. */
  chosen: string[];
  onChosenChange: (ids: string[]) => void;
  /** Where every chosen person is free, long enough to book. */
  free: Interval[];
  /** A free band pressed: book it. */
  onPickFree: (slot: Interval) => void;
  label: string;
}

type RowPoint = { row: number; stamp: Stamp };

export function PeopleTimeline({
  people,
  calendars,
  events,
  window,
  zoomHours,
  now,
  format,
  step = 15,
  defaultMinutes = 30,
  scrollToHour = 8,
  openKey,
  onOpenKeyChange,
  onEventChange,
  onReassign,
  onCreate,
  onEmptyPress,
  onDelete,
  renderPanel,
  sheet = false,
  chosen,
  onChosenChange,
  free,
  onPickFree,
  label,
}: PeopleTimelineProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const cornerRef = useRef<HTMLDivElement>(null);
  const rowsRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const ghostTextRef = useRef<HTMLSpanElement>(null);
  const hoverRef = useRef<HTMLDivElement>(null);
  const hoverTextRef = useRef<HTMLSpanElement>(null);
  const refocusRef = useRef<string | null>(null);

  const total = window.end - window.start;
  const hours = total / 60;

  /* ------------------------------------------------------------ zoom */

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
  const hourPx = Math.max(trackViewport ?? MIN_TRACK_PX, MIN_TRACK_PX) / zoomHours;
  const trackPx = hours * hourPx;
  const tick = TICK_STEPS.find((n) => n * hourPx >= TICK_ROOM_PX) ?? 24;
  /** The least time a box stands for: MIN_BOX_PX at this zoom. */
  const minMinutes = (MIN_BOX_PX / hourPx) * 60;

  /* The time at the start of the view, kept through zooms and resizes, and
     reset to the morning when the window moves. */
  const anchorRef = useRef<Stamp | null>(null);
  const windowRef = useRef(window.start);
  const rtl = () => (rootRef.current ? getComputedStyle(rootRef.current).direction === "rtl" : false);
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || trackViewport === null) return;
    if (anchorRef.current === null || windowRef.current !== window.start) {
      windowRef.current = window.start;
      const today = now !== null && now >= window.start && now < window.end ? startOfDay(now) : window.start;
      anchorRef.current = today + scrollToHour * 60;
    }
    const offset = ((anchorRef.current - window.start) / 60) * hourPx;
    scroller.scrollLeft = rtl() ? -offset : offset;
    // `now` moves every tick; the view only follows the reader, never the clock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hourPx, window.start, window.end, trackViewport === null]);

  const onScroll = () => {
    const scroller = scrollerRef.current!;
    anchorRef.current = window.start + (Math.abs(scroller.scrollLeft) / hourPx) * 60;
  };

  /* ---------------------------------------------------------- layout */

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
          events: mine.map((r) => ({ r, place: placements.get(r.event.id)!, own: owned.has(r.event.calendarId) })),
        };
      }),
    [people, events, calendars, window, minMinutes],
  );

  const teams = useMemo(() => {
    const out: { team: string; rows: { index: number; row: (typeof rows)[number] }[] }[] = [];
    rows.forEach((row, index) => {
      const team = row.person.team ?? "";
      const last = out[out.length - 1];
      if (last && last.team === team) last.rows.push({ index, row });
      else out.push({ team, rows: [{ index, row }] });
    });
    return out;
  }, [rows]);

  /** A share of the axis as a length along the track. */
  const along = (stamp: Stamp) => `${(((stamp - window.start) / total) * 100).toFixed(4)}%`;
  const length = (start: Stamp, end: Stamp) => `${(((end - start) / total) * 100).toFixed(4)}%`;

  /* -------------------------------------------------- pointer → time */

  const pointAt = useCallback(
    (x: number, y: number): RowPoint => {
      const rowEls = rowsRef.current!.querySelectorAll<HTMLElement>("[data-row-index]");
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
      const r = fieldRef.current!.getBoundingClientRect();
      const share = getComputedStyle(fieldRef.current!).direction === "rtl" ? (r.right - x) / r.width : (x - r.left) / r.width;
      return { row, stamp: window.start + Math.max(0, Math.min(1, share)) * total };
    },
    [window.start, total],
  );

  /** A row's top and height inside the rows box. */
  const rowBox = (row: number) => {
    const el = rowsRef.current!.querySelector<HTMLElement>(`[data-row-index="${row}"]`)!;
    return { top: el.offsetTop, height: el.offsetHeight };
  };

  const drawGhost = (row: number, start: Stamp, end: Stamp, text: string) => {
    const ghost = ghostRef.current!;
    const box = rowBox(row);
    ghost.style.insetBlockStart = `${box.top}px`;
    ghost.style.blockSize = `${box.height}px`;
    ghost.style.insetInlineStart = along(Math.max(start, window.start));
    ghost.style.inlineSize = length(Math.max(start, window.start), Math.min(end, window.end));
    ghostTextRef.current!.textContent = text;
    ghost.hidden = false;
  };

  /* ----------------------------------------------------------- drags */

  const drag = useScheduleDrag<RowPoint>({
    rootRef,
    locate: pointAt,
    resolve: (press, at) => {
      const allday = press.tag?.includes("allday");
      const own = press.tag?.includes("own");
      let start = press.start;
      let end = press.end;
      let lane = press.origin.row;
      if (press.kind === "move") {
        const moved = snap(at.stamp - press.origin.stamp, allday ? DAY_MINUTES : step);
        start += moved;
        end += moved;
        if (own) lane = at.row;
      } else if (press.kind === "start") {
        start = Math.min(snap(at.stamp, step), press.end - step);
      } else if (press.kind === "end") {
        end = Math.max(snap(at.stamp, step), press.start + step);
      } else {
        const pressed = snap(press.origin.stamp, step, "floor");
        const here = snap(at.stamp, step);
        start = Math.min(pressed, here);
        end = Math.max(pressed + step, here);
      }
      return { start, end, lane };
    },
    preview: (press, result) => {
      const allday = press.tag?.includes("allday");
      const when = allday ? format.span(startOfDay(result.start), result.end) : format.range(result.start, result.end);
      const to = result.lane !== press.origin.row ? ` · ${people[result.lane].name}` : "";
      drawGhost(result.lane, result.start, result.end, `${when}${to}`);
    },
    clear: () => {
      ghostRef.current!.hidden = true;
    },
    autoScroll: (x, y) => edgeScroll(scrollerRef.current!, x, y, "both"),
    onCommit: (press, result) => {
      if (press.kind === "create") {
        onCreate(people[press.origin.row].id, result.start, result.end);
        return;
      }
      if (!press.id) return;
      if (result.lane !== press.origin.row) onReassign(press.id, people[result.lane].id, result.start, result.end);
      else if (result.start !== press.start || result.end !== press.end) onEventChange(press.id, result.start, result.end);
    },
    onPress: (press, x, y) => {
      if (press.kind !== "create") return;
      const start = snap(press.origin.stamp, step, "floor");
      const personId = people[press.origin.row].id;
      if (onEmptyPress) onEmptyPress(personId, start, start + defaultMinutes, x, y);
      else onCreate(personId, start, start + defaultMinutes);
    },
  });

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || drag.isActive()) return;
    const target = event.target as HTMLElement;
    if (target.closest('[data-no-drag], [role="dialog"]')) return;
    const grip = target.closest<HTMLElement>("[data-grip]");
    const item = grip
      ? grip.closest<HTMLElement>("[data-drag-root]")?.querySelector<HTMLElement>("[data-event-id]") ?? null
      : target.closest<HTMLElement>("[data-event-id]");
    const track = target.closest<HTMLElement>("[data-track]");
    hoverRef.current!.hidden = true;
    const origin = pointAt(event.clientX, event.clientY);

    if (item) {
      const id = item.dataset.eventId!;
      const r = events.find((e) => e.event.id === id);
      if (!r || id === DRAFT_ID) return;
      const row = Number(item.closest<HTMLElement>("[data-row-index]")!.dataset.rowIndex);
      drag.begin(event, {
        kind: grip && !r.spansDays ? (grip.dataset.grip as "start" | "end") : "move",
        id,
        start: r.start,
        end: r.end,
        origin: { row, stamp: origin.stamp },
        source: item.closest<HTMLElement>("[data-drag-root]") ?? item,
        tag: [r.spansDays && "allday", item.dataset.own && "own"].filter(Boolean).join(" "),
      });
    } else if (track) {
      drag.begin(event, { kind: "create", id: null, start: 0, end: 0, origin, source: null });
      scrollerRef.current!.focus({ preventScroll: true });
      event.preventDefault();
    }
  };

  const showHover = (event: React.PointerEvent<HTMLDivElement>) => {
    const hover = hoverRef.current!;
    const target = event.target as HTMLElement;
    const track = target.closest<HTMLElement>("[data-track]");
    if (event.pointerType !== "mouse" || !track || target.closest("[data-event-id], [data-grip]")) {
      hover.hidden = true;
      return;
    }
    const at = pointAt(event.clientX, event.clientY);
    const stamp = snap(at.stamp, step, "floor");
    const box = rowBox(at.row);
    hover.style.insetBlockStart = `${box.top}px`;
    hover.style.blockSize = `${box.height}px`;
    hover.style.insetInlineStart = along(stamp);
    hoverTextRef.current!.textContent = format.time(stamp);
    hover.hidden = false;
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.onPointerMove(event)) showHover(event);
  };

  /* -------------------------------------------------- keys on events */

  useEffect(() => {
    const key = refocusRef.current;
    if (!key) return;
    refocusRef.current = null;
    rootRef.current?.querySelector<HTMLElement>(`[data-event-key="${CSS.escape(key)}"]`)?.focus();
  });

  const onEventKeyDown = (r: ResolvedEvent, row: number, own: boolean) => (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (r.event.id === DRAFT_ID) return;
    const key = event.key;
    if (key === "Delete" || key === "Backspace") {
      event.preventDefault();
      onDelete(r.event.id);
      return;
    }
    if (!event.altKey) return;
    const unit = r.spansDays ? DAY_MINUTES : step;
    let start = r.start;
    let end = r.end;
    if (key === "ArrowLeft" || key === "ArrowRight") {
      const sign = (key === "ArrowRight" ? 1 : -1) * (getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1);
      if (event.shiftKey) end = Math.max(start + unit, end + sign * unit);
      else {
        start += sign * unit;
        end += sign * unit;
      }
      event.preventDefault();
      refocusRef.current = eventKey(people[row].id, r.event.id);
      onEventChange(r.event.id, start, end);
    } else if ((key === "ArrowUp" || key === "ArrowDown") && own) {
      const to = row + (key === "ArrowUp" ? -1 : 1);
      if (to < 0 || to >= people.length) return;
      event.preventDefault();
      refocusRef.current = eventKey(people[to].id, r.event.id);
      onReassign(r.event.id, people[to].id, start, end);
    }
  };

  /* ---------------------------------------------------------- render */

  const days: Stamp[] = [];
  for (let d = window.start; d < window.end; d += DAY_MINUTES) days.push(d);
  const ticks: Stamp[] = [];
  for (let t = window.start + tick * 60; t < window.end; t += tick * 60) if (t % DAY_MINUTES !== 0) ticks.push(t);
  const today = now === null ? null : dayString(now);
  const nowIn = now !== null && now >= window.start && now < window.end;
  const chosenSet = new Set(chosen);

  const eventBox = (row: number, person: SchedulePerson, item: (typeof rows)[number]["events"][number]) => {
    const { r, place, own } = item;
    const key = eventKey(person.id, r.event.id);
    const isOpen = openKey === key;
    const shown = clip(r, window)!;
    const draft = r.event.id === DRAFT_ID;
    return (
      <div
        key={r.event.id}
        data-drag-root=""
        className={styles.slot}
        style={{
          insetInlineStart: along(shown.start),
          inlineSize: length(shown.start, shown.end),
          insetBlockStart: `calc(${place.lane} * (var(--pt-lane) + var(--gap-050)))`,
          blockSize: `calc(${place.span} * var(--pt-lane) + ${place.span - 1} * var(--gap-050))`,
          ["--lab-accent" as string]: ACCENT_TOKEN[r.color],
        }}
      >
        <Popover
          open={isOpen && !sheet}
          onOpenChange={(next) => {
            if (next && drag.consumeClick()) return;
            onOpenKeyChange(next ? key : isOpen ? null : openKey);
          }}
          position="bottom"
          className={styles.popover}
          aria-label={r.event.title || "New event"}
          content={isOpen && !sheet ? renderPanel(r) : null}
        >
          <button
            type="button"
            className={`${styles.event} ${r.event.tentative ? styles.tentative : ""} ${draft ? styles.draft : ""}`}
            data-event-id={r.event.id}
            data-event-key={key}
            data-own={own || undefined}
            aria-label={`${r.event.title || "New event"}, ${
              r.spansDays ? format.span(startOfDay(r.start), r.end) : `${format.dayFull(r.start)}, ${format.range(r.start, r.end)}`
            }${r.event.tentative ? ", tentative" : ""}`}
            aria-keyshortcuts={`Alt+ArrowLeft Alt+ArrowRight Alt+Shift+ArrowLeft Alt+Shift+ArrowRight${own ? " Alt+ArrowUp Alt+ArrowDown" : ""} Delete`}
            onKeyDown={onEventKeyDown(r, row, own)}
          >
            <span className={styles.content}>
              <span className={styles.title}>
                {r.start < window.start && <span aria-hidden="true">‹ </span>}
                {r.event.title || "(No title)"}
              </span>
              <span className={styles.time}>
                {r.spansDays ? format.span(startOfDay(r.start), r.end) : format.range(r.start, r.end)}
              </span>
            </span>
          </button>
        </Popover>
        {!draft && !r.spansDays && r.start >= window.start && (
          <span className={`${styles.grip} ${styles.gripStart}`} data-grip="start" aria-hidden="true" />
        )}
        {!draft && !r.spansDays && r.end <= window.end && (
          <span className={`${styles.grip} ${styles.gripEnd}`} data-grip="end" aria-hidden="true" />
        )}
      </div>
    );
  };

  return (
    <div
      ref={rootRef}
      className={styles.timeline}
      role="group"
      aria-label={label}
      data-timeline=""
      style={{
        ["--pt-track" as string]: `${trackPx}px`,
        ["--pt-hour" as string]: `${hourPx}px`,
        ["--pt-tick" as string]: tick,
        ["--pt-min-box" as string]: `${MIN_BOX_PX}px`,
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
      <div ref={scrollerRef} className={styles.scroller} tabIndex={-1} onScroll={onScroll}>
        <div className={styles.canvas}>
          {/* Header: days, then hour ticks */}
          <div className={styles.head}>
            <div ref={cornerRef} className={styles.corner}>
              <span className={styles.cornerLabel}>{people.length} people</span>
            </div>
            <div className={styles.axis} aria-hidden="true">
              <div className={styles.dayRow}>
                {days.map((d) => (
                  <div key={d} className={styles.day} data-today={dayString(d) === today || undefined}>
                    <span className={styles.dayLabel}>
                      <span className={styles.weekday}>{format.weekdayShort(d)}</span>
                      <span className={styles.dayNumber}>{format.dayNumber(d)}</span>
                    </span>
                  </div>
                ))}
              </div>
              <div className={styles.tickRow}>
                {ticks.map((t) => (
                  <span key={t} className={styles.tick} style={{ insetInlineStart: along(t) }}>
                    {format.hour(t)}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* People, by team */}
          <div ref={rowsRef} className={styles.rows}>
            {teams.map(({ team, rows: members }) => (
              <React.Fragment key={team}>
                {team && (
                  <div className={styles.teamRow}>
                    <span className={styles.teamName}>{team}</span>
                  </div>
                )}
                {members.map(({ index, row }) => {
                  const { person } = row;
                  const isChosen = chosenSet.has(person.id);
                  return (
                    <div
                      key={person.id}
                      className={styles.row}
                      data-row-index={index}
                      data-chosen={isChosen || undefined}
                      style={{ ["--pt-lanes" as string]: row.lanes }}
                    >
                      <div className={styles.name} data-no-drag="">
                        <Checkbox
                          size="compact"
                          aria-label={`Find a time with ${person.name}`}
                          checked={isChosen}
                          onCheckedChange={(checked) =>
                            onChosenChange(checked ? [...chosen, person.id] : chosen.filter((id) => id !== person.id))
                          }
                        />
                        <Avatar src={person.avatar} name={person.name} alt="" size="sm" />
                        <span className={styles.who}>
                          <span className={styles.personName}>{person.name}</span>
                          {person.role && <span className={styles.role}>{person.role}</span>}
                        </span>
                      </div>
                      <div className={styles.track} data-track="">
                        {row.off.map((i) => (
                          <span
                            key={`off${i.start}`}
                            data-off=""
                            className={styles.off}
                            style={{ insetInlineStart: along(i.start), inlineSize: length(i.start, i.end) }}
                          />
                        ))}
                        {isChosen &&
                          free.map((i) => (
                            <span
                              key={`free${i.start}`}
                              className={styles.free}
                              style={{ insetInlineStart: along(i.start), inlineSize: length(i.start, i.end) }}
                            />
                          ))}
                        <div className={styles.lanes}>{row.events.map((item) => eventBox(index, person, item))}</div>
                      </div>
                    </div>
                  );
                })}
              </React.Fragment>
            ))}

            {/* Find a time: every band where the chosen people are all free */}
            <div className={styles.findRow} data-no-drag="">
              <div className={styles.name}>
                <span className={styles.who}>
                  <span className={styles.personName}>Find a time</span>
                  <span className={styles.role}>
                    {chosen.length < 2 ? "Choose two or more people" : `${free.length} free for all ${chosen.length}`}
                  </span>
                </span>
              </div>
              <div className={styles.track}>
                {chosen.length >= 2 &&
                  free.map((i) => (
                    <button
                      key={i.start}
                      type="button"
                      className={styles.slotButton}
                      style={{ insetInlineStart: along(i.start), inlineSize: length(i.start, i.end) }}
                      aria-label={`Book ${format.dayShort(i.start)}, ${format.range(i.start, i.end)}`}
                      onClick={() => onPickFree(i)}
                    >
                      <span className={styles.slotText}>{format.range(i.start, i.end)}</span>
                    </button>
                  ))}
              </div>
            </div>

            {/* Overlays over the tracks: now, the hover marker, the drag ghost */}
            <div ref={fieldRef} className={styles.field} aria-hidden="true">
              {nowIn && <span className={styles.now} style={{ insetInlineStart: along(now!) }} />}
              <div ref={hoverRef} className={styles.hover} hidden>
                <span ref={hoverTextRef} className={styles.hoverText} />
              </div>
              <div ref={ghostRef} className={styles.ghost} hidden>
                <span ref={ghostTextRef} className={styles.ghostText} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
