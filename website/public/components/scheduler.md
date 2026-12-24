# Scheduler

A calendar, composed: the schedule toolbar over a day, week, month, year, agenda or people view, with event panels, creating, a legend and a read-only mode.

Generated from the rift-ds registry and prop JSDoc, version 1.62.1. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: data-display
- Import: `import { Scheduler } from 'rift-ds';`
- Deep import: `import { Scheduler } from 'rift-ds/components/Scheduler/Scheduler';`
- Rendering: client component (declares 'use client')
- Size: 45.9 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/scheduler
- Schema: https://rift-ds.com/schema/components/scheduler.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Schedule time grid](https://rift-ds.com/components/schedule-time-grid.md) instead when only the grid is needed, under a toolbar and panels the host lays out itself.
- Use [Schedule month](https://rift-ds.com/components/schedule-month.md) instead when only the month is needed, with its drags, under a toolbar the host lays out itself.
- Use [Schedule agenda](https://rift-ds.com/components/schedule-agenda.md) instead when only a list of the days ahead and their events is needed, with no grid.

## Scheduler props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| events | `ScheduleEvent[]` | yes |  | Every event, on any calendar; the hidden calendars' events are left out of every view. |
| calendars | `ScheduleCalendar[]` | yes |  | The calendars the events sit on, which give them their colour and the legend its entries. |
| people | `SchedulePerson[]` | no | `[]` | The people the timeline's rows show and the event panel's guests are named from. |
| viewerId | `string` | no |  | The person reading: the event panel asks for their reply, and a new event lands on their calendar. |
| views | `SchedulerView[]` | no | `['day', '3day', 'week', 'month', 'year', 'agenda']` | The views the picker offers, in its order. One view hides the picker. Defaults to every view but `timeline`. |
| view | `SchedulerView` | no | `the uncontrolled view` | The view in force (controlled). |
| defaultView | `SchedulerView` | no | `` `week` when offered, else the first of `views` `` | The view first in force when uncontrolled. |
| onViewChange | `((view: SchedulerView) => void)` | no |  | Called with the view the reader picks, or the day view a pressed day opens. |
| date | `string` | no |  | The day in view, as `YYYY-MM-DD` (controlled): the first day of the grid and agenda, a day of the week, month or year shown. |
| defaultDate | `string` | no |  | The day first in view when uncontrolled. Defaults to today. |
| onDateChange | `((date: string) => void)` | no |  | Called with the day in view after Today, previous, next or a pressed day moves it. |
| hiddenCalendarIds | `string[]` | no |  | The ids of the calendars whose events are hidden (controlled). |
| defaultHiddenCalendarIds | `string[]` | no | `[]` | The calendars first hidden when uncontrolled. |
| onHiddenCalendarIdsChange | `((ids: string[]) => void)` | no |  | Called with the hidden calendars after a legend entry is switched. |
| legend | `boolean` | no | `false` | Shows a row of the calendars under the toolbar, each a chip that shows and hides its events. A host with its own list of calendars (a sidebar) leaves this off and passes `hiddenCalendarIds`. |
| openEventId | `string \| null` | no |  | The open event's id (controlled). |
| defaultOpenEventId | `string \| null` | no | `null` | The event first open when uncontrolled. |
| onOpenEventIdChange | `((id: string \| null) => void)` | no |  | Called with an event's id when its panel opens, and null when it closes. |
| renderEventPanel | `((event: ResolvedEvent) => ReactNode)` | no |  | Draws an open event's panel in place of the Scheduler's own (ScheduleEventPanel, and ScheduleEventForm for Edit and a new event). |
| now | `string` | no |  | Now, as `YYYY-MM-DDTHH:mm`. Defaults to the device's clock; pin it for a demo or a test. |
| readOnly | `boolean` | no | `false` | Nothing can be changed: no drags, no Create and no actions in the panel. Events still open to be read. |
| onEventChange | `((id: string, start: number, end: number, becomes?: ScheduleEventKind) => void)` | no |  | Called when an event is dragged or keyed to a new time. `becomes` says when it moved into or out of the all-day lane. |
| onEventCreate | `((fields: ScheduleEventFields) => void)` | no |  | Called with a new event's fields on Save. Left out, nothing can be created. |
| onEventUpdate | `((id: string, changes: Partial<ScheduleEvent>) => void)` | no |  | Called with the changes to an event: the panel's Edit form on Save, or its Colour menu. Left out, the panel has neither. |
| onEventDelete | `((id: string) => void)` | no |  | Called by the panel's Delete and an event's Delete key. Left out, events cannot be deleted. |
| onEventDuplicate | `((id: string) => void)` | no |  | Called by the panel's Duplicate. Left out, the panel has no Duplicate. |
| onEventRespond | `((id: string, response: ScheduleResponse) => void)` | no |  | Called with the viewer's reply to an event they are a guest of. |
| onEventReassign | `((id: string, start: number, end: number, personId: string) => void)` | no |  | Called when the timeline hands an event to another person's row. |
| defaultCalendarId | `string` | no |  | The calendar a new event starts on. Defaults to the viewer's own calendar, then the first one shown. |
| weekStartsOn | `Weekday` | no | `` the first day of the week in `locale` `` | The weekday a week starts on, 0 (Sunday) to 6. |
| agendaDays | `number` | no | `28` | How many days the agenda lists, and steps by. Defaults to 28 (four weeks; the agenda on its own lists 14). |
| locale | `string` | no |  | BCP 47 locale for every date and time. Defaults to the nearest LocaleProvider, then `en-US`. |
| fit | `boolean` | no | `false` | Fills its container's height, the views scrolling inside it, for an app screen's main area. |
| bare | `boolean` | no | `false` | Drops the views' own border and fill, for a host that supplies the surface. |
| size | `"default" \| "compact"` | no | `undefined` | The toolbar's control height, at every fold. Unset, the controls are compact on the full row and default-height once the bar folds to icons; a host with a density of its own (an app's density setting) passes it, and the bar holds it at every width. |
| toolbarActions | `ReactNode` | no |  | Other controls at the toolbar's end, before Create. |
| sidebarOpen | `boolean` | no |  | Whether the host's sidebar is showing. With `onSidebarOpenChange`, the toolbar draws its toggle. |
| onSidebarOpenChange | `((open: boolean) => void)` | no |  | Called when the reader shows or hides the host's sidebar. |
| sidebarLabel | `string` | no | `'Calendars'` | The sidebar toggle's name and tooltip. |
| titleAs | `"h1" \| "h2" \| "h3"` | no | `'h2'` | The heading level of the toolbar's title. |
| viewNameLabel | `((view: SchedulerView) => string)` | no | `(view) => VIEW_LABEL[view]` | A view's name in the picker. |
| viewKeysLabel | `string` | no | `'Change the view'` | What the keys that switch the view are called in a shortcut list. |
| shortcutGroup | `string` | no | `'Calendar'` | The group the Scheduler's keys are listed under in a shortcut list. |
| toolbarProps | `Partial<Omit<ScheduleToolbarProps, "ref" \| "title" \| "view" \| "actions" \| "size" \| "primaryAction" \| "defaultView" \| "onViewChange" \| "previousLabel" \| "nextLabel" \| ... 11 more ... \| "onFoldChange">>` | no |  | Passed to the toolbar: its picker's and menu's names, a press on the title. |
| eventPanelProps | `Partial<Omit<ScheduleEventPanelProps, "ref" \| "locale" \| "onClose" \| "calendars" \| "event" \| "people" \| "viewerId" \| "onEdit" \| "onDuplicate" \| "onColorChange" \| "onDelete" \| "onRespond">>` | no |  | Passed to every event panel: its labels, for another language. |
| eventFormProps | `Partial<Omit<ScheduleEventFormProps, "ref" \| "defaultValue" \| "onCancel" \| "locale" \| "calendars" \| "onSave" \| "quick">>` | no |  | Passed to the Edit and Create forms: their labels and step. |
| timeGridProps | `Partial<Omit<ScheduleTimeGridProps, SchedulerViewOwned>>` | no |  | Passed to the day, three-day and week views: their step, opening hour, zone and labels. |
| monthProps | `Partial<Omit<ScheduleMonthProps, "weekStartsOn" \| "month" \| SchedulerViewOwned>>` | no |  | Passed to the month view: its lanes and labels. |
| agendaProps | `Partial<Omit<ScheduleAgendaProps, "weekStartsOn" \| "onEmptyTodayPress" \| SchedulerViewOwned>>` | no |  | Passed to the agenda: its labels. |
| timelineProps | `Partial<Omit<ScheduleTimelineProps, "calendars" \| "people" \| "onEventReassign" \| "onFreePress" \| SchedulerViewOwned>>` | no |  | Passed to the people timeline: its zoom, step, opening hour and labels. |
| yearProps | `Partial<Omit<ScheduleYearProps, "ref" \| "value" \| "locale" \| "bare" \| "weekStartsOn" \| "onDateSelect" \| "today" \| "onMonthPress" \| "isDateMarked" \| "year">>` | no |  | Passed to the year view: its marked-day label. |
| stepLabel | `((direction: 1 \| -1, view: SchedulerView) => string)` | no | `` (direction, view) => `${direction < 0 ? 'Previous' : 'Next'} ${UNIT_LABEL[view]}` `` | The previous and next buttons' names, from the direction and the view. |
| createLabel | `string` | no | `'Create'` | The Create button's text. |
| todayLabel | `string` | no | `'Today'` | The Today button's text. |
| legendLabel | `string` | no | `'Show calendars'` | The legend's accessible name. |
| className | `string` | no | `''` | Additional CSS class names. |

## Keyboard

With focus inside it, T goes to today, J or N and K or P step forward and back, C creates an event, and D, X, W, M, Y and A switch views; each view’s own event keys apply. The component's own stories test these keys.

## Types

### DayString

A wall-clock day, `YYYY-MM-DD`.

```ts
type DayString = string;
```

### Interval

A stretch of time, end exclusive.

```ts
interface Interval {
  start: Stamp;
  end: Stamp;
}
```

### ResolvedEvent

An event with its interval worked out once, the shape every layout reads.

```ts
interface ResolvedEvent extends Interval {
  event: ScheduleEvent;
  color: ScheduleColor;
  /** Runs over a whole day or more: drawn in the all-day lane, not on the hour grid. */
  spansDays: boolean;
}
```

### ScheduleAgendaProps

The props of ScheduleAgenda: `get_component("ScheduleAgenda")`.

### ScheduleCalendar

A calendar an event belongs to: a person's own, a team's, a holiday list.

```ts
interface ScheduleCalendar {
  id: string;
  label: string;
  color: ScheduleColor;
  /** Whose calendar it is, when it is one person's. */
  ownerId?: string;
}
```

### ScheduleColor

```ts
type ScheduleColor = (typeof SCHEDULE_COLORS)[number];
```

### ScheduleEvent

One event. Times are wall-clock strings; `allDay` events give days only.

```ts
interface ScheduleEvent {
  id: string;
  title: string;
  /** `YYYY-MM-DDTHH:mm`, or `YYYY-MM-DD` for an all-day event. */
  start: StampString | DayString;
  /** End, exclusive: `YYYY-MM-DDTHH:mm`, or for an all-day event the last day, inclusive. */
  end: StampString | DayString;
  allDay?: boolean;
  calendarId: string;
  /** Overrides the calendar's colour for this one event. */
  color?: ScheduleColor;
  location?: string;
  description?: string;
  guests?: ScheduleGuest[];
  /** Shown as tentative: a dashed edge, like GanttChart's projected bars. */
  tentative?: boolean;
  /** Fixed where it is: no drag or key moves, stretches or deletes it, in any view. It still opens. */
  locked?: boolean;
}
```

### ScheduleEventFields

What an event form edits: the event less its id and colour. Times are the
stored wall-clock strings, an all-day event's `end` its last day. Guests
ride along unedited, so a form opened on a booked slot keeps who it was for.

```ts
type ScheduleEventFields = Pick<
  ScheduleEvent,
  "title" | "start" | "end" | "allDay" | "calendarId" | "location" | "description" | "guests"
>;
```

### ScheduleEventFormProps

The props of ScheduleEventForm: `get_component("ScheduleEventForm")`.

### ScheduleEventKind

What an event is in a time grid: in the all-day lane, or at a time of day. A drag across the lane's edge turns one into the other.

```ts
type ScheduleEventKind = "allday" | "timed";
```

### ScheduleEventPanelProps

The props of ScheduleEventPanel: `get_component("ScheduleEventPanel")`.

### ScheduleGuest

```ts
interface ScheduleGuest {
  personId: string;
  response: ScheduleResponse;
  /** The person who sent the invitation. */
  organizer?: boolean;
}
```

### ScheduleMonthProps

The props of ScheduleMonth: `get_component("ScheduleMonth")`.

### SchedulePerson

Someone who can be scheduled: a row in the people timeline, a guest on an event.

```ts
interface SchedulePerson {
  id: string;
  name: string;
  /** A portrait from the sample set, or nothing for initials. */
  avatar?: string;
  /** A short role line ("Design lead"). */
  role?: string;
  /** The team heading the person sits under in the people timeline. */
  team?: string;
  /** Working hours as `HH:mm` on the wall clock; outside them the timeline shades the row. */
  workingHours?: { start: string; end: string };
  /** The weekdays they work, 0 (Sunday) to 6. Monday to Friday when not set; the other days are shaded whole. */
  workingDays?: number[];
}
```

### SchedulerAgendaProps

The ScheduleAgenda options a Scheduler passes through untouched (`agendaProps`).

```ts
type SchedulerAgendaProps = Partial<Omit<ScheduleAgendaProps, SchedulerViewOwned | 'weekStartsOn' | 'onEmptyTodayPress'>>;
```

### ScheduleResponse

A guest's answer to an invitation.

```ts
type ScheduleResponse = "yes" | "no" | "maybe" | "awaiting";
```

### SchedulerEventFormProps

The ScheduleEventForm options a Scheduler passes through untouched (`eventFormProps`): its labels and step, not the fields or Save.

```ts
type SchedulerEventFormProps = Partial<
  Omit<ScheduleEventFormProps, 'defaultValue' | 'calendars' | 'onSave' | 'onCancel' | 'quick' | 'locale' | 'ref'>
>;
```

### SchedulerEventPanelProps

The ScheduleEventPanel options a Scheduler passes through untouched (`eventPanelProps`): its labels, not the event or its actions.

```ts
type SchedulerEventPanelProps = Partial<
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
```

### SchedulerMonthProps

The ScheduleMonth options a Scheduler passes through untouched (`monthProps`).

```ts
type SchedulerMonthProps = Partial<Omit<ScheduleMonthProps, SchedulerViewOwned | 'month' | 'weekStartsOn'>>;
```

### SchedulerTimeGridProps

The ScheduleTimeGrid options a Scheduler passes through untouched (`timeGridProps`): its step, opening hour, zone and labels.

```ts
type SchedulerTimeGridProps = Partial<Omit<ScheduleTimeGridProps, SchedulerViewOwned>>;
```

### SchedulerTimelineProps

The ScheduleTimeline options a Scheduler passes through untouched (`timelineProps`).

```ts
type SchedulerTimelineProps = Partial<
  Omit<ScheduleTimelineProps, SchedulerViewOwned | 'people' | 'calendars' | 'onEventReassign' | 'onFreePress'>
>;
```

### SchedulerToolbarProps

The ScheduleToolbar options a Scheduler passes through untouched (`toolbarProps`): its labels and title press, not what the Scheduler drives.

```ts
type SchedulerToolbarProps = Partial<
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
```

### SchedulerView

A layout the Scheduler can show: the time grid at one, three or seven days, the month, the year, the agenda, or the people timeline.

```ts
type SchedulerView = 'day' | '3day' | 'week' | 'month' | 'year' | 'agenda' | 'timeline';
```

### SchedulerViewOwned

The props of a view the Scheduler wires itself: its range, its events, the open event, the draft and every change.

```ts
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
```

### SchedulerYearProps

The ScheduleYear options a Scheduler passes through untouched (`yearProps`).

```ts
type SchedulerYearProps = Partial<
  Omit<
    ScheduleYearProps,
    'year' | 'value' | 'today' | 'locale' | 'weekStartsOn' | 'bare' | 'isDateMarked' | 'onDateSelect' | 'onMonthPress' | 'ref'
  >
>;
```

### ScheduleTimeGridProps

The props of ScheduleTimeGrid: `get_component("ScheduleTimeGrid")`.

### ScheduleTimelineProps

The props of ScheduleTimeline: `get_component("ScheduleTimeline")`.

### ScheduleToolbarProps

The props of ScheduleToolbar: `get_component("ScheduleToolbar")`.

### ScheduleYearProps

The props of ScheduleYear: `get_component("ScheduleYear")`.

### Stamp

Minutes since 1970-01-01T00:00 on the wall clock.

```ts
type Stamp = number;
```

### StampString

A wall-clock moment, `YYYY-MM-DDTHH:mm`.

```ts
type StampString = string;
```

### Weekday

A day of the week as `Date.getDay()` numbers it: 0 is Sunday, 6 is Saturday.

```ts
type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
```

Types from other packages: `Omit` (typescript), `Partial` (typescript), `Pick` (typescript), `ReactNode` (react).
