'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import '../../behaviors/schedule-accent.css';
import './ScheduleAgenda.css';
import { useLocale } from '../../behaviors/LocaleProvider';
import { weekStartOf, type Weekday } from '../../behaviors/locale';
import { useScheduleNow } from '../../behaviors/useScheduleNow';
import { scheduleFormat } from '../../schedule/format';
import type { ResolvedEvent } from '../../schedule/model';
import { DAY_MINUTES, dayString, startOfDay, toStamp, weekStart, type Stamp } from '../../schedule/time';
import { Popover } from '../Popover/Popover';

/** Props owned by ScheduleAgenda itself — everything else falls through to the wrapper. */
type ScheduleAgendaOwnProps = {
  /** The first day listed, as `YYYY-MM-DD`. */
  from: string;
  /** How many days the stretch runs from `from`. */
  days?: number;
  /** The events, resolved against their calendars (`resolveEvents` from `rift-ds/schedule`). */
  events: ResolvedEvent[];
  /**
   * Now, as `YYYY-MM-DDTHH:mm` (or a day), which marks today and keeps its
   * row when it is empty. Unset, the device's clock, read in the browser
   * only: a server render marks no today, and the browser adds it.
   */
  now?: string;
  /** The event whose details are open, by id, for a host that owns it. Pair it with `onOpenEventIdChange`. */
  openEventId?: string | null;
  /** The event open first, when the agenda owns which one is open. */
  defaultOpenEventId?: string | null;
  /** Called with an event's id when the reader opens it, and null when it closes. */
  onOpenEventIdChange?: (id: string | null) => void;
  /**
   * Draws an open event's details in a Popover under its row. Left out, no
   * popover opens: the host shows the open event where it likes (a sheet on
   * a phone, a side panel) from `onOpenEventIdChange`.
   */
  renderEventPanel?: (event: ResolvedEvent) => React.ReactNode;
  /** Called with an event's new start and end (stamps) when the reader moves it a day with Alt+Up or Alt+Down. */
  onEventChange?: (id: string, start: Stamp, end: Stamp) => void;
  /** Called with an event's id when the reader presses Delete or Backspace on its row. */
  onEventDelete?: (id: string) => void;
  /** Makes each day's date a button, called with the day (`YYYY-MM-DD`): a schedule opens that day. */
  onDayPress?: (day: string) => void;
  /** Keeps today's row when it has nothing in it, a button that calls this with today (`YYYY-MM-DD`) to create an event. */
  onEmptyTodayPress?: (day: string) => void;
  /** Shows the schedule without letting it change: no key moves or deletes, no create on an empty today. Opening an event still works. */
  readOnly?: boolean;
  /** Drops the frame (border, fill, radius), for a surface that already draws one. */
  bare?: boolean;
  /**
   * The BCP 47 locale the agenda writes its dates and times in, such as
   * `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`.
   */
  locale?: string;
  /**
   * The day a week starts on, 0 (Sunday) to 6 (Saturday): where the week headings fall.
   * @default the first day of the week in `locale`
   */
  weekStartsOn?: Weekday;
  /** The time column of an all-day event. */
  allDayLabel?: string;
  /** What a stretch with no events says. */
  emptyLabel?: string;
  /** The note on a multi-day event's later days, given the day and the count. */
  dayOfLabel?: (day: number, of: number) => string;
  /** The word beside a tentative event's title. */
  tentativeLabel?: string;
  /** What an empty today says. */
  emptyTodayLabel?: string;
  /** The empty today's accessible name: what pressing it does. */
  emptyTodayActionLabel?: string;
  /** A day button's accessible name, given the day written in full. */
  dayPressLabel?: (day: string) => string;
  /** Additional CSS classes */
  className?: string;
};

export interface ScheduleAgendaProps
  extends ScheduleAgendaOwnProps,
    Omit<React.ComponentPropsWithRef<'div'>, keyof ScheduleAgendaOwnProps> {}

