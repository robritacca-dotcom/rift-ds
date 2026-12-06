# Radio button

Radio button and radio group with vertical and horizontal layouts, animated dot indicator.

Generated from the rift-ds registry and prop JSDoc, version 1.47.1. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: forms
- Import: `import { RadioButton } from 'rift-ds';`
- Deep import: `import { RadioButton } from 'rift-ds/components/RadioButton/RadioButton';`
- Rendering: client component (declares 'use client')
- Size: 1.8 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/radio-button
- Schema: https://rift-ds.com/schema/components/radio-button.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Checkbox](https://rift-ds.com/components/checkbox.md) instead when users can select more than one.
- Use [Dropdown](https://rift-ds.com/components/dropdown.md) instead when the list of options is long.
- Use [Selection card](https://rift-ds.com/components/selection-card.md) instead when each choice deserves a large card with a description, such as a plan or an onboarding option.

## RadioButton props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| label | `string` | no |  | Label text |
| helperText | `string` | no |  | Helper or error message rendered under the label text |
| error | `boolean` | no | `false` | Error state — recolours the helper text. Deliberately no `aria-invalid`: ARIA does not allow it on `role="radio"`; group-level errors carry it on the radiogroup via RadioGroup's `error`. |
| checked | `boolean` | no | `false` | Whether this radio is selected |
| disabled | `boolean` | no | `false` | Whether the radio is disabled |
| value | `string` | no |  | Value for this radio option, passed to the callbacks and submitted under `name`. A form reads "on", the native radio's, when it is omitted. |
| onValueChange | `((value: string) => void)` | no |  | Called with this radio's value when selected |
| className | `string` | no | `''` | Additional CSS classes |
| onChange | `((value: string) => void)` | no |  | Legacy change handler, kept for backwards compatibility. Deprecated: Use `onValueChange` instead. |
| ariaLabel | `string` | no |  | Legacy accessible-name prop. Deprecated: Pass the native `aria-label` attribute instead. |
| name | `string` | no |  | Form field name. When set, the radio submits its `value` with an enclosing form through a hidden input while checked, nothing otherwise or while disabled, as a native radio does. Grouping stays React state (`RadioGroup` passes its own `name` to every option, so exactly one entry submits). |

## RadioGroup props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| label | `string` | no |  | Group label |
| helperText | `string` | no |  | Helper text rendered below the group. With the older `error` flag and no `errorText`, it doubles as the error message. |
| error | `boolean` | no | `false` | Error state: marks the group invalid and, in the older form without `errorText`, recolours the helper text as the error message. |
| errorText | `ReactNode` | no |  | The error message, shown under the group while the helper text keeps its place. Setting it marks the group invalid; Field's spec owns the wiring. |
| required | `boolean` | no | `false` | Marks the group required and renders the required marker on its label |
| value | `string` | no |  | Currently selected value, controlled. Leave undefined to let the group keep its own selection, seeded from `defaultValue`. |
| defaultValue | `string` | no |  | Selected value on first render when uncontrolled (`value` undefined). |
| name | `string` | no |  | Form field name. When set, the checked option's `value` submits with an enclosing form through one hidden input, as a native radio set does; a disabled option submits nothing. Grouping itself stays React state (`value`/`onValueChange`). |
| options | `{ label: string; value: string; disabled?: boolean \| undefined; description?: string \| undefined; }[]` | yes |  | Radio options. A `description` is a line under the option's label, drawn as its helper text. |
| direction | `"horizontal" \| "vertical"` | no | `'vertical'` | Layout direction |
| onValueChange | `((value: string) => void)` | no |  | Called with the newly selected value |
| className | `string` | no | `''` | Additional CSS classes |
| onChange | `((value: string) => void)` | no |  | Legacy change handler, kept for backwards compatibility. Deprecated: Use `onValueChange` instead. |

## RadioIndicator props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| checked | `boolean` | no | `false` | Whether the circle shows its dot. |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

Every row is pressed by an automated test, in a left-to-right and a right-to-left layout.

Follows the WAI-ARIA radio group pattern (https://www.w3.org/WAI/ARIA/apg/patterns/radio/).

| Key | What it does |
| --- | --- |
| Tab | Moves focus into the group at one option, and out of the group on the next press. |
| Arrow Right | Moves to the next option and chooses it. The opposite arrow in a right-to-left layout. |
| Arrow Left | Moves to the previous option and chooses it. The opposite arrow in a right-to-left layout. |
| End | Moves to the last option and chooses it. |
| Home | Moves to the first option and chooses it. |

Types from other packages: `ReactNode` (react).
