'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Chip } from '../Chip/Chip';
import { ScheduleAgenda, type ScheduleAgendaProps } from '../ScheduleAgenda/ScheduleAgenda';
import { ScheduleEventForm, type ScheduleEventFormProps } from '../ScheduleEventForm/ScheduleEventForm';
import { ScheduleEventPanel, type ScheduleEventPanelProps } from '../ScheduleEventPanel/ScheduleEventPanel';
import { ScheduleMonth, type ScheduleMonthProps } from '../ScheduleMonth/ScheduleMonth';
import { ScheduleTimeGrid, type ScheduleTimeGridProps } from '../ScheduleTimeGrid/ScheduleTimeGrid';
import { ScheduleTimeline, type ScheduleTimelineProps } from '../ScheduleTimeline/ScheduleTimeline';
import { ScheduleToolbar, type ScheduleToolbarFold, type ScheduleToolbarProps } from '../ScheduleToolbar/ScheduleToolbar';
import { ScheduleYear, type ScheduleYearProps } from '../ScheduleYear/ScheduleYear';
import { useLocale } from '../../behaviors/LocaleProvider';
import { weekStartOf, type Weekday } from '../../behaviors/locale';
import { useScheduleNow } from '../../behaviors/useScheduleNow';
import { useShortcut } from '../../behaviors/shortcuts';
import { scheduleFormat } from '../../schedule/format';
import {
  busyDays,
  eventFields,
  resolveEvents,
  type ResolvedEvent,
  type ScheduleCalendar,
  type ScheduleEvent,
  type ScheduleEventFields,
  type ScheduleEventKind,
  type SchedulePerson,
  type ScheduleResponse,
} from '../../schedule/model';
import {
  DAY_MINUTES,
  addDays,
  addMonths,
  dayString,
  daysFrom,
  formatStamp,
  monthStart,
  snap,
  toStamp,
  weekStart,
  type Stamp,
} from '../../schedule/time';
import '../../behaviors/schedule-accent.css';
import './Scheduler.css';

/** A layout the Scheduler can show: the time grid at one, three or seven days, the month, the year, the agenda, or the people timeline. */
export type SchedulerView = 'day' | '3day' | 'week' | 'month' | 'year' | 'agenda' | 'timeline';

const ALL_VIEWS: SchedulerView[] = ['day', '3day', 'week', 'month', 'year', 'agenda'];
const GRID_DAYS: Partial<Record<SchedulerView, number>> = { day: 1, '3day': 3, week: 7 };
/** The keys that switch to each view while focus is in the Scheduler. */
const VIEW_KEYS: Partial<Record<SchedulerView, string>> = { day: 'd', '3day': 'x', week: 'w', month: 'm', year: 'y', agenda: 'a' };
const VIEW_LABEL: Record<SchedulerView, string> = {
  day: 'Day',
  '3day': '3 days',
  week: 'Week',
  month: 'Month',
  year: 'Year',
  agenda: 'Schedule',
  timeline: 'People',
};
const UNIT_LABEL: Record<SchedulerView, string> = {
  day: 'day',
  '3day': '3 days',
  week: 'week',
  month: 'month',
  year: 'year',
  agenda: 'period',
  timeline: 'week',
};

/** The props of a view the Scheduler wires itself: its range, its events, the open event, the draft and every change. */
type SchedulerViewOwned =
  | 'from'
  | 'days'
  | 'events'
  | 'now'
  | 'locale'
  | 'bare'
  | 'fit'
  | 'readOnly'
  | 'openEventId'
  | 'defaultOpenEventId'
  | 'onOpenEventIdChange'
  | 'renderEventPanel'
  | 'draftEventId'
  | 'onEventChange'
  | 'onEventCreate'
  | 'onEmptyPress'
  | 'onEventDelete'
  | 'onDayPress'
  | 'ref';

/** The ScheduleToolbar options a Scheduler passes through untouched (`toolbarProps`): its labels and title press, not what the Scheduler drives. */
export type SchedulerToolbarProps = Partial<
  Omit<
    ScheduleToolbarProps,
    | 'title'
    | 'titleAs'
    | 'onToday'
    | 'onStep'
    | 'todayLabel'
    | 'previousLabel'
    | 'nextLabel'
    | 'views'
    | 'view'
    | 'defaultView'
    | 'onViewChange'
    | 'primaryAction'
    | 'actions'
    | 'sidebarOpen'
    | 'onSidebarOpenChange'
    | 'sidebarLabel'
    | 'shortcutScope'
    | 'shortcutGroup'
    | 'size'
    | 'fold'
    | 'onFoldChange'
    | 'ref'
  >
