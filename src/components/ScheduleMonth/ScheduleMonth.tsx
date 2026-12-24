'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import '../../behaviors/schedule-accent.css';
import './ScheduleMonth.css';
import { logicalArrowKey } from '../../behaviors/direction';
import { useLocale } from '../../behaviors/LocaleProvider';
import { weekStartOf, type Weekday } from '../../behaviors/locale';
import { useScheduleDrag } from '../../behaviors/useScheduleDrag';
import { useScheduleNow } from '../../behaviors/useScheduleNow';
import { scheduleFormat } from '../../schedule/format';
import { layoutLanes } from '../../schedule/lanes';
import type { ResolvedEvent } from '../../schedule/model';
import { DAY_MINUTES, dayString, minuteOfDay, monthWeeks, sameMonth, startOfDay, toStamp, type Stamp } from '../../schedule/time';
import { Popover } from '../Popover/Popover';

/** Props owned by ScheduleMonth itself — everything else falls through to the wrapper. */
type ScheduleMonthOwnProps = {
  /** The month shown, as `YYYY-MM`. */
  month: string;
  /** The events, resolved against their calendars (`resolveEvents` from `rift-ds/schedule`). */
  events: ResolvedEvent[];
  /**
   * Now, as `YYYY-MM-DDTHH:mm` (or a day), which marks today. Unset, the
   * device's clock, read in the browser only: a server render marks no
   * today, and the browser adds it.
   */
  now?: string;
  /** The most event lanes a day shows before "+N more"; with `fit`, the fewest. */
  maxLanes?: number;
  /** Fills the height its container gives it, the weeks sharing it and each day showing as many lanes as fit. */
  fit?: boolean;
  /** The event whose details are open, by id, for a host that owns it. Pair it with `onOpenEventIdChange`. */
  openEventId?: string | null;
  /** The event open first, when the month owns which one is open. */
  defaultOpenEventId?: string | null;
  /** Called with an event's id when the reader opens it, and null when it closes. */
  onOpenEventIdChange?: (id: string | null) => void;
  /**
   * Draws an open event's details in a Popover beside it. Left out, no
   * popover opens: the host shows the open event where it likes (a sheet on
   * a phone, a side panel) from `onOpenEventIdChange`.
   */
  renderEventPanel?: (event: ResolvedEvent) => React.ReactNode;
  /** Called with an event's new start and end (stamps) when the reader drags it to other days, drags a bar's end, or moves it with Alt and an arrow. */
  onEventChange?: (id: string, start: Stamp, end: Stamp) => void;
  /** Called with a new all-day event's start and end (the midnight after its last day) when the reader drags across empty days, or presses one when `onEmptyPress` is unset. */
  onEventCreate?: (start: Stamp, end: Stamp) => void;
  /** Takes a plain press on an empty day instead of `onEventCreate` (a drag still creates): the day's span, and where the pointer went down, for a quick-create panel. */
  onEmptyPress?: (start: Stamp, end: Stamp, x: number, y: number) => void;
  /** Called with an event's id when the reader presses Delete or Backspace on it. */
  onEventDelete?: (id: string) => void;
  /** Called with a day (`YYYY-MM-DD`) when its number or its "+N more" is pressed: a schedule opens that day. */
  onDayPress?: (day: string) => void;
  /** An event being created (a quick-create draft): drawn dashed, and no key or drag moves it. */
  draftEventId?: string;
  /** Shows the schedule without letting it change: no drags, keys or creating. Opening an event and a day still works. */
  readOnly?: boolean;
  /** Drops the frame (border, fill, radius), for a surface that already draws one. */
  bare?: boolean;
  /**
   * The BCP 47 locale the month writes its dates and times in, such as
   * `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`.
   */
  locale?: string;
  /**
   * The day a week starts on, 0 (Sunday) to 6 (Saturday).
   * @default the first day of the week in `locale`
   */
  weekStartsOn?: Weekday;
  /** The words for a day with more than fits: "+2 more". */
  moreLabel?: (count: number) => string;
  /** The same in a day too narrow for the words (a month on a phone): "+2". */
  moreShortLabel?: (count: number) => string;
  /** The "+N more" button's accessible name, given the count and the day written in full. */
  moreActionLabel?: (count: number, day: string) => string;
  /** What an event with no title shows. */
  untitledLabel?: string;
  /** The word added to a tentative event's accessible name. */
  tentativeLabel?: string;
  /** Additional CSS classes */
  className?: string;
};

