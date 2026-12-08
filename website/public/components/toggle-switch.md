# Toggle switch

Binary on/off toggle control with sliding thumb and check indicator, for settings that take effect immediately.

Generated from the rift-ds registry and prop JSDoc, version 1.48.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: forms
- Import: `import { ToggleSwitch } from 'rift-ds';`
- Deep import: `import { ToggleSwitch } from 'rift-ds/components/ToggleSwitch/ToggleSwitch';`
- Rendering: client component (declares 'use client')
- Size: 2.2 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/toggle-switch
- Schema: https://rift-ds.com/schema/components/toggle-switch.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Checkbox](https://rift-ds.com/components/checkbox.md) instead when the choice is submitted with the rest of a form.
- Use [Inspector toggle switch](https://rift-ds.com/components/inspector-toggle-switch.md) instead when the switch is one labelled row of an inspector panel, where the whole bar toggles.

## ToggleSwitch props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| checked | `boolean` | no |  | Whether the toggle is on, controlled. Leave undefined to let the switch keep its own state, seeded from `defaultChecked`. |
| defaultChecked | `boolean` | no | `false` | Whether the toggle starts on when uncontrolled (`checked` undefined). Defaults to false, as every checkable control does, so a switch left uncontrolled never turns a setting on by itself. |
| label | `string` | no | `'Toggle'` | Label text displayed next to the toggle |
| showLabel | `boolean` | no | `true` | Whether to show the label |
| helperText | `string` | no |  | Helper or error message rendered under the label text |
| error | `boolean` | no | `false` | Error state — recolours the helper text and marks the switch invalid |
| size | `"default" \| "compact"` | no | `'default'` | Component size |
| onCheckedChange | `((checked: boolean) => void)` | no |  | Called with the next checked state when toggled |
| className | `string` | no | `''` | Additional CSS classes |
| onChange | `((checked: boolean) => void)` | no |  | Legacy change handler, kept for backwards compatibility. Deprecated: Use `onCheckedChange` instead. |
| ariaLabel | `string` | no |  | Legacy accessible-name prop. Deprecated: Pass the native `aria-label` attribute instead. |
| name | `string` | no |  | Form field name. When set, the switch submits with an enclosing form through a hidden input: `value` while on, nothing while off or disabled, as a native checkbox does. |
| value | `string \| number \| readonly string[]` | no | `'on'` | The value submitted under `name` while on. Defaults to "on", the native checkbox's. |

## SwitchIndicator props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| checked | `boolean` | no | `false` | Whether the switch is on. |
| size | `"default" \| "compact"` | no | `'default'` | Track size: `default` is 42×24px, `compact` 34×20px. |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

Every row is pressed by an automated test, in a left-to-right and a right-to-left layout.

Follows the WAI-ARIA switch pattern (https://www.w3.org/WAI/ARIA/apg/patterns/switch/).

| Key | What it does |
| --- | --- |
| Space | Turns the switch on, or off when it is on. |

Types from other packages: `ComponentPropsWithoutRef` (react).
