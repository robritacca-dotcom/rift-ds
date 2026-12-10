"use client";

/**
 * The vertical time grid: a day, a few days or a week as hour columns, the
 * shape every desk calendar's week view takes. The lab's first view on the
 * engine, and the one its interactions are worked out on.
 *
 * Layout
 * - A header row of days (today in the inverse chip EventCalendar uses).
 * - An all-day lane: events that run a whole day or more, as bars across
 *   their days, stacked by the same lane layout the hour columns use.
 * - A scrolling body: an hour gutter and one column per day. Timed events
 *   are split at midnight and each day's pieces laid out by `layoutLanes`,
 *   so overlapping events sit side by side. Today's column carries the now
 *   line. The body opens scrolled to `scrollToHour`.
 *
 * Interactions (the baseline every view in the lab will share)
 * - Press an event: opens its details, a library Popover, so dismissal,
 *   focus return and placement are the layer stack's.
 * - Drag an event: moves it in time and across days, snapped to `step`.
 * - Drag its top or bottom edge: changes its start or end.
 * - Drag an all-day bar: moves it by whole days.
 * - Drag on empty time: draws a new event; a plain press makes one of
 *   `defaultMinutes`. Either opens the quick-create panel.
 * - Hover empty time: a slot marker shows the time a press would start at.
 * - Escape during a drag cancels it; dragging near the body's top or bottom
 *   edge scrolls it.
 * - Keys on a focused event: Enter opens it; Alt+Up/Down moves it by a step,
 *   Alt+Shift+Up/Down changes its end, Alt+Left/Right moves it a day (in the
 *   reading direction); Delete removes it.
 *
 * The drag rule (CLAUDE.md, "A drag renders nothing until the pointer lets
 * go"): every pointer move writes to one ghost element and the dragged
 * element's style through refs, at most once a frame, and the host's state
 * changes once, on release. Nothing here calls setState while a pointer is
 * down. Every grip is registered in scripts/gestures.json.
 */

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Popover } from "rift-ds/components/Popover/Popover";
import type { ScheduleFormat } from "rift-ds/schedule";
import { layoutLanes } from "rift-ds/schedule";
import { ACCENT_TOKEN, type ResolvedEvent } from "rift-ds/schedule";
import {
  DAY_MINUTES,
  daysBetween,
  dayString,
  minuteOfDay,
  segmentsByDay,
  snap,
  startOfDay,
  toStamp,
  type DayString,
  type Stamp,
} from "rift-ds/schedule";
import { edgeScroll, useScheduleDrag } from "../engine/useScheduleDrag";
import styles from "./TimeGrid.module.css";

/** The id the quick-create draft carries while its panel is open. */
export const DRAFT_ID = "__draft";

export interface TimeGridProps {
  /** The days shown, in order: one column each. */
  days: DayString[];
  /** Every event; the grid shows the ones that touch `days`. */
  events: ResolvedEvent[];
  /** Now, for the today chip and the now line. Null before the clock is read. */
  now: Stamp | null;
  format: ScheduleFormat;
  /** Minutes a drag or a press snaps to. */
  step?: number;
  /** A plain press on empty time makes an event this long. */
  defaultMinutes?: number;
  /** The hour the body opens scrolled to. */
  scrollToHour?: number;
  /** The event whose panel is open, or null. Controlled. */
  openId: string | null;
  onOpenIdChange: (id: string | null) => void;
  /** An event moved or resized: its new start and end. */
  /** An event moved or resized; `becomes` is set when it was dropped across the all-day lane's edge. */
  onEventChange: (id: string, start: Stamp, end: Stamp, becomes?: "allday" | "timed") => void;
  /** A new event drawn or pressed out on empty time. */
  onCreate: (start: Stamp, end: Stamp) => void;
  /** Takes a plain press on empty time instead of onCreate (a drag still creates): the slot it would make, and where the pointer went down. */
  onEmptyPress?: (start: Stamp, end: Stamp, x: number, y: number) => void;
  onDelete: (id: string) => void;
  /** What the open event's panel holds. */
  renderPanel: (event: ResolvedEvent) => React.ReactNode;
  /** The station shows the open event in a sheet of its own (a phone), so no popover opens here; a press still sets the open event. */
  sheet?: boolean;
  /** A short name for the zone the times are in ("ET"), over the hour gutter. */
  zoneLabel?: string;
  /** The grid's accessible name. */
  label: string;
}

