'use client';

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import '../../behaviors/schedule-accent.css';
import './ScheduleTimeGrid.css';
import { isRtl, logicalArrowKey } from '../../behaviors/direction';
import { useLocale } from '../../behaviors/LocaleProvider';
import { edgeScroll, useScheduleDrag } from '../../behaviors/useScheduleDrag';
import { useScheduleNow } from '../../behaviors/useScheduleNow';
import { scheduleFormat } from '../../schedule/format';
import { layoutLanes } from '../../schedule/lanes';
import type { ResolvedEvent, ScheduleEventKind } from '../../schedule/model';
import { DAY_MINUTES, addDays, dayString, minuteOfDay, segmentsByDay, snap, startOfDay, toStamp, type Stamp } from '../../schedule/time';
import { Popover } from '../Popover/Popover';

/** Props owned by ScheduleTimeGrid itself — everything else falls through to the wrapper. */
type ScheduleTimeGridOwnProps = {
  /** The first day shown, as `YYYY-MM-DD`. */
  from: string;
  /** How many days the grid shows from `from`, one column each: 1 for a day, 7 for a week. */
  days?: number;
  /** The events, resolved against their calendars (`resolveEvents` from `rift-ds/schedule`). */
  events: ResolvedEvent[];
  /**
   * Now, as `YYYY-MM-DDTHH:mm`, which marks today and draws the now line.
   * Unset, the device's clock, read in the browser only: a server render
   * draws neither, and the browser adds them.
   */
  now?: string;
  /** The minutes a drag, a press or a key snaps an event to. */
  step?: number;
  /** How long an event a plain press on empty time makes, in minutes. */
  defaultMinutes?: number;
  /** The hour the grid opens at, with half an hour showing above it so the hour's label reads whole. */
  scrollToHour?: number;
  /**
   * Draws the hours. Set `false` for a schedule of whole days (deadlines,
   * deliveries): the days take the grid's height and their events stack in
   * them, a title over two lines and its description under it where there is
   * room. A timed event then leads with its time and moves by whole days, and
   * drawing on empty time is off.
   */
  hours?: boolean;
  /** Fills the height its container gives it; otherwise the grid is as tall as the smaller of `48rem` and most of the screen. */
  fit?: boolean;
  /** The event whose details are open, by id, for a host that owns it. Pair it with `onOpenEventIdChange`. */
  openEventId?: string | null;
  /** The event open first, when the grid owns which one is open. */
  defaultOpenEventId?: string | null;
  /** Called with an event's id when the reader opens it, and null when it closes. */
  onOpenEventIdChange?: (id: string | null) => void;
  /**
   * Draws an open event's details in a Popover beside it. Left out, no
   * popover opens: the host shows the open event where it likes (a sheet on
   * a phone, a side panel) from `onOpenEventIdChange`.
   */
  renderEventPanel?: (event: ResolvedEvent) => React.ReactNode;
  /**
   * Called with an event's new start and end (stamps) when the reader drags
   * it, drags an edge, or moves it with Alt and an arrow; `becomes` is set
   * when it was dropped across the all-day lane's edge.
   */
  onEventChange?: (id: string, start: Stamp, end: Stamp, becomes?: ScheduleEventKind) => void;
  /** Called with a new event's start and end when the reader draws it on empty time, or presses there when `onEmptyPress` is unset. */
  onEventCreate?: (start: Stamp, end: Stamp) => void;
  /** Takes a plain press on empty time instead of `onEventCreate` (a drag still creates): the slot it would make, and where the pointer went down, for a quick-create panel. */
  onEmptyPress?: (start: Stamp, end: Stamp, x: number, y: number) => void;
  /** Called with an event's id when the reader presses Delete or Backspace on it. */
  onEventDelete?: (id: string) => void;
  /** Makes each day's heading a button, called with the day (`YYYY-MM-DD`): a week opens that day. */
  onDayPress?: (day: string) => void;
  /** An event being created (a quick-create draft): drawn dashed, and no key or drag moves it. */
  draftEventId?: string;
  /** Shows the schedule without letting it change: no drags, keys or creating. Opening an event still works. */
  readOnly?: boolean;
  /** Drops the frame (border, fill, radius), for a surface that already draws one. */
  bare?: boolean;
  /**
   * The BCP 47 locale the grid writes its dates and times in, such as
   * `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`.
   */
  locale?: string;
  /** A short name for the time zone the hours are in ("ET"), over the hour gutter. */
  zoneLabel?: string;
  /** What an event with no title shows. */
  untitledLabel?: string;
  /** The word added to a tentative event's accessible name. */
  tentativeLabel?: string;
  /** Additional CSS classes */
  className?: string;
};

