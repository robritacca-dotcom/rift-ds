# Schedule event form

The form an event is made and edited with: title, all day, date and times, place, calendar and notes, or a quick title-only form for a drawn draft.

Generated from the rift-ds registry and prop JSDoc, version 1.67.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: forms
- Import: `import { ScheduleEventForm } from 'rift-ds';`
- Deep import: `import { ScheduleEventForm } from 'rift-ds/components/ScheduleEventForm/ScheduleEventForm';`
- Rendering: client component (declares 'use client')
- Size: 18.5 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/schedule-event-form
- Schema: https://rift-ds.com/schema/components/schedule-event-form.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Schedule event panel](https://rift-ds.com/components/schedule-event-panel.md) instead when the event is to be read, with its actions, rather than made or changed.

## ScheduleEventForm props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| defaultValue | `ScheduleEventFields` | yes |  | Where the form starts: a new event's drawn interval, or `eventFields(event)` for an edit. Read once, on mount. |
| calendars | `ScheduleCalendar[]` | yes |  | The calendars an event can sit on, for the Calendar field. |
| onSave | `(fields: ScheduleEventFields) => void` | yes |  | Called with the fields on Save. An empty title is saved as `untitledLabel`. |
| onCancel | `() => void` | yes |  | Called by Cancel. |
| quick | `boolean` | no | `false` | Opens on the quick form (a title, the time, More options, Cancel and Save) rather than every field. More options opens the rest. |
| autoFocus | `boolean` | no | `true` | Moves focus to the title once the form can take it, for a form opened by a press elsewhere. |
| step | `number` | no | `15` | Minutes between the times the pickers offer. |
| locale | `string` | no |  | BCP 47 locale for the times. Defaults to the nearest LocaleProvider, then `en-US`. |
| newHeadingLabel | `string` | no | `'New event'` | The full form's heading for a new event (an empty `defaultValue.title`). |
| editHeadingLabel | `string` | no | `'Edit event'` | The full form's heading for an existing event. |
| titleLabel | `string` | no | `'Title'` | The title field's label. |
| titlePlaceholder | `string` | no | `'Add a title'` | The title field's placeholder. |
| untitledLabel | `string` | no | `'(No title)'` | The title an event is saved with when none is typed. |
| allDayLabel | `string` | no | `'All day'` | The all-day checkbox's label. |
| dateLabel | `string` | no | `'Date'` | The date field's label, for a timed event. |
| fromLabel | `string` | no | `'From'` | The start time's label. |
| toLabel | `string` | no | `'To'` | The end time's label. |
| nextDayLabel | `string` | no | `'The next day'` | Written under the end time when it is at or before the start, so the event ends the next day. |
| startsLabel | `string` | no | `'Starts'` | The first day's label, for an all-day event. |
| endsLabel | `string` | no | `'Ends'` | The last day's label, for an all-day event. |
| endsBeforeLabel | `string` | no | `'Ends before it starts'` | The error under the last day when it comes before the first. |
| locationLabel | `string` | no | `'Location'` | The place field's label. |
| locationPlaceholder | `string` | no | `'Add a place'` | The place field's placeholder. |
| calendarLabel | `string` | no | `'Calendar'` | The calendar field's label. |
| notesLabel | `string` | no | `'Notes'` | The notes field's label. |
| moreOptionsLabel | `string` | no | `'More options'` | The quick form's button that opens every field. |
| cancelLabel | `string` | no | `'Cancel'` | The cancel button's text. |
| saveLabel | `string` | no | `'Save'` | The save button's text. |
| className | `string` | no | `''` | Additional CSS class names. |

## Keyboard

Its fields and buttons take the keys their own controls take; Enter in a text field saves. Those keys belong to the platform, so no test of this library presses them.

## Types

### DayString

A wall-clock day, `YYYY-MM-DD`.

```ts
type DayString = string;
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

### StampString

A wall-clock moment, `YYYY-MM-DDTHH:mm`.

```ts
type StampString = string;
```

Types from other packages: `Pick` (typescript).
