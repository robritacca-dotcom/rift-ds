# Schedule agenda

A schedule as a list: the days that have events, each event a row that opens its details, with week headings and an empty today.

Generated from the rift-ds registry and prop JSDoc, version 1.63.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: data-display
- Import: `import { ScheduleAgenda } from 'rift-ds';`
- Deep import: `import { ScheduleAgenda } from 'rift-ds/components/ScheduleAgenda/ScheduleAgenda';`
- Rendering: client component (declares 'use client')
- Size: 6.5 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/schedule-agenda
- Schema: https://rift-ds.com/schema/components/schedule-agenda.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Scheduler](https://rift-ds.com/components/scheduler.md) instead when events belong on a month, week or day grid as well as in a list, with the list one of its views.

## ScheduleAgenda props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| from | `string` | yes |  | The first day listed, as `YYYY-MM-DD`. |
| days | `number` | no | `14` | How many days the stretch runs from `from`. |
| events | `ResolvedEvent[]` | yes |  | The events, resolved against their calendars (`resolveEvents` from `rift-ds/schedule`). |
| now | `string` | no |  | Now, as `YYYY-MM-DDTHH:mm` (or a day), which marks today and keeps its row when it is empty. Unset, the device's clock, read in the browser only: a server render marks no today, and the browser adds it. |
| openEventId | `string \| null` | no |  | The event whose details are open, by id, for a host that owns it. Pair it with `onOpenEventIdChange`. |
| defaultOpenEventId | `string \| null` | no | `null` | The event open first, when the agenda owns which one is open. |
| onOpenEventIdChange | `((id: string \| null) => void)` | no |  | Called with an event's id when the reader opens it, and null when it closes. |
| renderEventPanel | `((event: ResolvedEvent) => ReactNode)` | no |  | Draws an open event's details in a Popover under its row. Left out, no popover opens: the host shows the open event where it likes (a sheet on a phone, a side panel) from `onOpenEventIdChange`. |
| onEventChange | `((id: string, start: number, end: number) => void)` | no |  | Called with an event's new start and end (stamps) when the reader moves it a day with Alt+Up or Alt+Down. |
| onEventDelete | `((id: string) => void)` | no |  | Called with an event's id when the reader presses Delete or Backspace on its row. |
| onDayPress | `((day: string) => void)` | no |  | Makes each day's date a button, called with the day (`YYYY-MM-DD`): a schedule opens that day. |
| onEmptyTodayPress | `((day: string) => void)` | no |  | Keeps today's row when it has nothing in it, a button that calls this with today (`YYYY-MM-DD`) to create an event. |
| readOnly | `boolean` | no | `false` | Shows the schedule without letting it change: no key moves or deletes, no create on an empty today. Opening an event still works. |
| bare | `boolean` | no | `false` | Drops the frame (border, fill, radius), for a surface that already draws one. |
| locale | `string` | no |  | The BCP 47 locale the agenda writes its dates and times in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`. |
| weekStartsOn | `Weekday` | no | `` the first day of the week in `locale` `` | The day a week starts on, 0 (Sunday) to 6 (Saturday): where the week headings fall. |
| allDayLabel | `string` | no | `'All day'` | The time column of an all-day event. |
| emptyLabel | `string` | no | `'Nothing scheduled.'` | What a stretch with no events says. |
| dayOfLabel | `((day: number, of: number) => string)` | no | `` (day, of) => `Day ${day} of ${of}` `` | The note on a multi-day event's later days, given the day and the count. |
| tentativeLabel | `string` | no | `'Tentative'` | The word beside a tentative event's title. |
| emptyTodayLabel | `string` | no | `'Nothing planned. Press to create.'` | What an empty today says. |
| emptyTodayActionLabel | `string` | no | `'Nothing planned today. Create an event'` | The empty today's accessible name: what pressing it does. |
| dayPressLabel | `((day: string) => string)` | no | `` (day) => `Open ${day}` `` | A day button's accessible name, given the day written in full. |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

On a focused event, Alt+Up or Alt+Down moves it a day and Delete removes it, unless the agenda is read-only. The component's own stories test these keys.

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