>;
/** The ScheduleEventPanel options a Scheduler passes through untouched (`eventPanelProps`): its labels, not the event or its actions. */
export type SchedulerEventPanelProps = Partial<
  Omit<
    ScheduleEventPanelProps,
    | 'event'
    | 'people'
    | 'calendars'
    | 'viewerId'
    | 'locale'
    | 'onEdit'
    | 'onDuplicate'
    | 'onColorChange'
    | 'onDelete'
    | 'onClose'
    | 'onRespond'
    | 'ref'
  >
>;
/** The ScheduleEventForm options a Scheduler passes through untouched (`eventFormProps`): its labels and step, not the fields or Save. */
export type SchedulerEventFormProps = Partial<
  Omit<ScheduleEventFormProps, 'defaultValue' | 'calendars' | 'onSave' | 'onCancel' | 'quick' | 'locale' | 'ref'>
>;
/** The ScheduleTimeGrid options a Scheduler passes through untouched (`timeGridProps`): its step, opening hour, zone and labels. */
export type SchedulerTimeGridProps = Partial<Omit<ScheduleTimeGridProps, SchedulerViewOwned>>;
/** The ScheduleMonth options a Scheduler passes through untouched (`monthProps`). */
export type SchedulerMonthProps = Partial<Omit<ScheduleMonthProps, SchedulerViewOwned | 'month' | 'weekStartsOn'>>;
/** The ScheduleAgenda options a Scheduler passes through untouched (`agendaProps`). */
export type SchedulerAgendaProps = Partial<Omit<ScheduleAgendaProps, SchedulerViewOwned | 'weekStartsOn' | 'onEmptyTodayPress'>>;
/** The ScheduleTimeline options a Scheduler passes through untouched (`timelineProps`). */
export type SchedulerTimelineProps = Partial<
  Omit<ScheduleTimelineProps, SchedulerViewOwned | 'people' | 'calendars' | 'onEventReassign' | 'onFreePress'>
>;
/** The ScheduleYear options a Scheduler passes through untouched (`yearProps`). */
export type SchedulerYearProps = Partial<
  Omit<
    ScheduleYearProps,
    'year' | 'value' | 'today' | 'locale' | 'weekStartsOn' | 'bare' | 'isDateMarked' | 'onDateSelect' | 'onMonthPress' | 'ref'
  >
>;

/** The id the Scheduler gives an event being drawn, before it is saved. */
const DRAFT_ID = 'ds-scheduler-draft';

interface Draft {
  fields: ScheduleEventFields;
  /** Opens on every field rather than the quick form (Create and a booked free time ask for it). */
  expanded?: boolean;
}