export interface ScheduleTimeGridProps
  extends ScheduleTimeGridOwnProps,
    Omit<React.ComponentPropsWithRef<'div'>, keyof ScheduleTimeGridOwnProps> {}

/** A point on the grid: the day column under it, the minute of that day, and whether it is over the all-day lane. */
type GridPoint = { day: number; minute: number; allday: boolean };

/** How long a bar dropped on the hours becomes: an hour, as a desk calendar makes it. */
const FROM_ALLDAY_MINUTES = 60;

/** A column's offset from its container's inline start, as a fraction, to match `inset-inline-start` in either reading direction. */
function inlineFraction(col: HTMLElement, container: HTMLElement): number {
  const offset = isRtl(container) ? container.offsetWidth - col.offsetLeft - col.offsetWidth : col.offsetLeft;
  return offset / container.offsetWidth;
}

/**
 * The hours of a day, a few days or a week (a desk calendar's day and week
 * views): a header of days, an all-day lane of bars, and a scrolling body
 * of hour columns. Timed events are split at midnight and each day's pieces
 * laid out by `layoutLanes`, so overlapping events sit side by side;
 * today's column carries the now line.
 *
 * Pressing an event opens it. Dragging moves it in time and across days,
 * snapped to `step`; its top and bottom edges change its start and end; a
 * bar drags by whole days; a timed event dropped on the all-day lane
 * becomes all-day, and a bar dropped on the hours an hour long. Drawing on
 * empty time creates an event. On a focused event Alt+Up and Alt+Down move
 * it a step (a day, for a bar), Alt+Shift+Up and Alt+Shift+Down change its
 * end, Alt+Left and Alt+Right move it a day in the reading direction, and
 * Delete removes it. A drag draws through the DOM and the host hears it
 * once, on release; Escape cancels it.
 */
