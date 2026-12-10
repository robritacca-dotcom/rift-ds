"use client";

/**
 * The agenda (a desk calendar's "Schedule"): the days of a stretch that
 * have events, each day's events in a list in the order they start, all-day
 * events first. Days with nothing are left out, but for today, which says
 * it has nothing planned and creates an event when pressed; a stretch with
 * nothing at all says so. Each week after the first opens with its range
 * as a heading, so a long list keeps its place.
 *
 * Each row is its event's button: press it for the details, in a Popover.
 * A day's date opens that day. Keys on a focused row: Alt+Up/Down moves the
 * event a day earlier or later, Delete removes it. An event over several
 * days is listed on each of them, its later days marked "Day 2 of 3".
 */

import React, { useEffect, useMemo, useRef } from "react";
import { Popover } from "rift-ds/components/Popover/Popover";
import type { ScheduleFormat } from "rift-ds/schedule";
import { ACCENT_TOKEN, type ResolvedEvent } from "rift-ds/schedule";
import { DAY_MINUTES, dayString, startOfDay, toStamp, weekStart, type DayString, type Stamp } from "rift-ds/schedule";
import { DRAFT_ID } from "./TimeGrid";
import styles from "./AgendaView.module.css";

export interface AgendaViewProps {
  /** The first day listed. */
  from: DayString;
  /** How many days the stretch runs. */
  days: number;
  events: ResolvedEvent[];
  now: Stamp | null;
  format: ScheduleFormat;
  openId: string | null;
  onOpenIdChange: (id: string | null) => void;
  onEventChange: (id: string, start: Stamp, end: Stamp) => void;
  onDelete: (id: string) => void;
  onDayOpen: (day: DayString) => void;
  renderPanel: (event: ResolvedEvent) => React.ReactNode;
  /** The station shows the open event in a sheet of its own (a phone), so no popover opens here; a press still sets the open event. */
  sheet?: boolean;
  /** Drops the frame (border, fill, corners), for a host that already gives the list its place: the stacked phone month. */
  plain?: boolean;
  label: string;
  /** The time column of an all-day event. */
  allDayLabel?: string;
  /** What a stretch with no events says. */
  emptyLabel?: string;
  /** The note on a multi-day event's later days. */
  dayOfLabel?: (day: number, of: number) => string;
  /** The day a week starts on, 0 for Sunday: where the week headings fall. */
  weekStartsOn?: number;
  /** Creates an event on a day: pressing an empty today does it. Without it, today is left out when empty. */
  onCreateDay?: (day: DayString) => void;
  /** What an empty today says. */
  emptyTodayLabel?: string;
  /** The empty today's name, for a screen reader: what pressing it does. */
  emptyTodayActionLabel?: string;
}

