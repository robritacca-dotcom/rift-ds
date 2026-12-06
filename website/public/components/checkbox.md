# Checkbox

Custom checkbox with check and indeterminate states, keyboard accessible with animated transitions.

Generated from the rift-ds registry and prop JSDoc, version 1.47.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: forms
- Import: `import { Checkbox } from 'rift-ds';`
- Deep import: `import { Checkbox } from 'rift-ds/components/Checkbox/Checkbox';`
- Rendering: client component (declares 'use client')
- Size: 1.8 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/checkbox
- Schema: https://rift-ds.com/schema/components/checkbox.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Radio button](https://rift-ds.com/components/radio-button.md) instead when only one option can be chosen.
- Use [Selection card](https://rift-ds.com/components/selection-card.md) instead when each choice deserves a large card with a description, such as a plan or an onboarding option.
- Use [Toggle switch](https://rift-ds.com/components/toggle-switch.md) instead when the setting takes effect the moment it is flipped.

## Checkbox props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| label | `string` | no |  | Label text |
| helperText | `string` | no |  | Helper text rendered under the label text. With the older `error` flag and no `errorText`, it doubles as the error message. |
| error | `boolean` | no | `false` | Error state: marks the checkbox invalid, draws its box in the error colour and, in the older form without `errorText`, recolours the helper text as the error message. |
| errorText | `ReactNode` | no |  | The error message, shown under the label while the helper text keeps its place. Setting it marks the checkbox invalid. |
| checked | `boolean` | no |  | Whether the checkbox is checked, controlled. Leave undefined to let the checkbox keep its own state, seeded from `defaultChecked`. |
| defaultChecked | `boolean` | no | `false` | Whether the checkbox starts checked when uncontrolled (`checked` undefined). |
| indeterminate | `boolean` | no | `false` | Whether the checkbox is in an indeterminate state |
| disabled | `boolean` | no | `false` | Whether the checkbox is disabled |
| size | `"default" \| "compact"` | no | `'default'` | Component size |
| onCheckedChange | `((checked: boolean) => void)` | no |  | Called with the next checked state when toggled |
| className | `string` | no | `''` | Additional CSS classes |
| onChange | `((checked: boolean) => void)` | no |  | Legacy change handler, kept for backwards compatibility. Deprecated: Use `onCheckedChange` instead. |
| ariaLabel | `string` | no |  | Legacy accessible-name prop. Deprecated: Pass the native `aria-label` attribute instead. |
| name | `string` | no |  | Form field name. When set, the checkbox submits with an enclosing form through a hidden input: `value` while checked, nothing while unchecked or disabled, as a native checkbox does. |
| value | `string` | no | `'on'` | The value submitted under `name` while checked. Defaults to "on", the native checkbox's. |

## CheckboxGroup props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| label | `string` | no |  | Group label |
| helperText | `string` | no |  | Helper text rendered below the group. With the older `error` flag and no `errorText`, it doubles as the error message. |
| error | `boolean` | no | `false` | Error state: marks the group invalid and, in the older form without `errorText`, recolours the helper text as the error message. |
| errorText | `ReactNode` | no |  | The error message, shown under the group while the helper text keeps its place. Setting it marks the group invalid; Field's spec owns the wiring. |
| required | `boolean` | no | `false` | Marks the group required and renders the required marker on its label |
| name | `string` | no |  | Form field name shared by every item. When set, each checked item submits its `value` under this name through a hidden input, so a form reads the selection as repeated entries, as a set of native checkboxes does; a disabled item submits nothing. |
| items | `{ label: string; value: string; disabled?: boolean \| undefined; }[]` | yes |  | Checkbox options |
| values | `string[]` | no |  | Currently selected values, controlled. Leave undefined to let the group keep its own selection, seeded from `defaultValues`. |
| defaultValues | `string[]` | no | `[]` | Selected values on first render when uncontrolled (`values` undefined). |
| direction | `"horizontal" \| "vertical"` | no | `'vertical'` | Layout direction |
| size | `"default" \| "compact"` | no | `'default'` | Component size |
| onValuesChange | `((values: string[]) => void)` | no |  | Called with the next selected values |
| className | `string` | no | `''` | Additional CSS classes |
| onChange | `((values: string[]) => void)` | no |  | Legacy change handler, kept for backwards compatibility. Deprecated: Use `onValuesChange` instead. |

## CheckboxIndicator props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| checked | `boolean` | no | `false` | Whether the box shows its check. |
| indeterminate | `boolean` | no | `false` | Whether the box shows the minus of an indeterminate state (ignored when `checked`). |
| size | `"default" \| "compact"` | no | `'default'` | Box size: `default` is 24px, `compact` 20px. |
| className | `string` | no | `''` | Additional CSS classes |

## CheckIcon props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| className | `string` | no | `'ds-checkbox__icon'` | Additional CSS classes; the default is the checkbox icon's, which sizes and colours it. |

## MinusIcon props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| className | `string` | no | `'ds-checkbox__icon'` | Additional CSS classes; the default is the checkbox icon's, which sizes and colours it. |

## Keyboard

Every row is pressed by an automated test, in a left-to-right and a right-to-left layout.

Follows the WAI-ARIA checkbox pattern (https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/).

| Key | What it does |
| --- | --- |
| Space | Ticks the box, or clears it when it is ticked. |

Types from other packages: `ReactNode` (react).
