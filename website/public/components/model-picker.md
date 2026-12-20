# Model picker

A model selector for chat surfaces, with per-model descriptions and an optional effort row.

Generated from the rift-ds registry and prop JSDoc, version 1.57.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: ai
- Import: `import { ModelPicker } from 'rift-ds';`
- Deep import: `import { ModelPicker } from 'rift-ds/components/ModelPicker/ModelPicker';`
- Rendering: client component (declares 'use client')
- Size: 10.7 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/model-picker
- Schema: https://rift-ds.com/schema/components/model-picker.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## ModelPicker props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| models | `ModelPickerModel[]` | yes |  | The models on offer, in display order. |
| value | `string` | no |  | Selected model value for controlled use. Pair with `onValueChange`. |
| defaultValue | `string` | no |  | Initially selected model value for uncontrolled use. Defaults to the first model. |
| onValueChange | `((value: string) => void)` | no |  | Fires with the newly selected model's value. |
| placeholder | `string` | no | `'Choose a model'` | Text the trigger shows when no model is selected, and the trigger's accessible name when no `aria-label` is passed. Defaults to "Choose a model". |
| effort | `string` | no |  | Selected effort level for controlled use. Setting this (or `defaultEffort`) is what makes the effort row appear at all. |
| defaultEffort | `string` | no |  | Initially selected effort level for uncontrolled use. |
| onEffortChange | `((effort: string) => void)` | no |  | Fires with the newly selected effort value. |
| effortOptions | `ModelPickerEffortOption[]` | no | `[ { label: 'Low', value: 'low' }, { label: 'Medium', value: 'medium' }, { label: 'High', value: 'high' }, ]` | The effort levels on offer. Defaults to low, medium and high. |
| listLabel | `string` | no | `'Model'` | Accessible name of the model list in the open panel. |
| effortLabel | `string` | no | `'Effort'` | Heading of the effort row, which is also the accessible name of its radio group. |
| placement | `"top" \| "bottom"` | no | `'bottom'` | Which side of the trigger the panel opens on. In a composer pinned to the bottom of the screen, use `top`. |
| tooltip | `string \| false` | no |  | The trigger's hover and focus tooltip, saying what the pill does where it shows only a model's name. Defaults to the `placeholder` text; `false` drops it. |
| tooltipPosition | `"top" \| "bottom" \| "left" \| "right" \| "start" \| "end"` | no | `` the side opposite `placement` `` | Which side the tooltip opens on, away from the panel so the two never cover each other. |
| size | `"default" \| "compact"` | no | `'default'` | Trigger size, on the row-control scale: `default` is 40px, `compact` 32px, so it lines up with the fields and buttons beside it. |
| disabled | `boolean` | no | `false` | Whether the whole control is disabled. |
| className | `string` | no | `''` | Additional CSS classes |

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

### ModelPickerEffortOption

```ts
interface ModelPickerEffortOption {
  /** Display label, e.g. "Medium". */
  label: string;
  /** Stable identifier reported through `onEffortChange`. */
  value: string;
}
```

### ModelPickerModel

```ts
interface ModelPickerModel {
  /** Display name, e.g. "Fable 5". */
  label: string;
  /** Stable identifier reported through `onValueChange`. */
  value: string;
  /** One line on what the model is good at or how fast it is. */
  description?: string;
  /** Small trailing tag, e.g. "New". */
  badge?: string;
  /** Whether this model can be chosen. */
  disabled?: boolean;
}
```
