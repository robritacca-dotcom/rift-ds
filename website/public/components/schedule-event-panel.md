# Schedule event panel

One event’s details for a schedule popover: time, place, guests and replies, notes, calendar, the reader’s reply and the actions the host allows.

Generated from the rift-ds registry and prop JSDoc, version 1.66.1. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: data-display
- Import: `import { ScheduleEventPanel } from 'rift-ds';`
- Deep import: `import { ScheduleEventPanel } from 'rift-ds/components/ScheduleEventPanel/ScheduleEventPanel';`
- Rendering: client component (declares 'use client')
- Size: 13.7 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/schedule-event-panel
- Schema: https://rift-ds.com/schema/components/schedule-event-panel.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Schedule event form](https://rift-ds.com/components/schedule-event-form.md) instead when the event is being made or changed rather than read.

## ScheduleEventPanel props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| event | `ResolvedEvent` | yes |  | The event, as a view hands it to `renderEventPanel`. |
| people | `SchedulePerson[]` | no | `[]` | Everyone who can be a guest, so a guest row shows a name and portrait rather than an id. |
| calendars | `ScheduleCalendar[]` | no | `[]` | The calendars, so the panel can name the one the event sits on. |
| viewerId | `string` | no |  | The person reading. When they are a guest and not the organizer, the panel asks for their reply. |
| locale | `string` | no |  | BCP 47 locale for the event's date and time. Defaults to the nearest LocaleProvider, then `en-US`. |
| onEdit | `(() => void)` | no |  | Called by the Edit button. Left out, the panel draws no Edit. |
| onDuplicate | `(() => void)` | no |  | Called by the Duplicate button. Left out, the panel draws no Duplicate. |
| onColorChange | `((color: "neutral" \| "coral" \| "violet" \| "cobalt" \| "amber" \| "gold" \| "mint") => void)` | no |  | Called with the colour picked from the Colour menu. Left out, the panel draws no Colour menu. |
| onDelete | `(() => void)` | no |  | Called by the Delete button. Left out, the panel draws no Delete. |
| onClose | `(() => void)` | no |  | Called by the Close button. Left out, the panel draws no Close (a Popover still closes on Escape and outside presses). |
| onRespond | `((response: ScheduleResponse) => void)` | no |  | Called with the viewer's reply. Left out, the reply row shows nothing to press. |
| footer | `ReactNode` | no |  | Drawn under the details, past a rule: where the event leads, as a link or a button. |
| editLabel | `string` | no | `'Edit event'` | The Edit button's name and tooltip. |
| duplicateLabel | `string` | no | `'Duplicate event'` | The Duplicate button's name and tooltip. |
| colorLabel | `string` | no | `'Colour'` | The Colour menu's name and tooltip. |
| colorNameLabel | `((color: "neutral" \| "coral" \| "violet" \| "cobalt" \| "amber" \| "gold" \| "mint") => string)` | no | `(color) => COLOR_NAME[color]` | A colour's name in the Colour menu. |
| deleteLabel | `string` | no | `'Delete event'` | The Delete button's name and tooltip. |
| closeLabel | `string` | no | `'Close'` | The Close button's name and tooltip. |
| tentativeLabel | `string` | no | `'Tentative'` | The line under a tentative event's time. |
| guestCountLabel | `((count: number) => string)` | no | `` (count) => (count === 1 ? '1 guest' : `${count} guests`) `` | The guests' heading, from their count. |
| responseLabel | `((response: ScheduleResponse) => string)` | no | `(response) => RESPONSE_LABEL[response]` | A guest's reply, as written beside their name and in the tally. |
| organizerLabel | `string` | no | `'Organizer'` | Written after the organizer's name. |
| replyLabel | `string` | no | `'Going?'` | The reply row's prompt. |
| replyOptionLabel | `((response: "yes" \| "no" \| "maybe") => string)` | no | `(response) => ({ yes: 'Yes', no: 'No', maybe: 'Maybe' })[response]` | A reply's word on its segment. |
| className | `string` | no | `''` | Additional CSS class names. |

## Keyboard

Its buttons, Colour menu and reply segments take the keys their own controls take. Those keys belong to the platform, so no test of this library presses them.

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

Types from other packages: `Exclude` (typescript), `ReactNode` (react).