export interface ScheduleMonthProps
  extends ScheduleMonthOwnProps,
    Omit<React.ComponentPropsWithRef<'div'>, keyof ScheduleMonthOwnProps> {}

type DayPoint = { day: number };

/**
 * A schedule's month: the weeks that cover it, a cell per day, timed events
 * as pills (dot, start, title) and all-day or multi-day events as bars
 * across their days. Each week is laid out by `layoutLanes`, so a bar keeps
 * one lane across its days and a day lists its bars before its timed events
 * by the clock; a day shows `maxLanes` lanes and "+N more" past them, so
 * every month's cells are the same height (or, with `fit`, as many as the
 * height holds).
 *
 * Pressing an event opens it; dragging moves it by whole days, keeping its
 * time, and a bar's end drags to change its last day. Dragging across empty
 * days creates an all-day event. On a focused event Alt+Left and Alt+Right
 * move it a day in the reading direction, Alt+Up and Alt+Down a week, and
 * Delete removes it. A drag draws through the DOM and the host hears it
 * once, on release; Escape cancels it. A day too narrow for words keeps
 * every item whole: one-letter weekdays, "+2", events as coloured chips.
 */
export function ScheduleMonth({
  month,
  events,
  now: nowProp,
  maxLanes = 3,
  fit = false,
  openEventId: openProp,
  defaultOpenEventId = null,
  onOpenEventIdChange,
  renderEventPanel,
  onEventChange,
  onEventCreate,
  onEmptyPress,
  onEventDelete,
  onDayPress,
  draftEventId,
  readOnly = false,
  bare = false,
  locale: localeProp,
  weekStartsOn,
  moreLabel = (count) => `+${count} more`,
  moreShortLabel = (count) => `+${count}`,
  moreActionLabel = (count, day) => `${count} more on ${day}`,
  untitledLabel = '(No title)',
  tentativeLabel = 'tentative',
  className = '',
  style,
  ref,
  ...rest
}: ScheduleMonthProps) {
  const locale = useLocale(localeProp);
  const format = useMemo(() => scheduleFormat(locale), [locale]);
  const weekFirst = weekStartsOn ?? weekStartOf(locale);
  const now = useScheduleNow(nowProp, 'day');
  const today = now === null ? null : dayString(now);
  const firstDay = `${month}-01`;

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
  const weeksRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLSpanElement>(null);
  // An event moved by the keys keeps focus once it re-renders on its new day.
  const refocus = useRef<string | null>(null);

  const weeks = useMemo(() => monthWeeks(firstDay, weekFirst), [firstDay, weekFirst]);

  /* Filling, the lanes a day shows are measured from a week's height: what
     is left under the day's number, less the "+N more" line, over one lane
     and its gap. The cells' own minimum stays at `maxLanes`, so the count
     can fall again when the month shrinks. */
  const [fitted, setFitted] = useState(maxLanes);
  useEffect(() => {
    const node = weeksRef.current;
    if (!fit || !node) {
      setFitted(maxLanes);
      return;
    }
    const measure = () => {
      const week = node.querySelector<HTMLElement>('.ds-schedule-month__week');
      const lanes = week?.querySelector<HTMLElement>('.ds-schedule-month__lanes');
      const cell = week?.querySelector<HTMLElement>('.ds-schedule-month__cell');
      if (!week || !lanes || !cell) return;
      const grid = getComputedStyle(lanes);
      const lane = parseFloat(grid.gridAutoRows);
      const gap = parseFloat(grid.rowGap) || 0;
      const cellStyle = getComputedStyle(cell);
      const room = week.clientHeight - lanes.offsetTop - parseFloat(cellStyle.lineHeight) - parseFloat(cellStyle.paddingBlockEnd);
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
  const dayStamps = useMemo(() => days.map((d) => toStamp(d) ?? 0), [days]);
  const first = dayStamps[0];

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
        const placed = pieces.map((p) => ({ ...p, lane: placements.get(p.id)?.lane ?? 0 }));
        // A day's hidden count: the pieces over it past the last lane shown.
        const hidden = Array.from({ length: 7 }, (_, d) => placed.filter((p) => p.lane >= shown && p.from <= d && d < p.to).length);
        return { placed, hidden };
      }),
    [weeks, dayStamps, events, shown],
  );

  /* ---------------------------------------------------- pointer → day */

  const cells = () => weeksRef.current?.querySelectorAll<HTMLElement>('[data-day-index]') ?? [];

  const pointAt = useCallback((x: number, y: number): DayPoint => {
    let day = 0;
    let best = Infinity;
    cells().forEach((cell, i) => {
      const r = cell.getBoundingClientRect();
      const dx = x < r.left ? r.left - x : x >= r.right ? x - r.right : 0;
      const dy = y < r.top ? r.top - y : y >= r.bottom ? y - r.bottom : 0;
      if (dx + dy < best) {
        best = dx + dy;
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
      if (press.kind === 'move') {
        const shift = (at.day - press.origin.day) * DAY_MINUTES;
        start += shift;
        end += shift;
      } else if (press.kind === 'end') {
        end = Math.max(startOfDay(start) + DAY_MINUTES, dayStamps[at.day] + DAY_MINUTES);
      } else if (press.kind === 'create') {
        start = dayStamps[Math.min(press.origin.day, at.day)];
        end = dayStamps[Math.max(press.origin.day, at.day)] + DAY_MINUTES;
      }
      return { start, end, lane: at.day };
    },
    preview: (press, result) => {
      const bar = press.kind === 'create' || press.tag === 'bar';
      // The days it would cover: a bar its whole run, a timed event the day it starts on.
      const from = index(result.start);
      const to = bar ? index(result.end - 1) : from;
      const all = cells();
      all.forEach((cell, i) => {
        if (i >= from && i <= to) cell.setAttribute('data-preview', '');
        else cell.removeAttribute('data-preview');
      });
      const ghost = ghostRef.current;
      const target = all[Math.max(0, Math.min(days.length - 1, from))];
      if (!ghost || !target || !weeksRef.current) return;
      ghost.textContent = bar
        ? format.span(startOfDay(result.start), startOfDay(result.end - 1) + DAY_MINUTES)
        : `${format.dayShort(result.start)}, ${format.time(result.start)}`;
      ghost.style.insetBlockStart = `${target.offsetTop}px`;
      ghost.style.insetInlineStart = `${(target.offsetLeft / weeksRef.current.offsetWidth) * 100}%`;
      ghost.hidden = false;
    },
    clear: () => {
      cells().forEach((cell) => cell.removeAttribute('data-preview'));
      if (ghostRef.current) ghostRef.current.hidden = true;
    },
    onCommit: (press, result) => {
      if (press.kind === 'create') onEventCreate?.(result.start, result.end);
      else if (press.id && (result.start !== press.start || result.end !== press.end)) onEventChange?.(press.id, result.start, result.end);
    },
    onPress: (press, x, y) => {
      if (press.kind !== 'create') return;
      const start = dayStamps[press.origin.day];
      if (onEmptyPress) onEmptyPress(start, start + DAY_MINUTES, x, y);
      else onEventCreate?.(start, start + DAY_MINUTES);
    },
  });

  const moves = !readOnly && onEventChange !== undefined;
  const creates = !readOnly && (onEventCreate !== undefined || onEmptyPress !== undefined);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (readOnly || event.button !== 0 || drag.isActive()) return;
    const target = event.target as HTMLElement;
    if (target.closest('[data-no-drag], [role="dialog"]')) return;
    const grip = target.closest<HTMLElement>('[data-grip]');
    const item = grip
      ? (grip.closest<HTMLElement>('[data-drag-root]')?.querySelector<HTMLElement>('[data-event-id]') ?? null)
      : target.closest<HTMLElement>('[data-event-id]');
    const origin = pointAt(event.clientX, event.clientY);
    if (item) {
      const r = events.find((e) => e.event.id === item.dataset.eventId);
      if (!r || r.event.id === draftEventId || r.event.locked || !moves) return;
      drag.begin(event, {
        kind: grip ? 'end' : 'move',
        id: r.event.id,
        start: r.start,
        end: r.end,
        origin,
        source: item.closest<HTMLElement>('[data-drag-root]') ?? item,
        tag: r.spansDays ? 'bar' : undefined,
      });
    } else if (creates && target.closest('[data-day-index]')) {
      drag.begin(event, { kind: 'create', id: null, start: 0, end: 0, origin, source: null });
      event.preventDefault();
    }
  };

  /* -------------------------------------------------- keys on events */

  useEffect(() => {
    const id = refocus.current;
    if (!id) return;
    refocus.current = null;
    rootRef.current?.querySelector<HTMLElement>(`[data-event-id="${CSS.escape(id)}"]`)?.focus();
  });

  const onEventKeyDown = (r: ResolvedEvent) => (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (readOnly || r.event.locked || r.event.id === draftEventId) return;
    const key = logicalArrowKey(event.key, event.currentTarget);
    if ((key === 'Delete' || key === 'Backspace') && onEventDelete) {
      event.preventDefault();
      onEventDelete(r.event.id);
      return;
    }
    if (!event.altKey || !onEventChange) return;
    const shift = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[key];
    if (shift === undefined) return;
    event.preventDefault();
    refocus.current = r.event.id;
    onEventChange(r.event.id, r.start + shift * DAY_MINUTES, r.end + shift * DAY_MINUTES);
  };

  const keys = readOnly
    ? undefined
    : [onEventChange && 'Alt+ArrowLeft Alt+ArrowRight Alt+ArrowUp Alt+ArrowDown', onEventDelete && 'Delete'].filter(Boolean).join(' ') ||
      undefined;

  /* ------------------------------------------------------------- render */

  const eventPiece = (piece: (typeof laid)[number]['placed'][number], week: number) => {
    const { r } = piece;
    const id = r.event.id;
    // A bar split by a week's end opens from its first piece only.
    const firstPiece = r.start >= dayStamps[week * 7] || week === 0;
    const isOpen = openId === id && firstPiece;
    const popover = isOpen && renderEventPanel !== undefined;
    const bar = r.spansDays;
    const title = r.event.title || untitledLabel;
    const button = (
      <button
        type="button"
        className={[
          bar ? 'ds-schedule-month__bar' : 'ds-schedule-month__pill',
          r.event.tentative ? 'ds-schedule-month__event--tentative' : '',
          id === draftEventId ? 'ds-schedule-month__event--draft' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        data-event-id={id}
        aria-expanded={renderEventPanel ? undefined : isOpen}
        aria-label={`${title}, ${
          bar ? format.span(startOfDay(r.start), r.end) : `${format.dayFull(r.start)}, ${format.range(r.start, r.end)}`
        }${r.event.tentative ? `, ${tentativeLabel}` : ''}`}
        data-locked={r.event.locked || undefined}
        aria-keyshortcuts={id === draftEventId || r.event.locked ? undefined : keys}
        onKeyDown={onEventKeyDown(r)}
        onClick={
          renderEventPanel
            ? undefined
            : () => {
                if (drag.consumeClick()) return;
                setOpen(isOpen ? null : id);
              }
        }
      >
        {!bar && <span className="ds-schedule-month__dot" aria-hidden="true" />}
        {!bar && <span className="ds-schedule-month__time">{format.time(r.start)}</span>}
        <span className="ds-schedule-month__title">
          {bar && r.start < dayStamps[week * 7] && <span aria-hidden="true">‹ </span>}
          {title}
        </span>
      </button>
    );
    return (
      <div
        key={id}
        data-drag-root=""
        data-schedule-color={r.color}
        className="ds-schedule-month__slot"
        style={{ gridColumn: `${piece.from + 1} / ${piece.to + 1}`, gridRow: piece.lane + 1 }}
      >
        {renderEventPanel ? (
          <Popover
            open={popover}
            onOpenChange={(next) => {
              if (next && drag.consumeClick()) return;
              setOpen(next ? id : isOpen ? null : openId);
            }}
            position="end"
            className="ds-schedule-month__popover"
            aria-label={title}
            content={popover ? renderEventPanel(r) : null}
          >
            {button}
          </Popover>
        ) : (
          button
        )}
        {bar && moves && !r.event.locked && id !== draftEventId && r.end <= dayStamps[week * 7] + 7 * DAY_MINUTES && (
          <span className="ds-schedule-month__grip" data-grip="end" aria-hidden="true" />
        )}
      </div>
    );
  };

  const classes = [
    'ds-schedule-month',
    bare ? 'ds-schedule-month--bare' : '',
    fit ? 'ds-schedule-month--fit' : '',
    readOnly ? 'ds-schedule-month--read-only' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      aria-label={format.month(toStamp(firstDay) ?? 0)}
      {...rest}
      ref={setRef}
      role="group"
      className={classes}
      style={{ ...style, ['--ds-schedule-month-lanes' as string]: maxLanes }}
      data-creates={creates || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={(event) => drag.onPointerMove(event)}
      onPointerUp={drag.onPointerUp}
      onPointerCancel={drag.onPointerCancel}
      onContextMenuCapture={drag.onContextMenuCapture}
      onKeyDown={drag.onKeyDown}
    >
      <div className="ds-schedule-month__head" aria-hidden="true">
        {weeks[0].map((d) => (
          <span key={d} className="ds-schedule-month__weekday">
            <span className="ds-schedule-month__weekday-short">{format.weekdayShort(toStamp(d) ?? 0)}</span>
            <span className="ds-schedule-month__weekday-narrow">{format.weekdayNarrow(toStamp(d) ?? 0)}</span>
          </span>
        ))}
      </div>
      <div ref={weeksRef} className="ds-schedule-month__weeks">
        {weeks.map((week, w) => (
          <div key={week[0]} className="ds-schedule-month__week">
            {week.map((d, i) => {
              const stamp = dayStamps[w * 7 + i];
              const hidden = laid[w].hidden[i];
              const dayName = format.dayFull(stamp);
              return (
                <div
                  key={d}
                  className="ds-schedule-month__cell"
                  data-day-index={w * 7 + i}
                  data-outside={!sameMonth(d, firstDay) || undefined}
                >
                  {onDayPress ? (
                    <button
                      type="button"
                      className="ds-schedule-month__day-number"
                      data-no-drag=""
                      aria-label={dayName}
                      aria-current={d === today ? 'date' : undefined}
                      onClick={() => onDayPress(d)}
                    >
                      {format.dayNumber(stamp)}
                    </button>
                  ) : (
                    <span className="ds-schedule-month__day-number" aria-current={d === today ? 'date' : undefined}>
                      {format.dayNumber(stamp)}
                    </span>
                  )}
                  {hidden > 0 &&
                    (onDayPress ? (
                      <button
                        type="button"
                        className="ds-schedule-month__more"
                        data-no-drag=""
                        aria-label={moreActionLabel(hidden, dayName)}
                        onClick={() => onDayPress(d)}
                      >
                        <span className="ds-schedule-month__more-long">{moreLabel(hidden)}</span>
                        <span className="ds-schedule-month__more-short">{moreShortLabel(hidden)}</span>
                      </button>
                    ) : (
                      <span className="ds-schedule-month__more">
                        <span className="ds-schedule-month__more-long">{moreLabel(hidden)}</span>
                        <span className="ds-schedule-month__more-short">{moreShortLabel(hidden)}</span>
                      </span>
                    ))}
                </div>
              );
            })}
            <div className="ds-schedule-month__lanes">
              {laid[w].placed.filter((p) => p.lane < shown).map((p) => eventPiece(p, w))}
            </div>
          </div>
        ))}
        <span ref={ghostRef} className="ds-schedule-month__ghost" hidden aria-hidden="true" />
      </div>
    </div>
  );
}
