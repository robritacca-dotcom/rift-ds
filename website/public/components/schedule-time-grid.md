# Schedule time grid

The hours of a day or a week: events side by side where they overlap, an all-day lane, a now line, and drags that move, resize and create.

Generated from the rift-ds registry and prop JSDoc, version 1.62.1. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: data-display
- Import: `import { ScheduleTimeGrid } from 'rift-ds';`
- Deep import: `import { ScheduleTimeGrid } from 'rift-ds/components/ScheduleTimeGrid/ScheduleTimeGrid';`
- Rendering: client component (declares 'use client')
- Size: 10.1 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/schedule-time-grid
- Schema: https://rift-ds.com/schema/components/schedule-time-grid.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Scheduler](https://rift-ds.com/components/scheduler.md) instead when the toolbar, several views and the event panels should come composed.
- Use [Schedule month](https://rift-ds.com/components/schedule-month.md) instead when the reader needs a whole month at once rather than the hours of a few days.
- Use [Schedule timeline](https://rift-ds.com/components/schedule-timeline.md) instead when the rows are people and time runs across, to find when they are all free.

## ScheduleTimeGrid props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| from | `string` | yes |  | The first day shown, as `YYYY-MM-DD`. |
| days | `number` | no | `7` | How many days the grid shows from `from`, one column each: 1 for a day, 7 for a week. |
| events | `ResolvedEvent[]` | yes |  | The events, resolved against their calendars (`resolveEvents` from `rift-ds/schedule`). |
| now | `string` | no |  | Now, as `YYYY-MM-DDTHH:mm`, which marks today and draws the now line. Unset, the device's clock, read in the browser only: a server render draws neither, and the browser adds them. |
| step | `number` | no | `15` | The minutes a drag, a press or a key snaps an event to. |
| defaultMinutes | `number` | no | `30` | How long an event a plain press on empty time makes, in minutes. |
| scrollToHour | `number` | no | `8` | The hour the grid opens at, with half an hour showing above it so the hour's label reads whole. |
| hours | `boolean` | no | `true` | Draws the hours. Set `false` for a schedule of whole days (deadlines, deliveries): the days take the grid's height and their events stack in them, a title over two lines and its description under it where there is room. A timed event then leads with its time and moves by whole days, and drawing on empty time is off. |
| fit | `boolean` | no | `false` | Fills the height its container gives it; otherwise the grid is as tall as the smaller of `48rem` and most of the screen. |
| openEventId | `string \| null` | no |  | The event whose details are open, by id, for a host that owns it. Pair it with `onOpenEventIdChange`. |
| defaultOpenEventId | `string \| null` | no | `null` | The event open first, when the grid owns which one is open. |
| onOpenEventIdChange | `((id: string \| null) => void)` | no |  | Called with an event's id when the reader opens it, and null when it closes. |
| renderEventPanel | `((event: ResolvedEvent) => ReactNode)` | no |  | Draws an open event's details in a Popover beside it. Left out, no popover opens: the host shows the open event where it likes (a sheet on a phone, a side panel) from `onOpenEventIdChange`. |
| onEventChange | `((id: string, start: number, end: number, becomes?: ScheduleEventKind) => void)` | no |  | Called with an event's new start and end (stamps) when the reader drags it, drags an edge, or moves it with Alt and an arrow; `becomes` is set when it was dropped across the all-day lane's edge. |
| onEventCreate | `((start: number, end: number) => void)` | no |  | Called with a new event's start and end when the reader draws it on empty time, or presses there when `onEmptyPress` is unset. |
| onEmptyPress | `((start: number, end: number, x: number, y: number) => void)` | no |  | Takes a plain press on empty time instead of `onEventCreate` (a drag still creates): the slot it would make, and where the pointer went down, for a quick-create panel. |
| onEventDelete | `((id: string) => void)` | no |  | Called with an event's id when the reader presses Delete or Backspace on it. |
| onDayPress | `((day: string) => void)` | no |  | Makes each day's heading a button, called with the day (`YYYY-MM-DD`): a week opens that day. |
| draftEventId | `string` | no |  | An event being created (a quick-create draft): drawn dashed, and no key or drag moves it. |
| readOnly | `boolean` | no | `false` | Shows the schedule without letting it change: no drags, keys or creating. Opening an event still works. |
| bare | `boolean` | no | `false` | Drops the frame (border, fill, radius), for a surface that already draws one. |
| locale | `string` | no |  | The BCP 47 locale the grid writes its dates and times in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`. |
| zoneLabel | `string` | no | `''` | A short name for the time zone the hours are in ("ET"), over the hour gutter. |
| untitledLabel | `string` | no | `'(No title)'` | What an event with no title shows. |
| tentativeLabel | `string` | no | `'tentative'` | The word added to a tentative event's accessible name. |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

On a focused event, Alt+Up or Alt+Down moves it a step, Alt+Shift with them changes its end, Alt+Left or Alt+Right moves it a day, and Delete removes it, unless the grid is read-only. The component's own stories test these keys.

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

### ScheduleEventKind

What an event is in a time grid: in the all-day lane, or at a time of day. A drag across the lane's edge turns one into the other.

```ts
type ScheduleEventKind = "allday" | "timed";
```

### ScheduleGuest

```ts
interface ScheduleGuest {
  personId: string;
  response: ScheduleResponse;
  /** The person who sent the invitation. */
  organizer?: boolean;
}
```

### ScheduleResponse

A guest's answer to an invitation.

```ts
type ScheduleResponse = "yes" | "no" | "maybe" | "awaiting";
```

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

Types from other packages: `ReactNode` (react).
