# Time picker

Time-of-day field with a dropdown list of selectable times.

Generated from the rift-ds registry and prop JSDoc, version 1.43.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: forms
- Import: `import { TimePicker } from 'rift-ds';`
- Deep import: `import { TimePicker } from 'rift-ds/components/TimePicker/TimePicker';`
- Rendering: client component (declares 'use client')
- Size: 6.7 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/time-picker
- Schema: https://rift-ds.com/schema/components/time-picker.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## TimePicker props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| label | `string` | no |  | Label text rendered above the trigger |
| placeholder | `string` | no | `'Select time'` | Placeholder shown when no time is selected |
| value | `string` | no |  | Currently selected time as a 24-hour "HH:MM" string (controlled) |
| defaultValue | `string` | no |  | Initially selected time as a 24-hour "HH:MM" string (uncontrolled) |
| minTime | `string` | no | `'00:00'` | Earliest generated option, as a 24-hour "HH:MM" string |
| maxTime | `string` | no | `'23:30'` | Latest generated option, as a 24-hour "HH:MM" string |
| stepMinutes | `number` | no | `30` | Minutes between generated options |
| hourFormat | `"12" \| "24"` | no |  | Display format for the trigger and options — the value stays a 24-hour "HH:MM" string either way. Defaults to the clock `locale` uses: `'12'` in `en-US`, `'24'` in `en-GB` and `de-DE`. |
| locale | `string` | no |  | The BCP 47 locale the times are written in, such as `de-DE`: the clock `hourFormat` defaults to, and the period words and their place when no `periodLabels` are given. Defaults to the nearest LocaleProvider's, else `en-US`. |
| name | `string` | no |  | Form field name. When set, the selected 24-hour "HH:MM" value submits with an enclosing form through a hidden input (nothing while no value is set, nothing while disabled), as Dropdown does. |
| size | `"default" \| "compact"` | no | `'default'` | Component size |
| disabled | `boolean` | no | `false` | Whether the picker is disabled |
| required | `boolean` | no | `false` | Whether the field is required |
| error | `boolean` | no | `false` | Error state: marks the control invalid and, in the older form without `errorText`, recolours the helper text as the error message. |
| helperText | `string` | no |  | Helper text displayed below the control. With the older `error` flag and no `errorText`, it doubles as the error message. |
| errorText | `ReactNode` | no |  | The error message, shown under the control while the helper text keeps its place. Setting it marks the control invalid; Field's spec owns the wiring. |
| onValueChange | `((value: string) => void)` | no |  | Called with the newly selected 24-hour "HH:MM" value |
| periodLabels | `{ am?: string; pm?: string; }` | no |  | The period suffixes a 12-hour time is written with, as "2:30 PM". Without them a 12-hour time is written the way `locale` writes it, period words included ("2:30 PM" in `en-US`). A partial set is merged over the English `{ am: 'AM', pm: 'PM' }`. Only read when `hourFormat` is `'12'`. |
| className | `string` | no | `''` | Additional CSS classes, applied to the Field wrapper around the label, trigger and helper text, not to the trigger button the ref and the other props reach. |

## Keyboard

Every row is pressed by an automated test, in a left-to-right and a right-to-left layout.

Follows the WAI-ARIA combobox pattern (https://www.w3.org/WAI/ARIA/apg/patterns/combobox/).

| Key | What it does |
| --- | --- |
| Arrow Down | Opens the list of options. |
| Arrow Down | With the list open, moves to the next option. |
| Arrow Up | Moves to the previous option. |
| Escape | Closes the list and keeps focus on the field. |

Types from other packages: `ReactNode` (react).
