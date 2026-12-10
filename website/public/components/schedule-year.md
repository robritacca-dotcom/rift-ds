# Schedule year

A schedule's year view: twelve small months with a dot on every busy day, each day and month a way into the schedule.

Generated from the rift-ds registry and prop JSDoc, version 1.48.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: data-display
- Import: `import { ScheduleYear } from 'rift-ds';`
- Deep import: `import { ScheduleYear } from 'rift-ds/components/ScheduleYear/ScheduleYear';`
- Rendering: client component (declares 'use client')
- Size: 3.9 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/schedule-year
- Schema: https://rift-ds.com/schema/components/schedule-year.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Date picker](https://rift-ds.com/components/date-picker.md) instead when one month is enough, or the reader is choosing a date for a form.
- Use [Schedule month](https://rift-ds.com/components/schedule-month.md) instead when one month shows its events themselves, not just a dot for each busy day.

## ScheduleYear props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| year | `number` | yes |  | The year shown, as a number (2026). |
| value | `string` | no |  | The day the schedule is on (`YYYY-MM-DD`), chosen in its month. |
| onDateSelect | `((date: string) => void)` | no |  | Called with a day (`YYYY-MM-DD`) when the reader presses it: a schedule opens that day. |
| onMonthPress | `((month: string) => void)` | no |  | Makes each month's name a button, called with that month (`YYYY-MM`): a schedule opens the month. |
| isDateMarked | `((date: string) => boolean)` | no |  | Marks a day with a dot under its number, given each day as `YYYY-MM-DD`. `busyDays` from `rift-ds/schedule` builds the set from events. |
| markedLabel | `string` | no |  | Added to a marked day's accessible name, after a comma. |
| today | `string` | no |  | The date treated as today (`YYYY-MM-DD`), as DatePicker's `today`: unset, the device's date, read in the browser only. |
| locale | `string` | no |  | The BCP 47 locale the months are written in, such as `de-DE`: their names, the weekday headers, the spoken dates and the first day of the week. Defaults to the nearest LocaleProvider's, else `en-US`. |
| weekStartsOn | `Weekday` | no | `` the first day of the week in `locale` `` | The first column of every month, 0 (Sunday) to 6 (Saturday). Defaults to the first day of the week in `locale`. |
| bare | `boolean` | no | `false` | Drops the year's frame (border, fill, radius and padding), for a surface that already draws one. |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

Every row is pressed by an automated test, in a left-to-right and a right-to-left layout.

The months follows the WAI-ARIA date grid pattern (https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/).

| Key | What it does |
| --- | --- |
| Arrow Right | Moves to the next day. The opposite arrow in a right-to-left layout. |
| Arrow Left | Moves to the previous day. The opposite arrow in a right-to-left layout. |
| Arrow Down | Moves to the same weekday in the next week. |
| Arrow Up | Moves to the same weekday in the previous week. |
| Home | Moves to the first day of the week. |
| End | Moves to the last day of the week. |
| PageDown | Moves to the same day in the next month. |
| PageUp | Moves to the same day in the previous month. |

## Types

### Weekday

A day of the week as `Date.getDay()` numbers it: 0 is Sunday, 6 is Saturday.

```ts
type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
```
