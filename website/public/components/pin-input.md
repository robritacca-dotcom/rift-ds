# Pin input

Segmented one-time-code input with auto-advance, paste support, and completion callback.

Generated from the rift-ds registry and prop JSDoc, version 1.49.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: forms
- Import: `import { PinInput } from 'rift-ds';`
- Deep import: `import { PinInput } from 'rift-ds/components/PinInput/PinInput';`
- Rendering: client component (declares 'use client')
- Size: 1.8 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/pin-input
- Schema: https://rift-ds.com/schema/components/pin-input.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Masked input](https://rift-ds.com/components/masked-input.md) instead when the value has a fixed shape but is typed into one field.

## PinInput props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| length | `number` | no | `6` | Number of cells, one character each |
| value | `string` | no |  | Current code (controlled) — character at index n renders in cell n |
| defaultValue | `string` | no |  | Initial code (uncontrolled) |
| onValueChange | `((value: string) => void)` | no |  | Convenience callback receiving the joined code whenever any cell changes. There is no single native `onChange` here: the control is a group of one-character inputs, so the value callback is the primary API. |
| onComplete | `((value: string) => void)` | no |  | Fires once when every cell is filled, with the complete code |
| mask | `boolean` | no | `false` | Render cells as password fields, hiding the entered characters |
| format | `"numeric" \| "alphanumeric"` | no | `'numeric'` | Accepted characters — `numeric` rejects non-digits and sets a numeric keyboard |
| label | `string` | no |  | Label text rendered above the cells; also names the group for screen readers |
| helperText | `string` | no |  | Helper or error message displayed below the cells |
| error | `boolean` | no | `false` | Error state — recolours cell borders and the helper text |
| disabled | `boolean` | no | `false` | Whether the whole control is disabled |
| name | `string` | no |  | Form field name. When set, the joined code submits with an enclosing form through a hidden input, nothing while disabled. The cells themselves carry no name. |
| cellLabel | `((position: number, count: number) => string)` | no |  | Accessible name of each cell, given its 1-based position and the cell count. Defaults to "Digit <position> of <count>" for the numeric format and "Character <position> of <count>" for alphanumeric. |
| className | `string` | no | `''` | Additional CSS classes — applied to the wrapper, not the cells |

## Keyboard

Typing fills a cell and moves on, Backspace clears and steps back, and the arrow keys move between cells. The component's own stories test these keys.
