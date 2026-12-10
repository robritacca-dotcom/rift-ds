"use client";

/**
 * The month view: the weeks that cover a month, a cell per day, events as
 * pills (a timed event: its dot, its start and its title) and bars (an
 * all-day or multi-day event, across its days). EventCalendar's month, in
 * its visual language (the inverse today chip, the dot, "+N more"), on the
 * lab's engine so it takes the same interactions as the other views; it is
 * the candidate to fold back into EventCalendar when the lab is
 * componentised.
 *
 * Layout
 * - Each week is laid out on its own by `layoutLanes`, on the minute each
 *   event starts within the week, so a day lists its all-day bars first and
 *   then its timed events by the clock, and a bar keeps one lane across
 *   its days.
 * - A cell shows `maxLanes` lanes and no more: every cell is the same
 *   height whatever the month, and a day with more shows "+N more", which
 *   opens that day. With `fit`, the weeks share the height the host hands
 *   the view (--sched-view-block) and a cell shows as many lanes as that
 *   height holds, never fewer than `maxLanes`.
 *
 * Interactions
 * - Press an event: its details, in a Popover.
 * - Drag an event: moves it by whole days, keeping its time of day.
 * - Drag the end of an all-day bar: changes its last day.
 * - Drag across empty days: a new all-day event over them; a plain press
 *   on a day makes one for that day. Either opens the quick-create panel.
 * - Press a day's number or its "+N more": opens that day (`onDayOpen`).
 * - Keys on a focused event: Alt+Left/Right moves it a day (in the reading
 *   direction), Alt+Up/Down a week; Delete removes it.
 *
 * The drag preview marks the days the event would cover (a data attribute
 * on each cell, written through refs, at most once a frame) and writes its
 * dates on a label; the host's state changes once, on release.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Popover } from "rift-ds/components/Popover/Popover";
import type { ScheduleFormat } from "rift-ds/schedule";
import { layoutLanes } from "rift-ds/schedule";
import { ACCENT_TOKEN, type ResolvedEvent } from "rift-ds/schedule";
import { DAY_MINUTES, dayString, minuteOfDay, monthWeeks, sameMonth, startOfDay, toStamp, type DayString, type Stamp } from "rift-ds/schedule";
import { useScheduleDrag } from "../engine/useScheduleDrag";
import { DRAFT_ID } from "./TimeGrid";
import styles from "./MonthView.module.css";

export interface MonthViewProps {
  /** Any day in the month shown. */
  month: DayString;
  weekStartsOn: number;
  events: ResolvedEvent[];
  now: Stamp | null;
  format: ScheduleFormat;
  /** The most lanes a cell shows before "+N more" (the fewest, with `fit`). */
  maxLanes?: number;
  /** Fills the host's height, each cell showing as many lanes as fit. */
  fit?: boolean;
  openId: string | null;
  onOpenIdChange: (id: string | null) => void;
  onEventChange: (id: string, start: Stamp, end: Stamp) => void;
  /** A new all-day event over whole days: `end` is the midnight after its last day. */
  onCreate: (start: Stamp, end: Stamp) => void;
  /** Takes a plain press on a day instead of onCreate (a drag still creates): the day's span, and where the pointer went down. */
  onEmptyPress?: (start: Stamp, end: Stamp, x: number, y: number) => void;
  onDelete: (id: string) => void;
  /** A day's number or its "+N more" pressed. */
  onDayOpen: (day: DayString) => void;
  renderPanel: (event: ResolvedEvent) => React.ReactNode;
  /** The station shows the open event in a sheet of its own (a phone), so no popover opens here; a press still sets the open event. */
  sheet?: boolean;
  label: string;
  /** The words after the count on a day with more than fits: "+2 more". */
  moreLabel?: (count: number) => string;
  /** The same in a day too narrow for the words (a month on a phone): "+2". */
  moreShortLabel?: (count: number) => string;
}

type DayPoint = { day: number };