type SchedulerOwnProps = {
  /** Every event, on any calendar; the hidden calendars' events are left out of every view. */
  events: ScheduleEvent[];
  /** The calendars the events sit on, which give them their colour and the legend its entries. */
  calendars: ScheduleCalendar[];
  /** The people the timeline's rows show and the event panel's guests are named from. */
  people?: SchedulePerson[];
  /** The person reading: the event panel asks for their reply, and a new event lands on their calendar. */
  viewerId?: string;
  /** The views the picker offers, in its order. One view hides the picker. Defaults to every view but `timeline`. */
  views?: SchedulerView[];
  /**
   * The view in force (controlled).
   * @default the uncontrolled view
   */
  view?: SchedulerView;
  /**
   * The view first in force when uncontrolled.
   * @default `week` when offered, else the first of `views`
   */
  defaultView?: SchedulerView;
  /** Called with the view the reader picks, or the day view a pressed day opens. */
  onViewChange?: (view: SchedulerView) => void;
  /** The day in view, as `YYYY-MM-DD` (controlled): the first day of the grid and agenda, a day of the week, month or year shown. */
  date?: string;
  /** The day first in view when uncontrolled. Defaults to today. */
  defaultDate?: string;
  /** Called with the day in view after Today, previous, next or a pressed day moves it. */
  onDateChange?: (date: string) => void;
  /** The ids of the calendars whose events are hidden (controlled). */
  hiddenCalendarIds?: string[];
  /** The calendars first hidden when uncontrolled. */
  defaultHiddenCalendarIds?: string[];
  /** Called with the hidden calendars after a legend entry is switched. */
  onHiddenCalendarIdsChange?: (ids: string[]) => void;
  /** Shows a row of the calendars under the toolbar, each a chip that shows and hides its events. A host with its own list of calendars (a sidebar) leaves this off and passes `hiddenCalendarIds`. */
  legend?: boolean;
  /** The open event's id (controlled). */
  openEventId?: string | null;
  /** The event first open when uncontrolled. */
  defaultOpenEventId?: string | null;
  /** Called with an event's id when its panel opens, and null when it closes. */
  onOpenEventIdChange?: (id: string | null) => void;
  /** Draws an open event's panel in place of the Scheduler's own (ScheduleEventPanel, and ScheduleEventForm for Edit and a new event). */
  renderEventPanel?: (event: ResolvedEvent) => React.ReactNode;
  /** Now, as `YYYY-MM-DDTHH:mm`. Defaults to the device's clock; pin it for a demo or a test. */
  now?: string;
  /** Nothing can be changed: no drags, no Create and no actions in the panel. Events still open to be read. */
  readOnly?: boolean;
  /** Called when an event is dragged or keyed to a new time. `becomes` says when it moved into or out of the all-day lane. */
  onEventChange?: (id: string, start: Stamp, end: Stamp, becomes?: ScheduleEventKind) => void;
  /** Called with a new event's fields on Save. Left out, nothing can be created. */
  onEventCreate?: (fields: ScheduleEventFields) => void;
  /** Called with the changes to an event: the panel's Edit form on Save, or its Colour menu. Left out, the panel has neither. */
  onEventUpdate?: (id: string, changes: Partial<ScheduleEvent>) => void;
  /** Called by the panel's Delete and an event's Delete key. Left out, events cannot be deleted. */
  onEventDelete?: (id: string) => void;
  /** Called by the panel's Duplicate. Left out, the panel has no Duplicate. */
  onEventDuplicate?: (id: string) => void;
  /** Called with the viewer's reply to an event they are a guest of. */
  onEventRespond?: (id: string, response: ScheduleResponse) => void;
  /** Called when the timeline hands an event to another person's row. */
  onEventReassign?: (id: string, start: Stamp, end: Stamp, personId: string) => void;
  /** The calendar a new event starts on. Defaults to the viewer's own calendar, then the first one shown. */
  defaultCalendarId?: string;
  /**
   * The weekday a week starts on, 0 (Sunday) to 6.
   * @default the first day of the week in `locale`
   */
  weekStartsOn?: Weekday;
  /** How many days the agenda lists, and steps by. Defaults to 28 (four weeks; the agenda on its own lists 14). */
  agendaDays?: number;
  /** BCP 47 locale for every date and time. Defaults to the nearest LocaleProvider, then `en-US`. */
  locale?: string;
  /** Fills its container's height, the views scrolling inside it, for an app screen's main area. */
  fit?: boolean;
  /** Drops the views' own border and fill, for a host that supplies the surface. */
  bare?: boolean;
  /**
   * The toolbar's control height, at every fold. Unset, the controls are compact on the full row and default-height once the bar folds to icons; a host with a density of its own (an app's density setting) passes it, and the bar holds it at every width.
   * @default undefined
   */
  size?: 'default' | 'compact';
  /** Other controls at the toolbar's end, before Create. */
  toolbarActions?: React.ReactNode;
  /** Whether the host's sidebar is showing. With `onSidebarOpenChange`, the toolbar draws its toggle. */
  sidebarOpen?: boolean;
  /** Called when the reader shows or hides the host's sidebar. */
  onSidebarOpenChange?: (open: boolean) => void;
  /** The sidebar toggle's name and tooltip. */
  sidebarLabel?: string;
  /**
   * The heading level of the toolbar's title.
   * @default 'h2'
   */
  titleAs?: 'h1' | 'h2' | 'h3';
  /** A view's name in the picker. */
  viewNameLabel?: (view: SchedulerView) => string;
  /** What the keys that switch the view are called in a shortcut list. */
  viewKeysLabel?: string;
  /** The group the Scheduler's keys are listed under in a shortcut list. */
  shortcutGroup?: string;
  /** Passed to the toolbar: its picker's and menu's names, a press on the title. */
  toolbarProps?: SchedulerToolbarProps;
  /** Passed to every event panel: its labels, for another language. */
  eventPanelProps?: SchedulerEventPanelProps;
  /** Passed to the Edit and Create forms: their labels and step. */
  eventFormProps?: SchedulerEventFormProps;
  /** Passed to the day, three-day and week views: their step, opening hour, zone and labels. */
  timeGridProps?: SchedulerTimeGridProps;
  /** Passed to the month view: its lanes and labels. */
  monthProps?: SchedulerMonthProps;
  /** Passed to the agenda: its labels. */
  agendaProps?: SchedulerAgendaProps;
  /** Passed to the people timeline: its zoom, step, opening hour and labels. */
  timelineProps?: SchedulerTimelineProps;
  /** Passed to the year view: its marked-day label. */
  yearProps?: SchedulerYearProps;
  /** The previous and next buttons' names, from the direction and the view. */
  stepLabel?: (direction: -1 | 1, view: SchedulerView) => string;
  /** The Create button's text. */
  createLabel?: string;
  /** The Today button's text. */
  todayLabel?: string;
  /** The legend's accessible name. */
  legendLabel?: string;
  /** Additional CSS class names. */
  className?: string;
};

