# Date input

Date input with the browser’s native picker or, with calendar, the library’s own in a popover, plus a label and validation states.

Generated from the rift-ds registry and prop JSDoc, version 1.60.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: forms
- Import: `import { DateInput } from 'rift-ds';`
- Deep import: `import { DateInput } from 'rift-ds/components/DateInput/DateInput';`
- Rendering: client component (declares 'use client')
- Size: 7.7 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/date-input
- Schema: https://rift-ds.com/schema/components/date-input.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Date picker](https://rift-ds.com/components/date-picker.md) instead when the calendar sits on the page rather than behind a field.

## DateInput props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| label | `string` | no |  | Input label text |
| value | `string` | no |  | Current value (YYYY-MM-DD format) |
| size | `"default" \| "compact"` | no | `'default'` | Component size (not the native character-width `size` attribute) |
| error | `boolean` | no | `false` | Error state: marks the control invalid and, in the older form without `errorText`, recolours the helper text as the error message. |
| helperText | `string` | no |  | Helper text displayed below the control. With the older `error` flag and no `errorText`, it doubles as the error message. |
| errorText | `ReactNode` | no |  | The error message, shown under the control while the helper text keeps its place. Setting it marks the control invalid, so `error` is not needed alongside it; Field's spec owns the wiring. |
| min | `string` | no |  | Minimum selectable date (YYYY-MM-DD) |
| max | `string` | no |  | Maximum selectable date (YYYY-MM-DD) |
| onValueChange | `((value: string) => void)` | no |  | Convenience callback receiving the value directly. Fires alongside `onChange`, which keeps the standard React event signature so form libraries work unmodified. |
| className | `string` | no | `''` | Additional CSS classes — applied to the wrapper, not the <input> |
| ariaLabel | `string` | no |  | Legacy accessible-name prop. Deprecated: Pass the native `aria-label` attribute instead. |
| calendar | `boolean` | no | `false` | Turns the calendar glyph into a button that opens the library's DatePicker in a popover, held to `min` and `max`. Picking a day writes it to the field as typing would, so `onChange` and `onValueChange` both fire and an uncontrolled field shows it, then closes the calendar. The field still takes a typed date, and a read-only field keeps the plain glyph. |
| calendarLabel | `string` | no | `'Choose a date'` | The calendar button's accessible name, with `calendar`. |
| calendarLabels | `Pick<DatePickerProps, "previousLabel" \| "nextLabel" \| "monthLabel" \| "dayLabel" \| "weekdayLabels" \| "weekdayNames">` | no |  | The calendar's own words, with `calendar`, merged over the DatePicker's defaults: the previous and next month buttons' names ("Previous month", "Next month"), which stay English until given, and the month heading, the day names and the weekday headers, which follow `locale` unless given. |
| locale | `string` | no |  | The locale the calendar's month and weekdays are written in. Defaults to the nearest LocaleProvider's, else `en-US`. |

## Keyboard

A native date input: the browser owns its keys and its picker. With calendar, its button opens a DatePicker in a Popover, which bring their own keys. Those keys belong to the platform, so no test of this library presses them.

## Types

### DatePickerProps

The props of DatePicker: `get_component("DatePicker")`.

Types from other packages: `Pick` (typescript), `ReactNode` (react).