/** A point in the grid: a day column and a minute of that day. */
/** A point on the grid: the day column under it, the minute of that day, and whether it is over the all-day lane. */
type GridPoint = { day: number; minute: number; allday: boolean };

/** How long a bar dropped on the hours becomes: an hour, as a desk calendar makes it. */
const FROM_ALLDAY_MINUTES = 60;

/** A column's offset from its container's inline start, as a fraction: from the left in a left-to-right page, from the right in a right-to-left one, to match `inset-inline-start`. */
function inlineFraction(col: HTMLElement, container: HTMLElement): number {
  const rtl = getComputedStyle(container).direction === "rtl";
  const offset = rtl ? container.offsetWidth - col.offsetLeft - col.offsetWidth : col.offsetLeft;
  return offset / container.offsetWidth;
}

export function TimeGrid({
  days,
  events,
  now,
  format,
  step = 15,
  defaultMinutes = 30,
  scrollToHour = 8,
  openId,
  onOpenIdChange,
  onEventChange,
  onCreate,
  onEmptyPress,
  onDelete,
  renderPanel,
  sheet = false,
  label,
  zoneLabel = "",
}: TimeGridProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const columnsRef = useRef<HTMLDivElement>(null);
  const alldayRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const ghostTextRef = useRef<HTMLSpanElement>(null);
  const alldayGhostRef = useRef<HTMLDivElement>(null);
  const hoverRef = useRef<HTMLDivElement>(null);
  const hoverTextRef = useRef<HTMLSpanElement>(null);
  /** The event a key moved: its button remounts in its new place, and focus follows it there. */
  const refocusRef = useRef<string | null>(null);
  useEffect(() => {
    const id = refocusRef.current;
    if (!id) return;
    refocusRef.current = null;
    rootRef.current
      ?.querySelector<HTMLElement>(`[data-event-id="${CSS.escape(id)}"]`)
      ?.focus({ preventScroll: false });
  });
  const dayStamps = useMemo(() => days.map((d) => toStamp(d)!), [days]);
  const first = dayStamps[0];
  const lastEnd = dayStamps[dayStamps.length - 1] + DAY_MINUTES;

  /* ------------------------------------------------------------ layout */

  const { timed, allDay, allDayLanes } = useMemo(() => {
    const inView = events.filter((r) => r.end > first && r.start < lastEnd);
    const timedPieces = days.map((day) => {
      const pieces = inView
        .filter((r) => !r.spansDays)
        .flatMap((r) => segmentsByDay(r, [day]).map((seg) => ({ ...seg, id: r.event.id, r })));
      const { placements } = layoutLanes(pieces);
      return pieces.map((p) => ({ ...p, place: placements.get(p.id)! }));
    });
    // All-day bars, laid out on day indices so a lane is a row of the lane.
    const bars = inView
      .filter((r) => r.spansDays)
      .map((r) => {
        const from = Math.max(0, Math.floor((r.start - first) / DAY_MINUTES));
        const to = Math.min(days.length, Math.ceil((r.end - first) / DAY_MINUTES));
        return { id: r.event.id, r, start: from, end: to };
      });
    const { placements, maxLanes } = layoutLanes(bars);
    return {
      timed: timedPieces,
      allDay: bars.map((b) => ({ ...b, lane: placements.get(b.id)!.lane })),
      allDayLanes: maxLanes,
    };
  }, [events, days, first, lastEnd]);

  /* ----------------------------------------------- scroll to the morning */

  useLayoutEffect(() => {
    const body = bodyRef.current;
    const columns = columnsRef.current;
    if (!body || !columns) return;
    body.scrollTop = (columns.offsetHeight / 24) * scrollToHour;
    // Only on mount: moving between weeks keeps the reader's scroll.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------------------------------------------------- pointer → time */

  /** The day index and the minute of that day under a viewport point, unsnapped and clamped. */
  const pointAt = useCallback(
    (x: number, y: number) => {
      const cols = columnsRef.current!.querySelectorAll<HTMLElement>("[data-day-index]");
      let day = 0;
      let rect = cols[0].getBoundingClientRect();
      cols.forEach((col, i) => {
        const r = col.getBoundingClientRect();
        if (x >= r.left && x < r.right) {
          day = i;
          rect = r;
        }
      });
      // Past the last column on either side: the nearer end column.
      const firstRect = cols[0].getBoundingClientRect();
      const lastRect = cols[cols.length - 1].getBoundingClientRect();
      const rtl = firstRect.left > lastRect.left;
      if (x < Math.min(firstRect.left, lastRect.left)) {
        day = rtl ? cols.length - 1 : 0;
        rect = rtl ? lastRect : firstRect;
      } else if (x >= Math.max(firstRect.right, lastRect.right)) {
        day = rtl ? 0 : cols.length - 1;
        rect = rtl ? firstRect : lastRect;
      }
      const minute = ((y - rect.top) / rect.height) * DAY_MINUTES;
      const lane = alldayRef.current!.parentElement!.getBoundingClientRect();
      return { day, minute: Math.max(0, Math.min(DAY_MINUTES, minute)), allday: y < lane.bottom };
    },
    [],
  );

  /** Draws the ghost over a day's column for an interval, cut to that day. */
  const drawGhost = useCallback(
    (dayIndex: number, start: Stamp, end: Stamp, text: string) => {
      const ghost = ghostRef.current!;
      const columns = columnsRef.current!;
      const col = columns.querySelector<HTMLElement>(`[data-day-index="${dayIndex}"]`)!;
      const dayStart = dayStamps[dayIndex];
      const from = Math.max(0, start - dayStart);
      const to = Math.min(DAY_MINUTES, end - dayStart);
      ghost.style.setProperty("--x", `${inlineFraction(col, columns) * 100}%`);
      ghost.style.setProperty("--w", `${(col.offsetWidth / columns.offsetWidth) * 100}%`);
      ghost.style.insetBlockStart = `${(from / DAY_MINUTES) * 100}%`;
      ghost.style.blockSize = `${(Math.max(to - from, 0) / DAY_MINUTES) * 100}%`;
      ghost.hidden = false;
      ghostTextRef.current!.textContent = text;
    },
    [dayStamps],
  );

  /* ------------------------------------------------------------- drags */

  const drag = useScheduleDrag<GridPoint>({
    rootRef,
    locate: pointAt,
    resolve: (press, at, delta) => {
      // Across the lane's edge: a timed event over the all-day lane becomes that day; a bar over the hours, an hour there.
      if (press.kind === "move" && press.tag !== "allday" && at.allday) {
        const start = dayStamps[at.day];
        return { start, end: start + DAY_MINUTES, lane: at.day, becomes: "allday" };
      }
      if (press.tag === "allday" && !at.allday) {
        const start = dayStamps[at.day] + Math.min(DAY_MINUTES - FROM_ALLDAY_MINUTES, snap(at.minute, step, "floor"));
        return { start, end: start + FROM_ALLDAY_MINUTES, lane: at.day, becomes: "timed" };
      }
      if (press.tag === "allday") {
        const perDay = alldayRef.current!.getBoundingClientRect().width / days.length;
        const sign = getComputedStyle(alldayRef.current!).direction === "rtl" ? -1 : 1;
        const shift = Math.round((delta.x * sign) / perDay);
        return { start: press.start + shift * DAY_MINUTES, end: press.end + shift * DAY_MINUTES, lane: 0 };
      }
      const pointer = dayStamps[at.day] + snap(at.minute, step);
      let start = press.start;
      let end = press.end;
      if (press.kind === "move") {
        const moved = (at.day - press.origin.day) * DAY_MINUTES + snap(at.minute - press.origin.minute, step);
        start += moved;
        end += moved;
      } else if (press.kind === "start") {
        start = Math.min(pointer, press.end - step);
      } else if (press.kind === "end") {
        end = Math.max(pointer, press.start + step);
      } else {
        // Create: from the press to the pointer, either way, on the pressed day.
        const pressed = dayStamps[press.origin.day] + snap(press.origin.minute, step, "floor");
        const here = dayStamps[press.origin.day] + snap(at.minute, step);
        start = Math.min(pressed, here);
        end = Math.max(pressed + step, here);
      }
      const lane = Math.max(0, Math.min(days.length - 1, Math.floor((start - first) / DAY_MINUTES)));
      return { start, end, lane };
    },
    preview: (press, result, delta) => {
      const laneGhost = alldayGhostRef.current!;
      laneGhost.hidden = result.becomes !== "allday";
      if (result.becomes === "allday") {
        ghostRef.current!.hidden = true;
        laneGhost.style.gridColumn = String(result.lane + 1);
        return;
      }
      if (result.becomes === "timed") {
        press.source!.style.translate = "";
        drawGhost(result.lane, result.start, result.end, format.range(result.start, result.end));
        return;
      }
      ghostRef.current!.hidden = true;
      if (press.tag === "allday") {
        const perDay = alldayRef.current!.getBoundingClientRect().width / days.length;
        press.source!.style.translate = `${Math.round(delta.x / perDay) * perDay}px 0`;
        return;
      }
      drawGhost(result.lane, result.start, result.end, format.range(result.start, result.end));
    },
    clear: (press) => {
      ghostRef.current!.hidden = true;
      alldayGhostRef.current!.hidden = true;
      if (press.source) press.source.style.translate = "";
    },
    // Scrolls the hours only while the pointer is below the all-day lane, so resting on the lane never runs the day up.
    autoScroll: (x, y) =>
      y > alldayRef.current!.parentElement!.getBoundingClientRect().bottom && edgeScroll(bodyRef.current!, x, y, "y"),
    onCommit: (press, result) => {
      if (press.kind === "create") onCreate(result.start, result.end);
      else if (press.id && (result.becomes || result.start !== press.start || result.end !== press.end)) {
        onEventChange(press.id, result.start, result.end, result.becomes);
      }
    },
    onPress: (press, x, y) => {
      // A plain press on empty time makes an event of the default length (or
      // is the host's, with onEmptyPress); on an event, the click that
      // follows opens it.
      if (press.kind !== "create") return;
      const start = dayStamps[press.origin.day] + snap(press.origin.minute, step, "floor");
      if (onEmptyPress) onEmptyPress(start, start + defaultMinutes, x, y);
      else onCreate(start, start + defaultMinutes);
    },
  });

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || drag.isActive()) return;
    const target = event.target as HTMLElement;
    /* A panel an event opens is rendered inside its slot, so inside this
       grid's DOM: a press there is the panel's, never a drag. */
    if (target.closest('[data-no-drag], [role="dialog"]')) return;
    const grip = target.closest<HTMLElement>("[data-grip]");
    // A grip sits beside its event's button in the slot, not inside it.
    const item = grip
      ? grip.closest<HTMLElement>("[data-drag-root]")?.querySelector<HTMLElement>("[data-event-id]") ?? null
      : target.closest<HTMLElement>("[data-event-id]");
    const column = target.closest<HTMLElement>("[data-day-index]");
    hoverRef.current!.hidden = true;

    if (item) {
      const id = item.dataset.eventId!;
      const r = events.find((e) => e.event.id === id);
      if (!r || id === DRAFT_ID) return;
      const allday = Boolean(item.dataset.allday);
      drag.begin(event, {
        kind: allday ? "move" : grip ? (grip.dataset.grip as "start" | "end") : "move",
        id,
        start: r.start,
        end: r.end,
        origin: allday ? { day: 0, minute: 0, allday: true } : pointAt(event.clientX, event.clientY),
        source: item.closest<HTMLElement>("[data-drag-root]") ?? item,
        tag: allday ? "allday" : undefined,
      });
    } else if (column) {
      drag.begin(event, {
        kind: "create",
        id: null,
        start: 0,
        end: 0,
        origin: pointAt(event.clientX, event.clientY),
        source: null,
      });
      // Keys (Escape) reach the grid while a new event is drawn, and the
      // press selects no text.
      bodyRef.current!.focus({ preventScroll: true });
      event.preventDefault();
    }
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.onPointerMove(event)) showHover(event);
  };

  /** The slot marker: where a press on empty time would start, written straight to the DOM. */
  const showHover = (event: React.PointerEvent<HTMLDivElement>) => {
    const hover = hoverRef.current!;
    const target = event.target as HTMLElement;
    const column = target.closest<HTMLElement>("[data-day-index]");
    if (event.pointerType !== "mouse" || !column || target.closest("[data-event-id]")) {
      hover.hidden = true;
      return;
    }
    const at = pointAt(event.clientX, event.clientY);
    const minute = Math.min(DAY_MINUTES - step, snap(at.minute, step, "floor"));
    const columns = columnsRef.current!;
    hover.style.setProperty("--x", `${inlineFraction(column, columns) * 100}%`);
    hover.style.setProperty("--w", `${(column.offsetWidth / columns.offsetWidth) * 100}%`);
    hover.style.insetBlockStart = `${(minute / DAY_MINUTES) * 100}%`;
    hover.style.blockSize = `${(Math.max(step, 30) / DAY_MINUTES) * 100}%`;
    hoverTextRef.current!.textContent = format.time(dayStamps[at.day] + minute);
    hover.hidden = false;
  };

  /* ------------------------------------------------------- keys on events */

  const onEventKeyDown = (r: ResolvedEvent) => (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (r.event.id === DRAFT_ID) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const key = event.key;
    let start = r.start;
    let end = r.end;
    if (key === "Delete" || key === "Backspace") {
      event.preventDefault();
      onDelete(r.event.id);
      return;
    }
    if (!event.altKey) return;
    const unit = r.spansDays ? DAY_MINUTES : step;
    if (key === "ArrowUp" || key === "ArrowDown") {
      const sign = key === "ArrowUp" ? -1 : 1;
      if (event.shiftKey && !r.spansDays) end = Math.max(start + step, end + sign * step);
      else {
        start += sign * unit;
        end += sign * unit;
      }
    } else if (key === "ArrowLeft" || key === "ArrowRight") {
      const sign = (key === "ArrowRight" ? 1 : -1) * (rtl ? -1 : 1);
      start += sign * DAY_MINUTES;
      end += sign * DAY_MINUTES;
    } else {
      return;
    }
    event.preventDefault();
    refocusRef.current = r.event.id;
    onEventChange(r.event.id, start, end);
  };

  /* ------------------------------------------------------------- render */

  const nowDay = now === null ? -1 : days.indexOf(dayString(now));
  const todayIndex = nowDay;

  const eventButton = (r: ResolvedEvent, content: React.ReactNode, className: string, allDayBar: boolean) => {
    const id = r.event.id;
    const isOpen = openId === id;
    return (
      <Popover
        open={isOpen && !sheet}
        onOpenChange={(next) => {
          // The click a drag's release sends is the drag's, not a request to open.
          if (next && drag.consumeClick()) return;
          onOpenIdChange(next ? id : isOpen ? null : openId);
        }}
        position="end"
        className={styles.popover}
        aria-label={r.event.title || "New event"}
        content={isOpen && !sheet ? renderPanel(r) : null}
      >
        <button
          type="button"
          className={className}
          data-event-id={id}
          data-allday={allDayBar || undefined}
          aria-label={`${r.event.title || "New event"}, ${
            r.spansDays ? format.span(startOfDay(r.start), r.end) : `${format.dayFull(r.start)}, ${format.range(r.start, r.end)}`
          }${r.event.tentative ? ", tentative" : ""}`}
          aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight Alt+Shift+ArrowUp Alt+Shift+ArrowDown Delete"
          onKeyDown={onEventKeyDown(r)}
        >
          {content}
        </button>
      </Popover>
    );
  };

  return (
    <div
      ref={rootRef}
      className={styles.grid}
      role="group"
      aria-label={label}
      style={{ ["--tg-days" as string]: days.length }}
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
      {/* Day headers */}
      <div className={styles.head}>
        <span className={styles.zone} aria-hidden="true">
          {zoneLabel}
        </span>
        {dayStamps.map((stamp, i) => (
          <div key={stamp} className={styles.dayHead} aria-current={i === todayIndex ? "date" : undefined}>
            <span className={styles.weekday}>{format.weekdayShort(stamp)}</span>
            <span className={styles.weekdayNarrow}>{format.weekdayNarrow(stamp)}</span>
            <span className={styles.dayNumber}>{format.dayNumber(stamp)}</span>
          </div>
        ))}
      </div>

      {/* All-day lane */}
      <div className={styles.alldayRow}>
        <span className={styles.gutterLabel} aria-hidden="true" />
        <div
          ref={alldayRef}
          className={styles.allday}
          style={{ ["--tg-lanes" as string]: Math.max(1, allDayLanes) }}
        >
          {allDay.map((b) => (
            <div
              key={b.id}
              data-drag-root=""
              className={styles.alldaySlot}
              style={{
                gridColumn: `${b.start + 1} / ${b.end + 1}`,
                gridRow: b.lane + 1,
                ["--lab-accent" as string]: ACCENT_TOKEN[b.r.color],
              }}
            >
              {eventButton(
                b.r,
                <span className={styles.title}>
                  {b.r.start < first && <span aria-hidden="true">‹ </span>}
                  {b.r.event.title}
                </span>,
                `${styles.alldayBar} ${b.r.event.tentative ? styles.tentative : ""}`,
                true,
              )}
            </div>
          ))}
          <div ref={alldayGhostRef} className={styles.alldayGhost} hidden aria-hidden="true" />
        </div>
      </div>

      {/* Hours */}
      <div ref={bodyRef} className={styles.body} tabIndex={-1}>
        <div className={styles.gutter} aria-hidden="true">
          {Array.from({ length: 23 }, (_, h) => (
            <span key={h} className={styles.hourLabel} style={{ insetBlockStart: `${((h + 1) / 24) * 100}%` }}>
              {format.hour(first + (h + 1) * 60)}
            </span>
          ))}
        </div>
        <div ref={columnsRef} className={styles.columns}>
          {days.map((day, i) => (
            <div key={day} className={styles.column} data-day-index={i} data-today={i === todayIndex || undefined}>
              <div className={styles.events}>
              {timed[i].map((seg, order) => {
                const { place, r } = seg;
                const top = minuteOfDay(seg.start);
                const length = seg.end - seg.start;
                const short = length <= 30;
                return (
                  <div
                    key={`${seg.id}-${day}`}
                    data-drag-root=""
                    className={styles.slot}
                    style={{
                      insetBlockStart: `${(top / DAY_MINUTES) * 100}%`,
                      blockSize: `${(length / DAY_MINUTES) * 100}%`,
                      insetInlineStart: `${(place.lane / place.lanes) * 100}%`,
                      inlineSize: `${(place.span / place.lanes) * 100}%`,
                      ["--lab-accent" as string]: ACCENT_TOKEN[r.color],
                      // Its place in the day, for the station's staggered entrance.
                      ["--enter-order" as string]: order,
                    }}
                  >
                    {eventButton(
                      r,
                      <span className={styles.content}>
                        <span className={styles.title}>{r.event.title || "(No title)"}</span>
                        <span className={styles.time}>
                          {short ? format.time(seg.start) : format.range(r.start, r.end)}
                        </span>
                      </span>,
                      `${styles.event} ${r.event.tentative ? styles.tentative : ""} ${
                        r.event.id === DRAFT_ID ? styles.draft : ""
                      }`,
                      false,
                    )}
                    {r.event.id !== DRAFT_ID && !seg.continuesBefore && (
                      <span className={`${styles.grip} ${styles.gripStart}`} data-grip="start" aria-hidden="true" />
                    )}
                    {r.event.id !== DRAFT_ID && !seg.continuesAfter && (
                      <span className={`${styles.grip} ${styles.gripEnd}`} data-grip="end" aria-hidden="true" />
                    )}
                  </div>
                );
              })}
              </div>
              {i === nowDay && now !== null && (
                <span
                  className={styles.now}
                  style={{ insetBlockStart: `${(minuteOfDay(now) / DAY_MINUTES) * 100}%` }}
                  aria-hidden="true"
                />
              )}
            </div>
          ))}
          <div ref={hoverRef} className={styles.hover} hidden aria-hidden="true">
            <span ref={hoverTextRef} />
          </div>
          <div ref={ghostRef} className={styles.ghost} hidden aria-hidden="true">
            <span ref={ghostTextRef} />
          </div>
        </div>
      </div>
    </div>
  );
}

/** The number of whole days a timed event moved, for an announcement. */
export const daysMoved = (from: Stamp, to: Stamp) => daysBetween(dayString(from), dayString(to));
