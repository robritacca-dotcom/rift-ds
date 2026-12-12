# Number input

Numeric field with increment and decrement steppers and min/max clamping.

Generated from the rift-ds registry and prop JSDoc, version 1.49.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: forms
- Import: `import { NumberInput } from 'rift-ds';`
- Deep import: `import { NumberInput } from 'rift-ds/components/NumberInput/NumberInput';`
- Rendering: client component (declares 'use client')
- Size: 1.5 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/number-input
- Schema: https://rift-ds.com/schema/components/number-input.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Input](https://rift-ds.com/components/input.md) instead when the value is free text.

## NumberInput props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| label | `string` | no |  | Input label text |
| value | `number \| ""` | no |  | Current value (controlled). Pass an empty string for an empty field |
| defaultValue | `number` | no |  | Initial value (uncontrolled) |
| min | `number` | no |  | Minimum allowed value — steppers stop here, and typed values clamp to it on blur |
| max | `number` | no |  | Maximum allowed value — steppers stop here, and typed values clamp to it on blur |
| step | `number` | no | `1` | Amount each stepper click (or arrow key) changes the value by |
| size | `"default" \| "compact"` | no | `'default'` | Component size (not the native character-width `size` attribute) |
| error | `boolean` | no | `false` | Error state: marks the control invalid and, in the older form without `errorText`, recolours the helper text as the error message. |
| helperText | `string` | no |  | Helper text displayed below the control. With the older `error` flag and no `errorText`, it doubles as the error message. |
| errorText | `ReactNode` | no |  | The error message, shown under the control while the helper text keeps its place. Setting it marks the control invalid, so `error` is not needed alongside it; Field's spec owns the wiring. |
| onValueChange | `((value: number \| null) => void)` | no |  | Convenience callback receiving the numeric value directly — `null` when the field is empty or unparseable. Fires on typing alongside `onChange` (which keeps the standard React event signature so form libraries work unmodified) and also on stepper clicks, where no native change event exists. |
| decreaseLabel | `string` | no | `'Decrease value'` | Accessible name of the decrement stepper button. Defaults to "Decrease value". |
| increaseLabel | `string` | no | `'Increase value'` | Accessible name of the increment stepper button. Defaults to "Increase value". |
| className | `string` | no | `''` | Additional CSS classes — applied to the wrapper, not the <input> |

## Keyboard

Every row is pressed by an automated test, in a left-to-right and a right-to-left layout.

The field follows the WAI-ARIA text field pattern (https://www.w3.org/WAI/ARIA/apg/practices/names-and-descriptions/).

| Key | What it does |
| --- | --- |
| Typing | Enters text in the named field. |

The step buttons follows the WAI-ARIA button pattern (https://www.w3.org/WAI/ARIA/apg/patterns/button/).

| Key | What it does |
| --- | --- |
| Enter | Activates the button. |
| Space | Activates the button. |

Types from other packages: `ReactNode` (react).
