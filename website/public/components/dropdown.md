# Dropdown

Custom select dropdown with keyboard navigation, disabled options, and error states.

Generated from the rift-ds registry and prop JSDoc, version 1.65.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: forms
- Import: `import { Dropdown } from 'rift-ds';`
- Deep import: `import { Dropdown } from 'rift-ds/components/Dropdown/Dropdown';`
- Rendering: client component (declares 'use client')
- Size: 6.0 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/dropdown
- Schema: https://rift-ds.com/schema/components/dropdown.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Combobox](https://rift-ds.com/components/combobox.md) instead when the option list is long, searchable or server-backed.
- Use [Dropdown menu](https://rift-ds.com/components/dropdown-menu.md) instead when the options are actions, not a form value.
- Use [Radio button](https://rift-ds.com/components/radio-button.md) instead when the options are few enough to show all at once.
- Use [Rich dropdown](https://rift-ds.com/components/rich-dropdown.md) instead when the whole look of each choice is the point, such as a theme preset or a brand kit.
- Use [Inspector dropdown](https://rift-ds.com/components/inspector-dropdown.md) instead when the select is one labelled row of an inspector panel.

## Dropdown props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| label | `string` | no |  | Dropdown label text |
| placeholder | `string` | no | `'Select an option'` | Placeholder when no value selected |
| value | `string` | no |  | Currently selected value, controlled. Leave undefined to let the dropdown keep its own selection, seeded from `defaultValue`. |
| defaultValue | `string` | no |  | Selected value on first render when uncontrolled (`value` undefined). |
| multiple | `boolean` | no | `false` | Lets several options be chosen: each row leads with a checkbox, the list stays open while they are ticked, and the closed field names them all. Use `values`, `defaultValues` and `onValuesChange` in place of the single trio |
| values | `string[]` | no |  | With `multiple`, the chosen values, controlled |
| defaultValues | `string[]` | no |  | With `multiple`, the chosen values on first render when uncontrolled |
| onValuesChange | `((values: string[]) => void)` | no |  | With `multiple`, fires with every chosen value, in the options' order, as one is ticked or let go |
| options | `DropdownOption[]` | yes |  | Available options (flat list) |
| groups | `DropdownOptionGroup[]` | no |  | Optional grouped options — when provided, renders groups with labels and separators |
| size | `"default" \| "compact"` | no | `'default'` | Component size |
| disabled | `boolean` | no | `false` | Whether the dropdown is disabled |
| required | `boolean` | no | `false` | Whether the dropdown is required |
| error | `boolean` | no | `false` | Error state: marks the control invalid and, in the older form without `errorText`, recolours the helper text as the error message. |
| helperText | `string` | no |  | Helper text displayed below the control. With the older `error` flag and no `errorText`, it doubles as the error message. |
| errorText | `ReactNode` | no |  | The error message, shown under the control while the helper text keeps its place. Setting it marks the control invalid, so `error` is not needed alongside it; Field's spec owns the wiring. |
| onValueChange | `((value: string) => void)` | no |  | Called with the newly selected value |
| open | `boolean` | no |  | Whether the list is open, controlled. Leave undefined to let the dropdown open and close itself. |
| defaultOpen | `boolean` | no | `false` | Whether the list starts open when uncontrolled (`open` undefined). |
| onOpenChange | `((open: boolean) => void)` | no |  | Fires when the list opens or closes, with the new state. |
| className | `string` | no | `''` | Additional CSS classes |
| onChange | `((value: string) => void)` | no |  | Legacy change handler, kept for backwards compatibility. Deprecated: Use `onValueChange` instead. |
| ariaLabel | `string` | no |  | Legacy accessible-name prop. Deprecated: Pass the native `aria-label` attribute instead. |
| name | `string` | no |  | Form field name. When set, the selected option's `value` submits with an enclosing form through a hidden input, one for each when `multiple` (nothing while no value is set, nothing while disabled), as Combobox does. Also the fallback for the element id (`id \|\| name \|\| label`). |

## Keyboard

Every row is pressed by an automated test, in a left-to-right and a right-to-left layout.

Follows the WAI-ARIA combobox pattern (https://www.w3.org/WAI/ARIA/apg/patterns/combobox/).

| Key | What it does |
| --- | --- |
| Arrow Down | Opens the list of options. |
| Arrow Down | With the list open, moves to the next option. |
| Arrow Up | Moves to the previous option. |
| Escape | Closes the list and keeps focus on the field. |

## Types

### DropdownOption

```ts
interface DropdownOption {
  /** Display label */
  label: string;
  /** Option value */
  value: string;
  /**
   * CSS font-family stack to render this option's label in, so a typeface
   * can preview itself in a font picker. Applies to the option row and to
   * the closed trigger while the option is selected; omitted, the label
   * keeps the theme's own face.
   */
  font?: string;
  /**
   * Icon drawn before the label, in the option row and on the closed
   * trigger while the option is selected — Material Symbol name (string)
   * or custom element (ReactNode).
   */
  icon?: string | React.ReactNode;
  /**
   * The status this option stands for, when the choice itself is one
   * (Blocked, Ask first, Always allow). Its icon takes the status colour in
   * the list, and the closed trigger takes it while the option is selected.
   * The label still has to say the status: colour never carries it alone.
   */
  variant?: 'info' | 'positive' | 'warning' | 'error' | 'neutral';
  /** A second line under the label, in the option row only: an account number, a person's email. */
  description?: string;
  /**
   * Content at the end of the option row, before the chosen mark: a balance,
   * a count, a Badge. Shown in the row only, never on the closed trigger.
   */
  trailing?: React.ReactNode;
  /** Whether this option is disabled */
  disabled?: boolean;
  /** With `multiple`, an option that stands alone, such as "Every region": picking it lets the others go, picking another lets it go, and it comes back when the last one is let go */
  exclusive?: boolean;
}
```

### DropdownOptionGroup

```ts
interface DropdownOptionGroup {
  /** Group heading */
  label: string;
  /** Options within the group */
  options: DropdownOption[];
}
```

Types from other packages: `ReactNode` (react).
