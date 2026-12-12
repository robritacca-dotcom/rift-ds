# Date picker

Inline calendar with month navigation, day selection, and today indicator.

Generated from the rift-ds registry and prop JSDoc, version 1.49.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: forms
- Import: `import { DatePicker } from 'rift-ds';`
- Deep import: `import { DatePicker } from 'rift-ds/components/DatePicker/DatePicker';`
- Rendering: client component (declares 'use client')
- Size: 3.6 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/date-picker
- Schema: https://rift-ds.com/schema/components/date-picker.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Date input](https://rift-ds.com/components/date-input.md) instead when the date is one field in a form.
- Use [Date range picker](https://rift-ds.com/components/date-range-picker.md) instead when the reader picks a start and an end day.
- Use [Schedule month](https://rift-ds.com/components/schedule-month.md) instead when the calendar shows events on their days rather than taking a date.
- Use [Schedule year](https://rift-ds.com/components/schedule-year.md) instead when a whole year of months shows at once, each day opening a schedule.

## DatePicker props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| value | `string` | no |  | Currently selected date (YYYY-MM-DD) |
| size | `"default" \| "compact"` | no | `'default'` | Component size |
| disabled | `boolean` | no | `false` | Whether the picker is disabled |
| min | `string` | no |  | Minimum selectable date (YYYY-MM-DD) |
| max | `string` | no |  | Maximum selectable date (YYYY-MM-DD) |
| onDateSelect | `((date: string) => void)` | no |  | Callback when a date is selected |
| isDateDisabled | `((date: string) => boolean)` | no |  | Mark further days unavailable, beyond `min` and `max`: weekends, holidays, booked days. Given each day as a `YYYY-MM-DD` string; focus skips past none of them, but none can be chosen. |
| previousLabel | `string` | no | `'Previous month'` | Accessible name of the previous-month button. |
| nextLabel | `string` | no | `'Next month'` | Accessible name of the next-month button. |
| monthLabel | `((month: Date) => string)` | no |  | The month heading, given the first day of the month in view: the visible title, the name of the day grid, and the text announced on navigation. Defaults to the month name and the year in `locale` ("January 2026" in `en-US`). |
| dayLabel | `((date: Date, selected: boolean) => string)` | no |  | Accessible name of a day button, given its date and whether it is selected. Defaults to the full date in `locale`, with ", selected" appended when selected. |
| weekdayLabels | `string[]` | no |  | The visible weekday column headers: seven entries, Sunday first, laid out from `weekStartsOn`. Defaults to the two-letter abbreviations ("Su" to "Sa") in English and the short weekday names in `locale` otherwise, or its narrow names where the short ones are whole words (Arabic); a list of any other length falls back to the default. |
| weekdayNames | `string[]` | no |  | The weekday column headers' accessible names, read in full where the visible header is abbreviated: seven entries, Sunday first. Defaults to the weekday names in `locale` ("Sunday" to "Saturday" in `en-US`); a list of any other length falls back to the default. |
| locale | `string` | no |  | The BCP 47 locale the calendar is written and laid out in, such as `de-DE`: the month heading, the weekday names, the spoken dates and the first day of the week. Defaults to the nearest LocaleProvider's, else `en-US`. |
| weekStartsOn | `Weekday` | no |  | The first column of the grid, 0 (Sunday) to 6 (Saturday). Defaults to the first day of the week in `locale`: Sunday in `en-US`, Monday in `de-DE`. |
| today | `string` | no |  | The date the calendar treats as today, as `YYYY-MM-DD`: it carries the today ring and picks the month shown first when no `value` is set. Pass it to pin today for a demo, a test, a time zone the device is not in, or a server render. Unset, today is the device's date, read in the browser only: a server render reads no clock and draws no today ring, and the browser adds it. |
| bare | `boolean` | no | `false` | Drops the picker's own frame (border, fill, radius and padding), for a surface that already draws one: a Popover, a Panel, a Dialog. |
| month | `string` | no |  | The month in view, as `YYYY-MM`, for a host that turns the page itself (a calendar beside the picker, a year of twelve). Pair it with `onMonthChange`; unset, the picker turns its own page. |
| defaultMonth | `string` | no |  | The month the picker opens on, as `YYYY-MM`, when it turns its own page. Defaults to the month of `value`, else today's. |
| onMonthChange | `((month: string, focusDate?: string) => void)` | no |  | Called with the new month (`YYYY-MM`) when the reader turns the page, by the arrows or the keys; a key move also gives the day focus is moving to (`YYYY-MM-DD`), for a host that draws that month elsewhere (a year of twelve). |
| onMonthPress | `((month: string) => void)` | no |  | Makes the month heading a button, called with the month in view (`YYYY-MM`): a year view opening that month. |
| hideNavigation | `boolean` | no | `false` | Hides the previous and next arrows, for a host that turns the page itself. |
| hideOutsideDays | `boolean` | no | `false` | Leaves the days of the neighbouring months out of the grid, their places kept empty. |
| isDateMarked | `((date: string) => boolean)` | no |  | Marks a day with a dot under its number (a day with events), given each day as `YYYY-MM-DD`. |
| markedLabel | `string` | no | `'has events'` | Added to a marked day's accessible name, after a comma. |
| highlightRange | `{ start: string; end: string; }` | no |  | The days a calendar beside the picker shows, first and last inclusive as `YYYY-MM-DD`, washed as one band behind them. It marks, and never chooses: the chosen day is still `value`. |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

Every row is pressed by an automated test, in a left-to-right and a right-to-left layout.

Follows the WAI-ARIA date grid pattern (https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/).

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

Types from other packages: `Date` (typescript).