export function MonthView({
  month,
  weekStartsOn,
  events,
  now,
  format,
  maxLanes = 3,
  fit = false,
  openId,
  onOpenIdChange,
  onEventChange,
  onCreate,
  onEmptyPress,
  onDelete,
  onDayOpen,
  renderPanel,
  sheet = false,
  label,
  moreLabel = (count) => `+${count} more`,
  moreShortLabel = (count) => `+${count}`,
}: MonthViewProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const weeksRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLSpanElement>(null);
  const refocusRef = useRef<string | null>(null);

  const weeks = useMemo(() => monthWeeks(month, weekStartsOn), [month, weekStartsOn]);

  /* Filling, the lanes a cell shows are measured from a week's height: what
     is left under the day's number, less the "+N more" line, over one lane
     and its gap. The cells' own minimum stays at `maxLanes`, so the count
     can fall again when the view shrinks. */
  const [fitted, setFitted] = useState(maxLanes);
  useEffect(() => {
    const node = weeksRef.current;
    if (!fit || !node) {
      setFitted(maxLanes);
      return;
    }
    const measure = () => {
      const week = node.querySelector<HTMLElement>(`.${styles.week}`);
      const lanes = week?.querySelector<HTMLElement>(`.${styles.lanes}`);
      const cell = week?.querySelector<HTMLElement>(`.${styles.cell}`);
      const head = rootRef.current?.querySelector<HTMLElement>(`.${styles.weekday}`);
      if (!week || !lanes || !cell || !head) return;
      const grid = getComputedStyle(lanes);
      const lane = parseFloat(grid.gridAutoRows);
      const gap = parseFloat(grid.rowGap) || 0;
      const room =
        week.clientHeight - lanes.offsetTop - parseFloat(getComputedStyle(head).lineHeight) - parseFloat(getComputedStyle(cell).paddingBlockEnd);
      if (!(lane > 0)) return;
      setFitted(Math.max(maxLanes, Math.floor((room + gap) / (lane + gap))));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [fit, maxLanes]);
  const shown = fit ? fitted : maxLanes;
  const days = useMemo(() => weeks.flat(), [weeks]);
  const dayStamps = useMemo(() => days.map((d) => toStamp(d)!), [days]);
  const first = dayStamps[0];
  const today = now === null ? null : dayString(now);

  /* ------------------------------------------------------------ layout */

  const laid = useMemo(
    () =>
      weeks.map((_, w) => {
        const weekStart = dayStamps[w * 7];
        const weekEnd = weekStart + 7 * DAY_MINUTES;
        const pieces = events
          .filter((r) => r.end > weekStart && r.start < weekEnd)
          .map((r) => {
            const from = Math.max(0, Math.floor((r.start - weekStart) / DAY_MINUTES));
            // A timed event shows on the day it starts; a bar runs to its last day.
            const to = r.spansDays ? Math.min(7, Math.ceil((r.end - weekStart) / DAY_MINUTES)) : from + 1;
            const at = r.spansDays ? 0 : minuteOfDay(r.start);
            return { id: r.event.id, r, from, to, start: from * DAY_MINUTES + at, end: to * DAY_MINUTES };
          });
        const { placements } = layoutLanes(pieces);
        const placed = pieces.map((p) => ({ ...p, lane: placements.get(p.id)!.lane }));
        // A day's hidden count: the pieces over it that sit past the last lane shown.
        const hidden = Array.from({ length: 7 }, (_, d) =>
          placed.filter((p) => p.lane >= shown && p.from <= d && d < p.to).length,
        );
        return { placed, hidden };
      }),
    [weeks, dayStamps, events, shown],
  );

  /* ---------------------------------------------------- pointer → day */

  const cells = () => weeksRef.current!.querySelectorAll<HTMLElement>("[data-day-index]");

  const pointAt = useCallback((x: number, y: number): DayPoint => {
    let day = 0;
    let best = Infinity;
    cells().forEach((cell, i) => {
      const r = cell.getBoundingClientRect();
      const dx = x < r.left ? r.left - x : x >= r.right ? x - r.right : 0;
      const dy = y < r.top ? r.top - y : y >= r.bottom ? y - r.bottom : 0;
      const distance = dx + dy;
      if (distance < best) {
        best = distance;
        day = i;
      }
    });
    return { day };
  }, []);

  const index = (stamp: Stamp) => Math.floor((startOfDay(stamp) - first) / DAY_MINUTES);

  /* ------------------------------------------------------------- drags */

  const drag = useScheduleDrag<DayPoint>({
    rootRef,
    locate: pointAt,
    resolve: (press, at) => {
      let start = press.start;
      let end = press.end;
      if (press.kind === "move") {
        const shift = (at.day - press.origin.day) * DAY_MINUTES;
        start += shift;
        end += shift;
      } else if (press.kind === "end") {
        end = Math.max(startOfDay(start) + DAY_MINUTES, dayStamps[at.day] + DAY_MINUTES);
      } else if (press.kind === "create") {
        const a = Math.min(press.origin.day, at.day);
        const b = Math.max(press.origin.day, at.day);
        start = dayStamps[a];
        end = dayStamps[b] + DAY_MINUTES;
      }
      return { start, end, lane: at.day };
    },
    preview: (press, result) => {
      const bar = press.kind === "create" || press.tag === "bar";
      // The days it would cover: a bar its whole run, a timed event the day it starts on.
      const from = index(result.start);
      const to = bar ? index(result.end - 1) : from;
      cells().forEach((cell, i) => {
        if (i >= from && i <= to) cell.setAttribute("data-preview", "");
        else cell.removeAttribute("data-preview");
      });
      const ghost = ghostRef.current!;
      const target = cells()[Math.max(0, Math.min(days.length - 1, from))];
      ghost.textContent = bar
        ? format.span(startOfDay(result.start), startOfDay(result.end - 1) + DAY_MINUTES)
        : `${format.dayShort(result.start)}, ${format.time(result.start)}`;
      ghost.style.insetBlockStart = `${target.offsetTop}px`;
      ghost.style.insetInlineStart = `${(target.offsetLeft / weeksRef.current!.offsetWidth) * 100}%`;
      ghost.hidden = false;
    },
    clear: () => {
      cells().forEach((cell) => cell.removeAttribute("data-preview"));
      ghostRef.current!.hidden = true;
    },
    onCommit: (press, result) => {
      if (press.kind === "create") onCreate(result.start, result.end);
      else if (press.id && (result.start !== press.start || result.end !== press.end)) {
        onEventChange(press.id, result.start, result.end);
      }
    },
    onPress: (press, x, y) => {
      if (press.kind !== "create") return;
      const start = dayStamps[press.origin.day];
      if (onEmptyPress) onEmptyPress(start, start + DAY_MINUTES, x, y);
      else onCreate(start, start + DAY_MINUTES);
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
    const origin = pointAt(event.clientX, event.clientY);
    if (item) {
      const r = events.find((e) => e.event.id === item.dataset.eventId);
      if (!r || r.event.id === DRAFT_ID) return;
      drag.begin(event, {
        kind: grip ? "end" : "move",
        id: r.event.id,
        start: r.start,
        end: r.end,
        origin,
        source: item.closest<HTMLElement>("[data-drag-root]") ?? item,
        tag: r.spansDays ? "bar" : undefined,
      });
    } else if (target.closest("[data-day-index]")) {
      drag.begin(event, { kind: "create", id: null, start: 0, end: 0, origin, source: null });
      event.preventDefault();
    }
  };

  /* -------------------------------------------------- keys on events */

  useEffect(() => {
    const id = refocusRef.current;
    if (!id) return;
    refocusRef.current = null;
    rootRef.current?.querySelector<HTMLElement>(`[data-event-id="${CSS.escape(id)}"]`)?.focus();
  });

  const onEventKeyDown = (r: ResolvedEvent) => (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (r.event.id === DRAFT_ID) return;
    const key = event.key;
    if (key === "Delete" || key === "Backspace") {
      event.preventDefault();
      onDelete(r.event.id);
      return;
    }
    if (!event.altKey) return;
    let days = 0;
    if (key === "ArrowLeft" || key === "ArrowRight") {
      days = (key === "ArrowRight" ? 1 : -1) * (getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1);
    } else if (key === "ArrowUp" || key === "ArrowDown") {
      days = key === "ArrowDown" ? 7 : -7;
    } else return;
    event.preventDefault();
    refocusRef.current = r.event.id;
    onEventChange(r.event.id, r.start + days * DAY_MINUTES, r.end + days * DAY_MINUTES);
  };

  /* ------------------------------------------------------------- render */

  const eventPiece = (piece: (typeof laid)[number]["placed"][number], week: number) => {
    const { r } = piece;
    const id = r.event.id;
    // A bar split by a week's end opens from its first piece only.
    const firstPiece = r.start >= dayStamps[week * 7] || week === 0;
    const isOpen = openId === id && firstPiece;
    const bar = r.spansDays;
    return (
      <div
        key={id}
        data-drag-root=""
        className={styles.slot}
        style={{
          gridColumn: `${piece.from + 1} / ${piece.to + 1}`,
          gridRow: piece.lane + 1,
          ["--lab-accent" as string]: ACCENT_TOKEN[r.color],
          // Its place in the cell's stack, for the station's staggered entrance.
          ["--enter-order" as string]: piece.lane,
        }}
      >
        <Popover
          open={isOpen && !sheet}
          onOpenChange={(next) => {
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
            className={`${bar ? styles.bar : styles.pill} ${r.event.tentative ? styles.tentative : ""} ${
              id === DRAFT_ID ? styles.draft : ""
            }`}
            data-event-id={id}
            aria-label={`${r.event.title || "New event"}, ${
              bar ? format.span(startOfDay(r.start), r.end) : `${format.dayFull(r.start)}, ${format.range(r.start, r.end)}`
            }${r.event.tentative ? ", tentative" : ""}`}
            aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight Alt+ArrowUp Alt+ArrowDown Delete"
            onKeyDown={onEventKeyDown(r)}
          >
            {!bar && <span className={styles.dot} aria-hidden="true" />}
            {!bar && <span className={styles.time}>{format.time(r.start)}</span>}
            <span className={styles.title}>
              {bar && r.start < dayStamps[week * 7] && <span aria-hidden="true">‹ </span>}
              {r.event.title || "(No title)"}
            </span>
          </button>
        </Popover>
        {bar && id !== DRAFT_ID && r.end <= dayStamps[week * 7] + 7 * DAY_MINUTES && (
          <span className={styles.grip} data-grip="end" aria-hidden="true" />
        )}
      </div>
    );
  };

  return (
    <div
      ref={rootRef}
      className={styles.month}
      data-fit={fit || undefined}
      role="group"
      aria-label={label}
      style={{ ["--mv-lanes" as string]: maxLanes }}
      onPointerDown={onPointerDown}
      onPointerMove={(event) => drag.onPointerMove(event)}
      onPointerUp={drag.onPointerUp}
      onPointerCancel={drag.onPointerCancel}
      onContextMenuCapture={drag.onContextMenuCapture}
      onKeyDown={drag.onKeyDown}
    >
      <div className={styles.head} aria-hidden="true">
        {weeks[0].map((d) => (
          <span key={d} className={styles.weekday}>
            <span className={styles.weekdayShort}>{format.weekdayShort(toStamp(d)!)}</span>
            <span className={styles.weekdayNarrow}>{format.weekdayNarrow(toStamp(d)!)}</span>
          </span>
        ))}
      </div>
      <div ref={weeksRef} className={styles.weeks}>
        {weeks.map((week, w) => (
          <div key={week[0]} className={styles.week}>
            {week.map((d, i) => {
              const stamp = dayStamps[w * 7 + i];
              const hidden = laid[w].hidden[i];
              return (
                <div
                  key={d}
                  className={styles.cell}
                  data-day-index={w * 7 + i}
                  data-outside={!sameMonth(d, month) || undefined}
                  data-today={d === today || undefined}
                >
                  <button
                    type="button"
                    className={styles.dayNumber}
                    data-no-drag=""
                    aria-label={format.dayFull(stamp)}
                    aria-current={d === today ? "date" : undefined}
                    onClick={() => onDayOpen(d)}
                  >
                    {format.dayNumber(stamp)}
                  </button>
                  {hidden > 0 && (
                    <button
                      type="button"
                      className={styles.more}
                      data-no-drag=""
                      aria-label={`${hidden} more on ${format.dayFull(stamp)}`}
                      onClick={() => onDayOpen(d)}
                    >
                      <span className={styles.moreLong}>{moreLabel(hidden)}</span>
                      <span className={styles.moreShort}>{moreShortLabel(hidden)}</span>
                    </button>
                  )}
                </div>
              );
            })}
            <div className={styles.lanes}>
              {laid[w].placed.filter((p) => p.lane < shown).map((p) => eventPiece(p, w))}
            </div>
          </div>
        ))}
        <span ref={ghostRef} className={styles.ghost} hidden aria-hidden="true" />
      </div>
    </div>
  );
}