export function ScheduleTimeGrid({
  from,
  days: dayCount = 7,
  events,
  now: nowProp,
  step = 15,
  defaultMinutes = 30,
  scrollToHour = 8,
  hours = true,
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
  zoneLabel = '',
  untitledLabel = '(No title)',
  tentativeLabel = 'tentative',
  className = '',
  style,
  ref,
  ...rest
}: ScheduleTimeGridProps) {
  const locale = useLocale(localeProp);
  const format = useMemo(() => scheduleFormat(locale), [locale]);
  const now = useScheduleNow(nowProp, 'minute');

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
  const bodyRef = useRef<HTMLDivElement>(null);
  const columnsRef = useRef<HTMLDivElement>(null);
  const alldayRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const ghostTextRef = useRef<HTMLSpanElement>(null);
  const alldayGhostRef = useRef<HTMLDivElement>(null);
  const hoverRef = useRef<HTMLDivElement>(null);
  const hoverTextRef = useRef<HTMLSpanElement>(null);
  // An event a key moved remounts in its new place, and focus follows it there.
  const refocus = useRef<string | null>(null);
  useEffect(() => {
    const id = refocus.current;
    if (!id) return;
    refocus.current = null;
    rootRef.current?.querySelector<HTMLElement>(`[data-event-id="${CSS.escape(id)}"]`)?.focus();
  });

  const days = useMemo(() => Array.from({ length: Math.max(1, dayCount) }, (_, i) => addDays(from, i)), [from, dayCount]);
  const dayStamps = useMemo(() => days.map((d) => toStamp(d) ?? 0), [days]);
  const first = dayStamps[0];
  const lastEnd = dayStamps[dayStamps.length - 1] + DAY_MINUTES;

  /* ------------------------------------------------------------ layout */

  const { timed, allDay, allDayLanes } = useMemo(() => {
    const inView = events.filter((r) => r.end > first && r.start < lastEnd);
    const timedPieces = days.map((day) => {
      const pieces = inView.filter((r) => !r.spansDays).flatMap((r) => segmentsByDay(r, [day]).map((seg) => ({ ...seg, id: r.event.id, r })));
      const { placements } = layoutLanes(pieces);
      return pieces.map((p) => ({ ...p, place: placements.get(p.id) ?? { lane: 0, lanes: 1, span: 1 } }));
    });
    // All-day bars, laid out on day indices so a lane is a row of the lane.
    const bars = inView
      .filter((r) => r.spansDays || !hours)
      .map((r) => ({
        id: r.event.id,
        r,
        start: Math.max(0, Math.floor((r.start - first) / DAY_MINUTES)),
        end: Math.min(days.length, Math.ceil((r.end - first) / DAY_MINUTES)),
      }));
    const { placements, maxLanes } = layoutLanes(bars);
    return {
      timed: timedPieces,
      allDay: bars.map((b) => ({ ...b, lane: placements.get(b.id)?.lane ?? 0 })),
      allDayLanes: maxLanes,
    };
  }, [events, days, first, lastEnd, hours]);

  /* ----------------------------------------------- scroll to the morning */

  useLayoutEffect(() => {
    const body = bodyRef.current;
    const columns = columnsRef.current;
    if (!body || !columns) return;
    // Half an hour early: the hour's label sits centred on its line, so
    // landing on the line itself would cut the label under the header.
    const hour = columns.offsetHeight / 24;
    body.scrollTop = Math.max(0, hour * scrollToHour - hour / 2);
    // Only on mount: stepping between weeks keeps the reader's scroll.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ----------------------------------------------------- scroll to today */

  // Without the hours a narrow grid scrolls sideways: it starts on today, where today is in it.
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (hours || !root || root.scrollWidth <= root.clientWidth) return;
    const head = root.querySelector<HTMLElement>('[aria-current="date"]');
    const box = root.getBoundingClientRect();
    const day = head?.getBoundingClientRect();
    if (day) root.scrollLeft += isRtl(root) ? day.right - box.right : day.left - box.left;
    else root.scrollLeft = 0;
  }, [hours, from, dayCount]);

  /* ---------------------------------------------------- pointer → time */

  /** The day index and the minute of that day under a viewport point, unsnapped and clamped. */
  const pointAt = useCallback((x: number, y: number): GridPoint => {
    const cols = columnsRef.current?.querySelectorAll<HTMLElement>('[data-day-index]');
    // Without the hours there is only the lane, whose drags go by distance.
    if (!cols?.length) return { day: 0, minute: 0, allday: true };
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
    const lane = alldayRef.current?.parentElement?.getBoundingClientRect();
    return { day, minute: Math.max(0, Math.min(DAY_MINUTES, minute)), allday: lane ? y < lane.bottom : false };
  }, []);

  /** Draws the ghost over a day's column for an interval, cut to that day. */
  const drawGhost = useCallback(
    (dayIndex: number, start: Stamp, end: Stamp, text: string) => {
      const ghost = ghostRef.current;
      const columns = columnsRef.current;
      const col = columns?.querySelector<HTMLElement>(`[data-day-index="${dayIndex}"]`);
      if (!ghost || !columns || !col) return;
      const dayStart = dayStamps[dayIndex];
      const top = Math.max(0, start - dayStart);
      const bottom = Math.min(DAY_MINUTES, end - dayStart);
      ghost.style.setProperty('--ds-schedule-time-grid-x', `${inlineFraction(col, columns) * 100}%`);
      ghost.style.setProperty('--ds-schedule-time-grid-w', `${(col.offsetWidth / columns.offsetWidth) * 100}%`);
      ghost.style.insetBlockStart = `${(top / DAY_MINUTES) * 100}%`;
      ghost.style.blockSize = `${(Math.max(bottom - top, 0) / DAY_MINUTES) * 100}%`;
      ghost.hidden = false;
      if (ghostTextRef.current) ghostTextRef.current.textContent = text;
    },
    [dayStamps],
  );

  /* ------------------------------------------------------------- drags */

  const perDay = () => (alldayRef.current?.getBoundingClientRect().width ?? 1) / days.length;

  const drag = useScheduleDrag<GridPoint>({
    rootRef,
    locate: pointAt,
    resolve: (press, at, delta) => {
      // Across the lane's edge: a timed event over the all-day lane becomes that day; a bar over the hours, an hour there.
      if (press.kind === 'move' && press.tag !== 'allday' && at.allday) {
        const start = dayStamps[at.day];
        return { start, end: start + DAY_MINUTES, lane: at.day, becomes: 'allday' };
      }
      if (press.tag === 'allday' && !at.allday) {
        const start = dayStamps[at.day] + Math.min(DAY_MINUTES - FROM_ALLDAY_MINUTES, snap(at.minute, step, 'floor'));
        return { start, end: start + FROM_ALLDAY_MINUTES, lane: at.day, becomes: 'timed' };
      }
      if (press.tag === 'allday') {
        const sign = isRtl(alldayRef.current) ? -1 : 1;
        const shift = Math.round((delta.x * sign) / perDay());
        return { start: press.start + shift * DAY_MINUTES, end: press.end + shift * DAY_MINUTES, lane: 0 };
      }
      const pointer = dayStamps[at.day] + snap(at.minute, step);
      let start = press.start;
      let end = press.end;
      if (press.kind === 'move') {
        const moved = (at.day - press.origin.day) * DAY_MINUTES + snap(at.minute - press.origin.minute, step);
        start += moved;
        end += moved;
      } else if (press.kind === 'start') {
        start = Math.min(pointer, press.end - step);
      } else if (press.kind === 'end') {
        end = Math.max(pointer, press.start + step);
      } else {
        // Create: from the press to the pointer, either way, on the pressed day.
        const pressed = dayStamps[press.origin.day] + snap(press.origin.minute, step, 'floor');
        const here = dayStamps[press.origin.day] + snap(at.minute, step);
        start = Math.min(pressed, here);
        end = Math.max(pressed + step, here);
      }
      const lane = Math.max(0, Math.min(days.length - 1, Math.floor((start - first) / DAY_MINUTES)));
      return { start, end, lane };
    },
    preview: (press, result, delta) => {
      const laneGhost = alldayGhostRef.current;
      if (laneGhost) laneGhost.hidden = result.becomes !== 'allday';
      if (result.becomes === 'allday') {
        if (ghostRef.current) ghostRef.current.hidden = true;
        if (laneGhost) laneGhost.style.gridColumn = String(result.lane + 1);
        return;
      }
      if (result.becomes === 'timed') {
        if (press.source) press.source.style.translate = '';
        drawGhost(result.lane, result.start, result.end, format.range(result.start, result.end));
        return;
      }
      if (press.tag === 'allday') {
        if (ghostRef.current) ghostRef.current.hidden = true;
        if (press.source) press.source.style.translate = `${Math.round(delta.x / perDay()) * perDay()}px 0`;
        return;
      }
      drawGhost(result.lane, result.start, result.end, format.range(result.start, result.end));
    },
    clear: (press) => {
      if (ghostRef.current) ghostRef.current.hidden = true;
      if (alldayGhostRef.current) alldayGhostRef.current.hidden = true;
      if (press.source) press.source.style.translate = '';
    },
    // Scrolls the hours only while the pointer is below the all-day lane, so resting on the lane never runs the day up.
    autoScroll: (x, y) => {
      const lane = alldayRef.current?.parentElement?.getBoundingClientRect();
      return Boolean(lane && bodyRef.current && y > lane.bottom && edgeScroll(bodyRef.current, x, y, 'y'));
    },
    onCommit: (press, result) => {
      if (press.kind === 'create') onEventCreate?.(result.start, result.end);
      else if (press.id && (result.becomes || result.start !== press.start || result.end !== press.end)) {
        onEventChange?.(press.id, result.start, result.end, result.becomes);
      }
    },
    onPress: (press, x, y) => {
      // A plain press on empty time makes an event of the default length (or is the host's, with onEmptyPress).
      if (press.kind !== 'create') return;
      const start = dayStamps[press.origin.day] + snap(press.origin.minute, step, 'floor');
      if (onEmptyPress) onEmptyPress(start, start + defaultMinutes, x, y);
      else onEventCreate?.(start, start + defaultMinutes);
    },
  });

  const moves = !readOnly && onEventChange !== undefined;
  const creates = hours && !readOnly && (onEventCreate !== undefined || onEmptyPress !== undefined);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (readOnly || event.button !== 0 || drag.isActive()) return;
    const target = event.target as HTMLElement;
    // A panel an event opens renders inside its slot: a press there is the panel's, never a drag.
    if (target.closest('[data-no-drag], [role="dialog"]')) return;
    const grip = target.closest<HTMLElement>('[data-grip]');
    // A grip sits beside its event's button in the slot, not inside it.
    const item = grip
      ? (grip.closest<HTMLElement>('[data-drag-root]')?.querySelector<HTMLElement>('[data-event-id]') ?? null)
      : target.closest<HTMLElement>('[data-event-id]');
    const column = target.closest<HTMLElement>('[data-day-index]');
    if (hoverRef.current) hoverRef.current.hidden = true;

    if (item) {
      const id = item.dataset.eventId ?? '';
      const r = events.find((e) => e.event.id === id);
      if (!r || id === draftEventId || r.event.locked || !moves) return;
      const allday = Boolean(item.dataset.allday);
      drag.begin(event, {
        kind: allday ? 'move' : grip ? (grip.dataset.grip as 'start' | 'end') : 'move',
        id,
        start: r.start,
        end: r.end,
        origin: allday ? { day: 0, minute: 0, allday: true } : pointAt(event.clientX, event.clientY),
        source: item.closest<HTMLElement>('[data-drag-root]') ?? item,
        tag: allday ? 'allday' : undefined,
      });
    } else if (column && creates) {
      drag.begin(event, { kind: 'create', id: null, start: 0, end: 0, origin: pointAt(event.clientX, event.clientY), source: null });
      // Keys (Escape) reach the grid while a new event is drawn, and the press selects no text.
      bodyRef.current?.focus({ preventScroll: true });
      event.preventDefault();
    }
  };

  /** The slot marker: where a press on empty time would start, written straight to the DOM. */
  const showHover = (event: React.PointerEvent<HTMLDivElement>) => {
    const hover = hoverRef.current;
    const columns = columnsRef.current;
    if (!hover || !columns) return;
    const target = event.target as HTMLElement;
    const column = target.closest<HTMLElement>('[data-day-index]');
    if (!creates || event.pointerType !== 'mouse' || !column || target.closest('[data-event-id]')) {
      hover.hidden = true;
      return;
    }
    const at = pointAt(event.clientX, event.clientY);
    const minute = Math.min(DAY_MINUTES - step, snap(at.minute, step, 'floor'));
    hover.style.setProperty('--ds-schedule-time-grid-x', `${inlineFraction(column, columns) * 100}%`);
    hover.style.setProperty('--ds-schedule-time-grid-w', `${(column.offsetWidth / columns.offsetWidth) * 100}%`);
    hover.style.insetBlockStart = `${(minute / DAY_MINUTES) * 100}%`;
    hover.style.blockSize = `${(Math.max(step, 30) / DAY_MINUTES) * 100}%`;
    if (hoverTextRef.current) hoverTextRef.current.textContent = format.time(dayStamps[at.day] + minute);
    hover.hidden = false;
  };

  /* ------------------------------------------------------- keys on events */

  const onEventKeyDown = (r: ResolvedEvent) => (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (readOnly || r.event.locked || r.event.id === draftEventId) return;
    const key = logicalArrowKey(event.key, event.currentTarget);
    if ((key === 'Delete' || key === 'Backspace') && onEventDelete) {
      event.preventDefault();
      onEventDelete(r.event.id);
      return;
    }
    if (!event.altKey || !onEventChange) return;
    let start = r.start;
    let end = r.end;
    const wholeDays = r.spansDays || !hours;
    const unit = wholeDays ? DAY_MINUTES : step;
    if (key === 'ArrowUp' || key === 'ArrowDown') {
      const sign = key === 'ArrowUp' ? -1 : 1;
      if (event.shiftKey && !wholeDays) end = Math.max(start + step, end + sign * step);
      else {
        start += sign * unit;
        end += sign * unit;
      }
    } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const sign = key === 'ArrowRight' ? 1 : -1;
      start += sign * DAY_MINUTES;
      end += sign * DAY_MINUTES;
    } else return;
    event.preventDefault();
    refocus.current = r.event.id;
    onEventChange(r.event.id, start, end);
  };

  const keys = readOnly
    ? undefined
    : [
        onEventChange && 'Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight Alt+Shift+ArrowUp Alt+Shift+ArrowDown',
        onEventDelete && 'Delete',
      ]
        .filter(Boolean)
        .join(' ') || undefined;

  /* ------------------------------------------------------------- render */

  const todayIndex = now === null ? -1 : days.indexOf(dayString(now));

  const eventButton = (r: ResolvedEvent, content: React.ReactNode, kind: 'event' | 'bar') => {
    const id = r.event.id;
    const isOpen = openId === id;
    const popover = isOpen && renderEventPanel !== undefined;
    const title = r.event.title || untitledLabel;
    const button = (
      <button
        type="button"
        className={[
          `ds-schedule-time-grid__${kind}`,
          r.event.tentative ? 'ds-schedule-time-grid__event--tentative' : '',
          id === draftEventId ? 'ds-schedule-time-grid__event--draft' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        data-event-id={id}
        data-allday={kind === 'bar' || undefined}
        aria-expanded={renderEventPanel ? undefined : isOpen}
        aria-label={`${title}, ${
          r.spansDays ? format.span(startOfDay(r.start), r.end) : `${format.dayFull(r.start)}, ${format.range(r.start, r.end)}`
        }${r.event.tentative ? `, ${tentativeLabel}` : ''}`}
        data-locked={r.event.locked || undefined}
        aria-keyshortcuts={id === draftEventId || r.event.locked ? undefined : keys}
        onKeyDown={onEventKeyDown(r)}
        onClick={
          renderEventPanel
            ? undefined
            : () => {
                // The click a drag's release sends is the drag's, not a request to open.
                if (drag.consumeClick()) return;
                setOpen(isOpen ? null : id);
              }
        }
      >
        {content}
      </button>
    );
    if (!renderEventPanel) return button;
    return (
      <Popover
        open={popover}
        onOpenChange={(next) => {
          if (next && drag.consumeClick()) return;
          setOpen(next ? id : isOpen ? null : openId);
        }}
        position="end"
        className="ds-schedule-time-grid__popover"
        aria-label={title}
        content={popover ? renderEventPanel(r) : null}
      >
        {button}
      </Popover>
    );
  };

  const classes = [
    'ds-schedule-time-grid',
    hours ? '' : 'ds-schedule-time-grid--days',
    bare ? 'ds-schedule-time-grid--bare' : '',
    fit ? 'ds-schedule-time-grid--fit' : '',
    readOnly ? 'ds-schedule-time-grid--read-only' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      aria-label={days.length === 1 ? format.dayFull(first) : format.span(first, lastEnd)}
      {...rest}
      ref={setRef}
      role="group"
      className={classes}
      style={{ ...style, ['--ds-schedule-time-grid-days' as string]: days.length }}
      data-creates={creates || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={(event) => {
        if (!drag.onPointerMove(event)) showHover(event);
      }}
      onPointerUp={drag.onPointerUp}
      onPointerCancel={drag.onPointerCancel}
      onContextMenuCapture={drag.onContextMenuCapture}
      onPointerLeave={() => {
        if (!drag.isActive() && hoverRef.current) hoverRef.current.hidden = true;
      }}
      onKeyDown={drag.onKeyDown}
    >
      {/* Day headers */}
      <div className="ds-schedule-time-grid__head">
        {hours && (
          <span className="ds-schedule-time-grid__zone" aria-hidden="true">
            {zoneLabel}
          </span>
        )}
        {dayStamps.map((stamp, i) => {
          const inner = (
            <>
              <span className="ds-schedule-time-grid__weekday">{format.weekdayShort(stamp)}</span>
              <span className="ds-schedule-time-grid__weekday-narrow" aria-hidden="true">
                {format.weekdayNarrow(stamp)}
              </span>
              <span className="ds-schedule-time-grid__day-number">{format.dayNumber(stamp)}</span>
            </>
          );
          return onDayPress ? (
            <button
              key={stamp}
              type="button"
              className="ds-schedule-time-grid__day-head"
              aria-current={i === todayIndex ? 'date' : undefined}
              aria-label={format.dayFull(stamp)}
              onClick={() => onDayPress(days[i])}
            >
              {inner}
            </button>
          ) : (
            <div key={stamp} className="ds-schedule-time-grid__day-head" aria-current={i === todayIndex ? 'date' : undefined}>
              {inner}
            </div>
          );
        })}
      </div>

      {/* All-day lane */}
      <div className="ds-schedule-time-grid__allday-row">
        {hours && <span className="ds-schedule-time-grid__gutter-label" aria-hidden="true" />}
        <div ref={alldayRef} className="ds-schedule-time-grid__allday" style={{ ['--ds-schedule-time-grid-lanes' as string]: Math.max(1, allDayLanes) }}>
          {!hours && days.map((day, i) => <span key={day} className="ds-schedule-time-grid__day-column" style={{ gridColumn: i + 1 }} aria-hidden="true" />)}
          {allDay.map((b) => (
            <div
              key={b.id}
              data-drag-root=""
              data-schedule-color={b.r.color}
              className="ds-schedule-time-grid__allday-slot"
              style={{ gridColumn: `${b.start + 1} / ${b.end + 1}`, gridRow: b.lane + 1 }}
            >
              {eventButton(
                b.r,
                <span className="ds-schedule-time-grid__bar-content">
                  <span className="ds-schedule-time-grid__title">
                    {b.r.start < first && <span aria-hidden="true">‹ </span>}
                    {!b.r.spansDays && `${format.time(b.r.start)} `}
                    {b.r.event.title || untitledLabel}
                  </span>
                  {!hours && b.r.event.description && <span className="ds-schedule-time-grid__note">{b.r.event.description}</span>}
                </span>,
                'bar',
              )}
            </div>
          ))}
          <div ref={alldayGhostRef} className="ds-schedule-time-grid__allday-ghost" hidden aria-hidden="true" />
        </div>
      </div>

      {/* Hours */}
      {hours && <div ref={bodyRef} className="ds-schedule-time-grid__body" tabIndex={-1}>
        <div className="ds-schedule-time-grid__gutter" aria-hidden="true">
          {Array.from({ length: 23 }, (_, h) => (
            <span key={h} className="ds-schedule-time-grid__hour" style={{ insetBlockStart: `${((h + 1) / 24) * 100}%` }}>
              {format.hour(first + (h + 1) * 60)}
            </span>
          ))}
        </div>
        <div ref={columnsRef} className="ds-schedule-time-grid__columns">
          {days.map((day, i) => (
            <div key={day} className="ds-schedule-time-grid__column" data-day-index={i} data-today={i === todayIndex || undefined}>
              <div className="ds-schedule-time-grid__events">
                {timed[i].map((seg) => {
                  const { place, r } = seg;
                  const length = seg.end - seg.start;
                  const draft = r.event.id === draftEventId;
                  return (
                    <div
                      key={`${seg.id}-${day}`}
                      data-drag-root=""
                      data-schedule-color={r.color}
                      className="ds-schedule-time-grid__slot"
                      style={{
                        insetBlockStart: `${(minuteOfDay(seg.start) / DAY_MINUTES) * 100}%`,
                        blockSize: `${(length / DAY_MINUTES) * 100}%`,
                        insetInlineStart: `${(place.lane / place.lanes) * 100}%`,
                        inlineSize: `${(place.span / place.lanes) * 100}%`,
                      }}
                    >
                      {eventButton(
                        r,
                        <span className="ds-schedule-time-grid__content">
                          <span className="ds-schedule-time-grid__title">{r.event.title || untitledLabel}</span>
                          <span className="ds-schedule-time-grid__time">
                            {length <= 30 ? format.time(seg.start) : format.range(r.start, r.end)}
                          </span>
                        </span>,
                        'event',
                      )}
                      {moves && !r.event.locked && !draft && !seg.continuesBefore && (
                        <span className="ds-schedule-time-grid__grip ds-schedule-time-grid__grip--start" data-grip="start" aria-hidden="true" />
                      )}
                      {moves && !r.event.locked && !draft && !seg.continuesAfter && (
                        <span className="ds-schedule-time-grid__grip ds-schedule-time-grid__grip--end" data-grip="end" aria-hidden="true" />
                      )}
                    </div>
                  );
                })}
              </div>
              {i === todayIndex && now !== null && (
                <span className="ds-schedule-time-grid__now" style={{ insetBlockStart: `${(minuteOfDay(now) / DAY_MINUTES) * 100}%` }} aria-hidden="true" />
              )}
            </div>
          ))}
          <div ref={hoverRef} className="ds-schedule-time-grid__hover" hidden aria-hidden="true">
            <span ref={hoverTextRef} />
          </div>
          <div ref={ghostRef} className="ds-schedule-time-grid__ghost" hidden aria-hidden="true">
            <span ref={ghostTextRef} />
          </div>
        </div>
      </div>}
    </div>
  );
}