export interface SchedulerProps
  extends SchedulerOwnProps,
    Omit<React.ComponentPropsWithRef<'section'>, keyof SchedulerOwnProps> {}

/**
 * A calendar, composed: ScheduleToolbar over one of the schedule views, the
 * events' panels and forms, and an optional legend of calendars. It owns the
 * day in view, the view, the open event and the draft a drag or Create
 * makes; the host owns the events and hears every change through a
 * callback. Each part is also a component of its own, for a host that lays
 * them out differently.
 */
export function Scheduler({
  events: eventList,
  calendars,
  people = [],
  viewerId,
  views = ALL_VIEWS,
  view: viewProp,
  defaultView,
  onViewChange,
  date: dateProp,
  defaultDate,
  onDateChange,
  hiddenCalendarIds: hiddenProp,
  defaultHiddenCalendarIds = [],
  onHiddenCalendarIdsChange,
  legend = false,
  openEventId: openProp,
  defaultOpenEventId = null,
  onOpenEventIdChange,
  renderEventPanel,
  now: nowProp,
  readOnly = false,
  onEventChange,
  onEventCreate,
  onEventUpdate,
  onEventDelete,
  onEventDuplicate,
  onEventRespond,
  onEventReassign,
  defaultCalendarId,
  weekStartsOn,
  agendaDays = 28,
  locale: localeProp,
  fit = false,
  bare = false,
  size,
  toolbarActions,
  sidebarOpen,
  onSidebarOpenChange,
  sidebarLabel = 'Calendars',
  titleAs = 'h2',
  viewNameLabel = (view) => VIEW_LABEL[view],
  viewKeysLabel = 'Change the view',
  shortcutGroup = 'Calendar',
  toolbarProps,
  eventPanelProps,
  eventFormProps,
  timeGridProps,
  monthProps,
  agendaProps,
  timelineProps,
  yearProps,
  stepLabel = (direction, view) => `${direction < 0 ? 'Previous' : 'Next'} ${UNIT_LABEL[view]}`,
  createLabel = 'Create',
  todayLabel = 'Today',
  legendLabel = 'Show calendars',
  className = '',
  ref,
  ...rest
}: SchedulerProps) {
  const locale = useLocale(localeProp);
  const format = useMemo(() => scheduleFormat(locale), [locale]);
  const weekFirst = weekStartsOn ?? weekStartOf(locale);
  const rootRef = useRef<HTMLElement | null>(null);
  const setRef = (node: HTMLElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };

  const nowStamp = useScheduleNow(nowProp, 'minute');
  const today = nowStamp === null ? null : dayString(nowStamp);

  const [viewState, setViewState] = useState<SchedulerView>(
    defaultView ?? (views.includes('week') ? 'week' : views[0]),
  );
  const view = viewProp ?? viewState;
  const pickView = (next: SchedulerView) => {
    if (!views.includes(next)) return;
    if (viewProp === undefined) setViewState(next);
    onViewChange?.(next);
  };

  const [dateState, setDateState] = useState<string | null>(defaultDate ?? null);
  // Before the clock is read (a server render), a Scheduler with no date shows its toolbar and an empty body.
  const anchor = dateProp ?? dateState ?? today;
  const go = (day: string) => {
    if (dateProp === undefined) setDateState(day);
    onDateChange?.(day);
  };

  const [hiddenState, setHiddenState] = useState<string[]>(defaultHiddenCalendarIds);
  const hidden = hiddenProp ?? hiddenState;
  const toggleCalendar = (id: string) => {
    const next = hidden.includes(id) ? hidden.filter((h) => h !== id) : [...hidden, id];
    if (hiddenProp === undefined) setHiddenState(next);
    onHiddenCalendarIdsChange?.(next);
  };

  const [openState, setOpenState] = useState<string | null>(defaultOpenEventId);
  const openId = openProp !== undefined ? openProp : openState;
  const [draft, setDraft] = useState<Draft | null>(null);
  // The event whose panel shows its Edit form rather than its details.
  const [editId, setEditId] = useState<string | null>(null);
  const setOpen = (id: string | null) => {
    // Closing the draft's panel any way but Save throws the draft away.
    if (id !== DRAFT_ID) setDraft(null);
    setEditId(null);
    if (openProp === undefined) setOpenState(id);
    if (id !== DRAFT_ID) onOpenEventIdChange?.(id);
  };

  const [fold, setFold] = useState<ScheduleToolbarFold>('full');

  const resolved = useMemo(() => resolveEvents(eventList, calendars), [eventList, calendars]);
  const visible = useMemo(() => {
    const off = new Set(hidden);
    return resolved.filter((r) => !off.has(r.event.calendarId));
  }, [resolved, hidden]);
  const busy = useMemo(() => busyDays(visible), [visible]);
  const shownCalendars = calendars.filter((c) => !hidden.includes(c.id));

  // The draft joins the list while its panel is open, so the view draws it like any event.
  const events = useMemo<ResolvedEvent[]>(() => {
    if (!draft) return visible;
    const [r] = resolveEvents([{ id: DRAFT_ID, ...draft.fields, title: draft.fields.title }], calendars);
    return r ? [...visible, r] : visible;
  }, [visible, draft, calendars]);

  const canCreate = !readOnly && onEventCreate !== undefined;
  const ownCalendar = (personId: string | undefined) =>
    personId === undefined ? undefined : calendars.find((c) => c.ownerId === personId && !hidden.includes(c.id));
  const newCalendarId = defaultCalendarId ?? ownCalendar(viewerId)?.id ?? shownCalendars[0]?.id ?? calendars[0]?.id ?? '';

  const startDraft = (start: Stamp, end: Stamp, options: { allDay?: boolean; expanded?: boolean; calendarId?: string; guests?: string[] } = {}) => {
    const allDay = Boolean(options.allDay);
    setDraft({
      expanded: options.expanded,
      fields: {
        title: '',
        calendarId: options.calendarId ?? newCalendarId,
        allDay: allDay || undefined,
        start: allDay ? dayString(start) : formatStamp(start),
        end: allDay ? dayString(end - DAY_MINUTES) : formatStamp(end),
        guests: options.guests?.map((personId) => ({ personId, response: 'awaiting' as const, organizer: personId === viewerId || undefined })),
      },
    });
    setEditId(null);
    if (openProp === undefined) setOpenState(DRAFT_ID);
  };

  const gridDays = GRID_DAYS[view];
  const days = useMemo(() => {
    if (!anchor) return [];
    if (view === 'timeline') return daysFrom(weekStart(anchor, weekFirst), 7);
    const first = view === 'week' ? weekStart(anchor, weekFirst) : anchor;
    return daysFrom(first, gridDays ?? 1);
  }, [anchor, view, gridDays, weekFirst]);

  // The days in view: where Create lands.
  const range = useMemo(() => {
    if (!anchor) return null;
    if (gridDays !== undefined || view === 'timeline') return { from: days[0], to: days[days.length - 1] };
    if (view === 'month') return { from: monthStart(anchor), to: addDays(addMonths(monthStart(anchor), 1), -1) };
    if (view === 'agenda') return { from: anchor, to: addDays(anchor, agendaDays - 1) };
    return null;
  }, [anchor, gridDays, view, days, agendaDays]);

  const at = anchor ? toStamp(anchor) : null;
  const first = days.length ? toStamp(days[0]) : null;
  const title =
    at === null
      ? ''
      : view === 'month'
        ? format.month(at)
        : view === 'year'
          ? format.year(at)
          : view === 'agenda'
            ? format.span(at, at + agendaDays * DAY_MINUTES)
            : format.span(first ?? at, (first ?? at) + days.length * DAY_MINUTES);

  const step = (sign: -1 | 1) => {
    if (!anchor) return;
    go(
      view === 'month'
        ? addMonths(anchor, sign)
        : view === 'year'
          ? addMonths(anchor, sign * 12)
          : addDays(anchor, sign * (view === 'agenda' ? agendaDays : view === 'timeline' ? 7 : gridDays!)),
    );
  };

  /** Where a new event starts on a day: the next half hour today, else 9 AM. */
  const startOn = (day: string) =>
    day === today && nowStamp !== null ? snap(nowStamp, 30, 'ceil') : toStamp(day)! + 9 * 60;

  /** Create: an hour on today if it is in view, else on the first day in view. */
  const create = () => {
    if (!canCreate || !anchor) return;
    const day = range && today && today >= range.from && today <= range.to ? today : (range?.from ?? anchor);
    if (view === 'year' && views.includes('day')) {
      pickView('day');
      go(day);
    }
    const start = startOn(day);
    startDraft(start, start + 60, { expanded: true });
  };

  /* Where a pressed day, and a month's "+N more", opens: the day itself, or the agenda from that day on for a host that offers no day view. */
  const dayView = views.includes('day') ? 'day' : views.includes('agenda') ? 'agenda' : null;
  const openDay = (day: string) => {
    go(day);
    if (dayView) pickView(dayView);
  };

  useShortcut('c', create, { scope: rootRef, enabled: canCreate, description: createLabel, group: shortcutGroup });
  const viewKeys = views.flatMap((v) => (VIEW_KEYS[v] ? [VIEW_KEYS[v]!] : []));
  useShortcut(
    viewKeys,
    (event) => {
      const next = views.find((v) => VIEW_KEYS[v] === event.key.toLowerCase());
      if (next) pickView(next);
    },
    { scope: rootRef, enabled: views.length > 1 && viewKeys.length > 0, description: viewKeysLabel, group: shortcutGroup },
  );

  const renderPanel = (r: ResolvedEvent) => {
    if (r.event.id === DRAFT_ID && draft) {
      return (
        <ScheduleEventForm
          {...eventFormProps}
          key={draft.expanded ? 'full' : 'quick'}
          defaultValue={draft.fields}
          calendars={calendars}
          locale={locale}
          quick={!draft.expanded}
          onCancel={() => setOpen(null)}
          onSave={(fields) => {
            setOpen(null);
            onEventCreate?.(fields);
          }}
        />
      );
    }
    if (renderEventPanel) return renderEventPanel(r);
    const id = r.event.id;
    if (editId === id && onEventUpdate) {
      return (
        <ScheduleEventForm
          {...eventFormProps}
          defaultValue={eventFields(r)}
          calendars={calendars}
          locale={locale}
          onCancel={() => setEditId(null)}
          onSave={(fields) => {
            setEditId(null);
            onEventUpdate(id, fields);
          }}
        />
      );
    }
    const can = !readOnly;
    /* A locked event is read and answered, and never changed. */
    const changes = can && !r.event.locked;
    return (
      <ScheduleEventPanel
        {...eventPanelProps}
        event={r}
        people={people}
        calendars={calendars}
        viewerId={viewerId}
        locale={locale}
        onClose={() => setOpen(null)}
        onEdit={changes && onEventUpdate ? () => setEditId(id) : undefined}
        onDuplicate={can && onEventDuplicate ? () => onEventDuplicate(id) : undefined}
        onColorChange={changes && onEventUpdate ? (color) => onEventUpdate(id, { color }) : undefined}
        onDelete={
          changes && onEventDelete
            ? () => {
                setOpen(null);
                onEventDelete(id);
              }
            : undefined
        }
        onRespond={can && onEventRespond ? (response) => onEventRespond(id, response) : undefined}
      />
    );
  };

  const shared = {
    events,
    now: nowProp,
    locale,
    bare,
    readOnly,
    openEventId: openId,
    onOpenEventIdChange: setOpen,
    renderEventPanel: renderPanel,
    draftEventId: draft ? DRAFT_ID : undefined,
    onEventDelete: readOnly ? undefined : onEventDelete,
  };
  // The agenda draws no draft (a new event opens in the grid views), so it
  // takes the rest, and draftEventId never reaches its DOM root.
  const { draftEventId: _draftEventId, ...agendaShared } = shared;
  const onEmptyTodayPress = canCreate
    ? (day: string) => {
        const start = startOn(day);
        startDraft(start, start + 60, { expanded: true });
      }
    : undefined;

  const bar = fold === 'folded';
  const classes = ['ds-scheduler', fit && 'ds-scheduler--fit', className].filter(Boolean).join(' ');

  return (
    <section {...rest} ref={setRef} className={classes}>
      <ScheduleToolbar
        {...toolbarProps}
        title={title}
        titleAs={titleAs}
        onToday={() => today && go(today)}
        onStep={step}
        todayLabel={todayLabel}
        previousLabel={stepLabel(-1, view)}
        nextLabel={stepLabel(1, view)}
        views={views.length > 1 ? views.map((v) => ({ value: v, label: viewNameLabel(v) })) : undefined}
        view={view}
        onViewChange={(v) => pickView(v as SchedulerView)}
        primaryAction={canCreate ? { label: createLabel, onSelect: create } : undefined}
        actions={toolbarActions}
        sidebarOpen={sidebarOpen}
        onSidebarOpenChange={onSidebarOpenChange}
        sidebarLabel={sidebarLabel}
        shortcutScope={rootRef}
        shortcutGroup={shortcutGroup}
        size={size ?? (bar ? 'default' : 'compact')}
        onFoldChange={setFold}
      />

      {legend && calendars.length > 0 && (
        <div className="ds-scheduler__legend" role="group" aria-label={legendLabel}>
          {calendars.map((c) => (
            <Chip
              key={c.id}
              size="compact"
              data-schedule-color={c.color}
              icon={<span className="ds-scheduler__dot" aria-hidden="true" />}
              label={c.label}
              selected={!hidden.includes(c.id)}
              onClick={() => toggleCalendar(c.id)}
            />
          ))}
        </div>
      )}

      {anchor && (
        <div className="ds-scheduler__view">
          {gridDays !== undefined && (
            <ScheduleTimeGrid
              {...timeGridProps}
              {...shared}
              aria-label={title}
              from={days[0]}
              days={days.length}
              fit={fit}
              onEventChange={readOnly ? undefined : onEventChange}
              onEventCreate={canCreate ? (start, end) => startDraft(start, end) : undefined}
              onDayPress={views.includes('day') && view !== 'day' ? openDay : undefined}
            />
          )}
          {view === 'month' && (
            <ScheduleMonth
              {...monthProps}
              {...shared}
              aria-label={title}
              month={anchor}
              weekStartsOn={weekFirst}
              fit={fit}
              onEventChange={readOnly ? undefined : (id, start, end) => onEventChange?.(id, start, end)}
              onEventCreate={canCreate ? (start, end) => startDraft(start, end, { allDay: true }) : undefined}
              onDayPress={dayView ? openDay : undefined}
            />
          )}
          {view === 'agenda' && (
            <ScheduleAgenda
              {...agendaProps}
              {...agendaShared}
              aria-label={title}
              from={anchor}
              days={agendaDays}
              weekStartsOn={weekFirst}
              onEventChange={readOnly ? undefined : (id, start, end) => onEventChange?.(id, start, end)}
              onDayPress={views.includes('day') ? openDay : undefined}
              onEmptyTodayPress={onEmptyTodayPress}
            />
          )}
          {view === 'year' && (
            <ScheduleYear
              {...yearProps}
              aria-label={title}
              year={Number(anchor.slice(0, 4))}
              value={anchor}
              today={today ?? undefined}
              locale={locale}
              weekStartsOn={weekFirst}
              bare={bare}
              isDateMarked={(day) => busy.has(day)}
              onDateSelect={openDay}
              onMonthPress={
                views.includes('month')
                  ? (month) => {
                      go(month);
                      pickView('month');
                    }
                  : undefined
              }
            />
          )}
          {view === 'timeline' && (
            <ScheduleTimeline
              {...timelineProps}
              {...shared}
              people={people}
              calendars={calendars}
              from={days[0]}
              days={days.length}
              fit={fit}
              onEventChange={readOnly ? undefined : (id, start, end) => onEventChange?.(id, start, end)}
              onEventReassign={readOnly ? undefined : onEventReassign}
              onEventCreate={
                canCreate ? (start, end, personId) => startDraft(start, end, { calendarId: ownCalendar(personId)?.id }) : undefined
              }
              onFreePress={
                canCreate
                  ? (start, end, personIds) => startDraft(start, end, { expanded: true, guests: personIds })
                  : undefined
              }
            />
          )}
        </div>
      )}
    </section>
  );
}