/**
 * A schedule as a list (a desk calendar's "Schedule" view): the days of a
 * stretch that have events, each day's events in the order they start,
 * all-day events first. Days with nothing are left out, but for today when
 * `onEmptyTodayPress` is set; a stretch with nothing at all says so. Each week
 * after the first opens with its range as a heading, so a long list keeps
 * its place. An event over several days is listed on each, its later days
 * marked "Day 2 of 3".
 *
 * Each row is its event's button: it opens the event (a Popover through
 * `renderEventPanel`, or the host's own panel). Keys on a focused row:
 * Alt+Up and Alt+Down move the event a day, Delete removes it, unless
 * `readOnly`. Narrower than a phone, the date sits beside full-width cards
 * in the event's colour, by the agenda's own width.
 */
export function ScheduleAgenda({
  from,
  days = 14,
  events,
  now: nowProp,
  openEventId: openProp,
  defaultOpenEventId = null,
  onOpenEventIdChange,
  renderEventPanel,
  onEventChange,
  onEventDelete,
  onDayPress,
  onEmptyTodayPress,
  readOnly = false,
  bare = false,
  locale: localeProp,
  weekStartsOn,
  allDayLabel = 'All day',
  emptyLabel = 'Nothing scheduled.',
  dayOfLabel = (day, of) => `Day ${day} of ${of}`,
  tentativeLabel = 'Tentative',
  emptyTodayLabel = 'Nothing planned. Press to create.',
  emptyTodayActionLabel = 'Nothing planned today. Create an event',
  dayPressLabel = (day) => `Open ${day}`,
  className = '',
  ref,
  ...rest
}: ScheduleAgendaProps) {
  const locale = useLocale(localeProp);
  const format = useMemo(() => scheduleFormat(locale), [locale]);
  const weekFirst = weekStartsOn ?? weekStartOf(locale);
  const now = useScheduleNow(nowProp, 'day');
  const today = now === null ? null : dayString(now);
  const [openOwn, setOpenOwn] = useState<string | null>(defaultOpenEventId);
  const openId = openProp !== undefined ? openProp : openOwn;
  const setOpen = (id: string | null) => {
    if (openProp === undefined) setOpenOwn(id);
    onOpenEventIdChange?.(id);
  };

  const rootRef = useRef<HTMLDivElement | null>(null);
  const setRef = (node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };
  // An event moved by the keys keeps focus on its row once it re-renders on its new day.
  const refocus = useRef<string | null>(null);

  const start = toStamp(from) ?? 0;
  const end = start + days * DAY_MINUTES;
  const creates = !readOnly && onEmptyTodayPress !== undefined;

  const groups = useMemo(() => {
    const out: { day: Stamp; week: string | null; rows: { r: ResolvedEvent; nth: number; of: number }[] }[] = [];
    let lastWeek: string | null = null;
    for (let d = start; d < end; d += DAY_MINUTES) {
      const rows = events
        .filter((r) => r.start < d + DAY_MINUTES && r.end > d && (r.spansDays || startOfDay(r.start) === d))
        .map((r) => ({
          r,
          nth: Math.round((d - startOfDay(r.start)) / DAY_MINUTES) + 1,
          of: Math.max(1, Math.round((r.end - startOfDay(r.start)) / DAY_MINUTES)),
        }))
        .sort((a, b) => Number(b.r.spansDays) - Number(a.r.spansDays) || a.r.start - b.r.start);
      if (!rows.length && !(creates && dayString(d) === today)) continue;
      // A week heading before each week after the first listed.
      const week = weekStart(dayString(d), weekFirst);
      out.push({ day: d, week: lastWeek !== null && week !== lastWeek ? week : null, rows });
      lastWeek = week;
    }
    return out;
  }, [events, start, end, today, weekFirst, creates]);

  useEffect(() => {
    const id = refocus.current;
    if (!id) return;
    refocus.current = null;
    rootRef.current?.querySelector<HTMLElement>(`[data-event-id="${CSS.escape(id)}"]`)?.focus();
  });

  const onRowKeyDown = (r: ResolvedEvent) => (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (readOnly || r.event.locked) return;
    if ((event.key === 'Delete' || event.key === 'Backspace') && onEventDelete) {
      event.preventDefault();
      onEventDelete(r.event.id);
      return;
    }
    if (!event.altKey || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') || !onEventChange) return;
    event.preventDefault();
    const shift = (event.key === 'ArrowDown' ? 1 : -1) * DAY_MINUTES;
    refocus.current = r.event.id;
    onEventChange(r.event.id, r.start + shift, r.end + shift);
  };

  const keys = readOnly
    ? undefined
    : [onEventChange && 'Alt+ArrowUp Alt+ArrowDown', onEventDelete && 'Delete'].filter(Boolean).join(' ') || undefined;
  const classes = ['ds-schedule-agenda', bare ? 'ds-schedule-agenda--bare' : '', className].filter(Boolean).join(' ');

  return (
    <div aria-label={format.span(start, end)} {...rest} ref={setRef} role="group" className={classes}>
      {groups.length === 0 && <p className="ds-schedule-agenda__empty">{emptyLabel}</p>}
      {groups.map(({ day, week, rows }) => {
        const isToday = dayString(day) === today;
        const weekStamp = week === null ? null : toStamp(week);
        const dayName = format.dayFull(day);
        const dateInner = (
          <>
            <span className="ds-schedule-agenda__day-number">{format.dayNumber(day)}</span>
            <span className="ds-schedule-agenda__date-text">
              <span className="ds-schedule-agenda__date-month">{format.monthShort(day)}, </span>
              {format.weekdayShort(day)}
            </span>
          </>
        );
        return (
          <React.Fragment key={day}>
            {weekStamp !== null && weekStamp !== undefined && (
              <h3 className="ds-schedule-agenda__week">{format.span(weekStamp, weekStamp + 7 * DAY_MINUTES)}</h3>
            )}
            <section className="ds-schedule-agenda__day" aria-label={dayName}>
              {onDayPress ? (
                <button
                  type="button"
                  className="ds-schedule-agenda__date"
                  aria-current={isToday ? 'date' : undefined}
                  aria-label={dayPressLabel(dayName)}
                  onClick={() => onDayPress(dayString(day))}
                >
                  {dateInner}
                </button>
              ) : (
                <span className="ds-schedule-agenda__date" aria-current={isToday ? 'date' : undefined} aria-hidden="true">
                  {dateInner}
                </span>
              )}
              {rows.length === 0 && creates ? (
                <button
                  type="button"
                  className="ds-schedule-agenda__empty-today"
                  aria-label={emptyTodayActionLabel}
                  onClick={() => onEmptyTodayPress!(dayString(day))}
                >
                  {emptyTodayLabel}
                </button>
              ) : (
                <ul className="ds-schedule-agenda__rows">
                  {rows.map(({ r, nth, of }) => {
                    // A multi-day event opens from its first listed day only.
                    const firstListed = nth === 1 || day === start;
                    const isOpen = openId === r.event.id && firstListed;
                    const popover = isOpen && renderEventPanel !== undefined;
                    const meta = [of > 1 ? dayOfLabel(nth, of) : null, r.event.location, r.event.tentative ? tentativeLabel : null]
                      .filter(Boolean)
                      .join(' · ');
                    const row = (
                      <button
                        type="button"
                        className={['ds-schedule-agenda__row', r.event.tentative ? 'ds-schedule-agenda__row--tentative' : '']
                          .filter(Boolean)
                          .join(' ')}
                        data-schedule-color={r.color}
                        data-event-id={r.event.id}
                        aria-expanded={renderEventPanel ? undefined : isOpen}
                        aria-keyshortcuts={r.event.locked ? undefined : keys}
                        onKeyDown={onRowKeyDown(r)}
                        onClick={renderEventPanel ? undefined : () => setOpen(isOpen ? null : r.event.id)}
                      >
                        <span className="ds-schedule-agenda__when">{r.spansDays ? allDayLabel : format.range(r.start, r.end)}</span>
                        <span className="ds-schedule-agenda__dot" aria-hidden="true" />
                        <span className="ds-schedule-agenda__what">
                          <span className="ds-schedule-agenda__title">{r.event.title}</span>
                          {meta && <span className="ds-schedule-agenda__meta">{meta}</span>}
                        </span>
                      </button>
                    );
                    return (
                      <li key={r.event.id}>
                        {renderEventPanel ? (
                          <Popover
                            open={popover}
                            onOpenChange={(next) => setOpen(next ? r.event.id : isOpen ? null : openId)}
                            position="bottom"
                            className="ds-schedule-agenda__popover"
                            aria-label={r.event.title}
                            content={popover ? renderEventPanel(r) : null}
                          >
                            {row}
                          </Popover>
                        ) : (
                          row
                        )}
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
