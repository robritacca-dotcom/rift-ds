# Schedule timeline

People as rows and time running across: who is busy when, their off hours, drags that move, hand over and create, and a row of times everyone chosen is free.

Generated from the rift-ds registry and prop JSDoc, version 1.64.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: data-display
- Import: `import { ScheduleTimeline } from 'rift-ds';`
- Deep import: `import { ScheduleTimeline } from 'rift-ds/components/ScheduleTimeline/ScheduleTimeline';`
- Rendering: client component (declares 'use client')
- Size: 13.6 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/schedule-timeline
- Schema: https://rift-ds.com/schema/components/schedule-timeline.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Schedule time grid](https://rift-ds.com/components/schedule-time-grid.md) instead when one calendar's day or week matters, with time running down.
- Use [Gantt chart](https://rift-ds.com/components/gantt-chart.md) instead when the bars are a project’s phases and tasks over weeks and months rather than people’s events.

## ScheduleTimeline props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| people | `SchedulePerson[]` | yes |  | The people, one row each, in order; consecutive people with the same `team` sit under one heading. |
| calendars | `ScheduleCalendar[]` | yes |  | The calendars, which say whose calendar an event is on (`ownerId`). |
| events | `ResolvedEvent[]` | yes |  | Every event, resolved (`resolveEvents` from `rift-ds/schedule`); each row shows the ones its person owns or is a guest of. |
| from | `string` | yes |  | The first day on the axis, as `YYYY-MM-DD`. |
| days | `number` | no | `7` | How many days the axis covers from `from`. |
| startHour | `number` | no | `0` | The hour a one-day axis starts at (0 to 23), so a day's work fills the track with nothing to pan past. Read only when `days` is 1; a longer axis runs whole days. |
| endHour | `number` | no | `24` | The hour a one-day axis ends at (1 to 24). Read only when `days` is 1. An event outside the hours shown is not drawn. |
| zoomHours | `number` | no | `12` | How many hours the visible track holds: the zoom. The axis is always every day; the rest pans. Defaults to 12. |
| now | `string` | no |  | Now, as `YYYY-MM-DDTHH:mm`, which marks today and draws the now line. Unset, the device's clock, read in the browser only. |
| step | `number` | no | `15` | The minutes a drag, a press or a key snaps an event to. Defaults to 15. |
| defaultMinutes | `number` | no | `30` | How long an event a plain press on empty time makes, in minutes. Defaults to 30. |
| scrollToHour | `number` | no | `8` | The hour of today (or of the first day, when today is not on the axis) the view opens at. Defaults to 8. |
| fit | `boolean` | no | `false` | Fills the height its container gives it; otherwise the timeline is at most the smaller of `44rem` and most of the screen. |
| openEventId | `string \| null` | no |  | The event whose panel is open, or null. Controlled with `onOpenEventIdChange`. A shared event opens in the row it was pressed in. |
| defaultOpenEventId | `string \| null` | no | `null` | The event open at first, when uncontrolled. |
| onOpenEventIdChange | `((id: string \| null) => void)` | no |  | Called when an event is pressed open or its panel closes. |
| renderEventPanel | `((event: ResolvedEvent) => ReactNode)` | no |  | What a pressed event's Popover shows. Unset, a press only sets the open event, for a host that shows it elsewhere (a sheet). |
| onEventChange | `((id: string, start: number, end: number) => void)` | no |  | An event moved or resized in time, by a drag or a key, heard once on release. Unset, events do not move. |
| onEventReassign | `((id: string, start: number, end: number, personId: string) => void)` | no |  | An event on its owner's row dragged (or keyed with Alt+Up or Alt+Down) onto another person's row: hand it to them. An event on someone else's calendar stays on its row. |
| onEventCreate | `((start: number, end: number, personId: string) => void)` | no |  | A new event drawn on a person's empty time, or made by a plain press when `onEmptyPress` is unset. |
| onEmptyPress | `((start: number, end: number, personId: string, x: number, y: number) => void)` | no |  | Takes a plain press on empty time instead of `onEventCreate` (a drag still creates): the slot it would make, and where the pointer went down. |
| onEventDelete | `((id: string) => void)` | no |  | The focused event's Delete key. Unset, Delete does nothing. |
| draftEventId | `string` | no |  | An event being made that is not saved yet: drawn dashed, and never dragged or keyed. |
| chosenIds | `string[]` | no |  | The people find-a-time looks across. Controlled with `onChosenIdsChange`. |
| defaultChosenIds | `string[]` | no | `[]` | The people chosen at first, when uncontrolled. |
| onChosenIdsChange | `((ids: string[]) => void)` | no |  | Called when a person's checkbox changes the chosen people. |
| minFreeMinutes | `number` | no | `30` | The shortest stretch of shared free time find-a-time offers, in minutes. Defaults to 30. |
| onFreePress | `((start: number, end: number, personIds: string[]) => void)` | no |  | A free band pressed: book it. Set, every row gets its find-a-time checkbox and the find-a-time row shows. |
| readOnly | `boolean` | no | `false` | Turns drags, keys, grips and creating off; events still open. |
| bare | `boolean` | no | `false` | Drops the frame (border, corner and fill), for a host that supplies its own surface. |
| locale | `string` | no |  | The locale times and dates are written in. Defaults to the nearest LocaleProvider's, else `en-US`. |
| peopleCountLabel | `((count: number) => string)` | no | `` (count) => `${count} people` `` | The corner's count of people. |
| chooseLabel | `((name: string) => string)` | no | `` (name) => `Find a time with ${name}` `` | A person's find-a-time checkbox's accessible name. |
| findTimeLabel | `string` | no | `'Find a time'` | The find-a-time row's name. |
| findTimeHintLabel | `string` | no | `'Choose two or more people'` | The find-a-time row's line while fewer than two people are chosen. |
| freeCountLabel | `((free: number, chosen: number) => string)` | no | `` (free, chosen) => `${free} free for all ${chosen}` `` | The find-a-time row's line once two or more are chosen: how many free bands, for how many people. |
| bookLabel | `((when: string) => string)` | no | `` (when) => `Book ${when}` `` | A free band's accessible name, given its day and times. |
| untitledLabel | `string` | no | `'(No title)'` | The title an event with none is shown with. |
| tentativeLabel | `string` | no | `'tentative'` | Added to a tentative event's accessible name. |
| className | `string` | no | `''` | Extra classes on the root. |

## Keyboard

On a focused event, Alt+Left or Alt+Right moves it a step, Alt+Shift with them changes its end, Alt+Up or Alt+Down hands it to the person above or below, and Delete removes it, unless the timeline is read-only. The component's own stories test these keys.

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

### ScheduleGuest

```ts
interface ScheduleGuest {
  personId: string;
  response: ScheduleResponse;
  /** The person who sent the invitation. */
  organizer?: boolean;
}
```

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
