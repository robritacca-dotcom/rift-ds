# Schedule month

A schedule's month: weeks of days with events as pills and bars, dragged between days, and “+N more” past what a day holds.

Generated from the rift-ds registry and prop JSDoc, version 1.63.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: data-display
- Import: `import { ScheduleMonth } from 'rift-ds';`
- Deep import: `import { ScheduleMonth } from 'rift-ds/components/ScheduleMonth/ScheduleMonth';`
- Rendering: client component (declares 'use client')
- Size: 9.5 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/schedule-month
- Schema: https://rift-ds.com/schema/components/schedule-month.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Scheduler](https://rift-ds.com/components/scheduler.md) instead when a month, a week and a day share one calendar with its own toolbar, views and event panels.
- Use [Schedule year](https://rift-ds.com/components/schedule-year.md) instead when the whole year shows at once, a dot on each busy day.
- Use [Schedule time grid](https://rift-ds.com/components/schedule-time-grid.md) instead when the hours of a day or a week matter, with events placed at their times.
- Use [Date picker](https://rift-ds.com/components/date-picker.md) instead when the reader picks a date rather than reading the events on it.

## ScheduleMonth props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| month | `string` | yes |  | The month shown, as `YYYY-MM`. |
| events | `ResolvedEvent[]` | yes |  | The events, resolved against their calendars (`resolveEvents` from `rift-ds/schedule`). |
| now | `string` | no |  | Now, as `YYYY-MM-DDTHH:mm` (or a day), which marks today. Unset, the device's clock, read in the browser only: a server render marks no today, and the browser adds it. |
| maxLanes | `number` | no | `3` | The most event lanes a day shows before "+N more"; with `fit`, the fewest. |
| fit | `boolean` | no | `false` | Fills the height its container gives it, the weeks sharing it and each day showing as many lanes as fit. |
| openEventId | `string \| null` | no |  | The event whose details are open, by id, for a host that owns it. Pair it with `onOpenEventIdChange`. |
| defaultOpenEventId | `string \| null` | no | `null` | The event open first, when the month owns which one is open. |
| onOpenEventIdChange | `((id: string \| null) => void)` | no |  | Called with an event's id when the reader opens it, and null when it closes. |
| renderEventPanel | `((event: ResolvedEvent) => ReactNode)` | no |  | Draws an open event's details in a Popover beside it. Left out, no popover opens: the host shows the open event where it likes (a sheet on a phone, a side panel) from `onOpenEventIdChange`. |
| onEventChange | `((id: string, start: number, end: number) => void)` | no |  | Called with an event's new start and end (stamps) when the reader drags it to other days, drags a bar's end, or moves it with Alt and an arrow. |
| onEventCreate | `((start: number, end: number) => void)` | no |  | Called with a new all-day event's start and end (the midnight after its last day) when the reader drags across empty days, or presses one when `onEmptyPress` is unset. |
| onEmptyPress | `((start: number, end: number, x: number, y: number) => void)` | no |  | Takes a plain press on an empty day instead of `onEventCreate` (a drag still creates): the day's span, and where the pointer went down, for a quick-create panel. |
| onEventDelete | `((id: string) => void)` | no |  | Called with an event's id when the reader presses Delete or Backspace on it. |
| onDayPress | `((day: string) => void)` | no |  | Called with a day (`YYYY-MM-DD`) when its number or its "+N more" is pressed: a schedule opens that day. |
| draftEventId | `string` | no |  | An event being created (a quick-create draft): drawn dashed, and no key or drag moves it. |
| readOnly | `boolean` | no | `false` | Shows the schedule without letting it change: no drags, keys or creating. Opening an event and a day still works. |
| bare | `boolean` | no | `false` | Drops the frame (border, fill, radius), for a surface that already draws one. |
| locale | `string` | no |  | The BCP 47 locale the month writes its dates and times in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`. |
| weekStartsOn | `Weekday` | no | `` the first day of the week in `locale` `` | The day a week starts on, 0 (Sunday) to 6 (Saturday). |
| moreLabel | `((count: number) => string)` | no | `` (count) => `+${count} more` `` | The words for a day with more than fits: "+2 more". |
| moreShortLabel | `((count: number) => string)` | no | `` (count) => `+${count}` `` | The same in a day too narrow for the words (a month on a phone): "+2". |
| moreActionLabel | `((count: number, day: string) => string)` | no | `` (count, day) => `${count} more on ${day}` `` | The "+N more" button's accessible name, given the count and the day written in full. |
| untitledLabel | `string` | no | `'(No title)'` | What an event with no title shows. |
| tentativeLabel | `string` | no | `'tentative'` | The word added to a tentative event's accessible name. |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

On a focused event, Alt+Left or Alt+Right moves it a day, Alt+Up or Alt+Down a week, and Delete removes it, unless the month is read-only. The component's own stories test these keys.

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

### Weekday

A day of the week as `Date.getDay()` numbers it: 0 is Sunday, 6 is Saturday.

```ts
type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
```

Types from other packages: `ReactNode` (react).