export function AgendaView({
  from,
  days,
  events,
  now,
  format,
  openId,
  onOpenIdChange,
  onEventChange,
  onDelete,
  onDayOpen,
  renderPanel,
  sheet = false,
  plain = false,
  label,
  allDayLabel = "All day",
  emptyLabel = "Nothing scheduled.",
  dayOfLabel = (day, of) => `Day ${day} of ${of}`,
  weekStartsOn = 0,
  onCreateDay,
  emptyTodayLabel = "Nothing planned. Press to create.",
  emptyTodayActionLabel = "Nothing planned today. Create an event",
}: AgendaViewProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const refocusRef = useRef<string | null>(null);
  const start = toStamp(from)!;
  const end = start + days * DAY_MINUTES;
  const today = now === null ? null : dayString(now);

  const groups = useMemo(() => {
    const out: { day: Stamp; week: DayString | null; rows: { r: ResolvedEvent; nth: number; of: number }[] }[] = [];
    let lastWeek: DayString | null = null;
    for (let d = start; d < end; d += DAY_MINUTES) {
      const rows = events
        .filter((r) => r.event.id !== DRAFT_ID && r.start < d + DAY_MINUTES && r.end > d && (r.spansDays || startOfDay(r.start) === d))
        .map((r) => ({
          r,
          nth: Math.round((d - startOfDay(r.start)) / DAY_MINUTES) + 1,
          of: Math.max(1, Math.round((r.end - startOfDay(r.start)) / DAY_MINUTES)),
        }))
        .sort((a, b) => Number(b.r.spansDays) - Number(a.r.spansDays) || a.r.start - b.r.start);
      if (!rows.length && !(onCreateDay && dayString(d) === today)) continue;
      // A week heading before each week after the first listed.
      const week = weekStart(dayString(d), weekStartsOn);
      out.push({ day: d, week: lastWeek !== null && week !== lastWeek ? week : null, rows });
      lastWeek = week;
    }
    return out;
  }, [events, start, end, today, weekStartsOn, onCreateDay]);

  useEffect(() => {
    const id = refocusRef.current;
    if (!id) return;
    refocusRef.current = null;
    rootRef.current?.querySelector<HTMLElement>(`[data-event-id="${CSS.escape(id)}"]`)?.focus();
  });

  const onRowKeyDown = (r: ResolvedEvent) => (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      onDelete(r.event.id);
      return;
    }
    if (!event.altKey || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) return;
    event.preventDefault();
    const shift = (event.key === "ArrowDown" ? 1 : -1) * DAY_MINUTES;
    refocusRef.current = r.event.id;
    onEventChange(r.event.id, r.start + shift, r.end + shift);
  };

  if (groups.length === 0) {
    return (
      <div ref={rootRef} className={styles.agenda} data-plain={plain || undefined} role="group" aria-label={label}>
        <p className={styles.empty}>{emptyLabel}</p>
      </div>
    );
  }

  return (
    <div ref={rootRef} className={styles.agenda} data-plain={plain || undefined} role="group" aria-label={label}>
      {groups.map(({ day, week, rows }) => {
        const isToday = dayString(day) === today;
        const weekFirst = week === null ? null : toStamp(week)!;
        return (
          <React.Fragment key={day}>
          {weekFirst !== null && (
            <h3 className={styles.week}>{format.span(weekFirst, weekFirst + 7 * DAY_MINUTES)}</h3>
          )}
          <section className={styles.day} aria-label={format.dayFull(day)}>
            <button
              type="button"
              className={styles.date}
              aria-current={isToday ? "date" : undefined}
              aria-label={`Open ${format.dayFull(day)}`}
              onClick={() => onDayOpen(dayString(day))}
            >
              <span className={styles.dayNumber}>{format.dayNumber(day)}</span>
              <span className={styles.dateText}>
                <span className={styles.dateMonth}>{format.monthShort(day)}, </span>
                {format.weekdayShort(day)}
              </span>
            </button>
            {rows.length === 0 && onCreateDay ? (
              <button
                type="button"
                className={styles.emptyToday}
                aria-label={emptyTodayActionLabel}
                onClick={() => onCreateDay(dayString(day))}
              >
                {emptyTodayLabel}
              </button>
            ) : (
            <ul className={styles.rows}>
              {rows.map(({ r, nth, of }, order) => {
                // A multi-day event opens from its first listed day only.
                const firstListed = nth === 1 || day === start;
                const isOpen = openId === r.event.id && firstListed;
                return (
                  <li
                    key={r.event.id}
                    // Its place in the day, for the station's staggered entrance.
                    style={{ ["--lab-accent" as string]: ACCENT_TOKEN[r.color], ["--enter-order" as string]: order }}
                  >
                    <Popover
                      open={isOpen && !sheet}
                      onOpenChange={(next) => onOpenIdChange(next ? r.event.id : isOpen ? null : openId)}
                      position="bottom"
                      className={styles.popover}
                      aria-label={r.event.title}
                      content={isOpen && !sheet ? renderPanel(r) : null}
                    >
                      <button
                        type="button"
                        className={`${styles.row} ${r.event.tentative ? styles.tentative : ""}`}
                        data-event-id={firstListed ? r.event.id : undefined}
                        // Every row of an event names it, for the view's right-click menu; only the first is its focus target.
                        data-event-ref={r.event.id}
                        aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown Delete"
                        onKeyDown={onRowKeyDown(r)}
                      >
                        <span className={styles.when}>
                          {r.spansDays ? allDayLabel : format.range(r.start, r.end)}
                        </span>
                        <span className={styles.dot} aria-hidden="true" />
                        <span className={styles.what}>
                          <span className={styles.title}>{r.event.title}</span>
                          {(of > 1 || r.event.location || r.event.tentative) && (
                            <span className={styles.meta}>
                              {[of > 1 ? dayOfLabel(nth, of) : null, r.event.location, r.event.tentative ? "Tentative" : null]
                                .filter(Boolean)
                                .join(" · ")}
                            </span>
                          )}
                        </span>
                      </button>
                    </Popover>
                  </li>
                );
              })}
            </ul>
            )}
          </section>
          </React.Fragment>
        );
      })}
    </div>
  );
}
