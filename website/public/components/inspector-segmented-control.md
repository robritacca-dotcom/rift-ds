# Inspector segments

One-row choice for inspector panels, as native radios under a sliding pill. It fills its row: the label at one end, the choices at the other.

Generated from the rift-ds registry and prop JSDoc, version 1.44.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: inspector
- Import: `import { InspectorSegmentedControl } from 'rift-ds';`
- Deep import: `import { InspectorSegmentedControl } from 'rift-ds/components/Inspector/InspectorSegmentedControl';`
- Rendering: client component (declares 'use client')
- Size: 1.0 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/inspector-segmented-control
- Schema: https://rift-ds.com/schema/components/inspector-segmented-control.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Segmented control](https://rift-ds.com/components/segmented-control.md) instead when the choice sits on a page or in a form rather than in an inspector panel’s row.

## InspectorSegmentedControl props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| label | `string` | yes |  | The setting's name, drawn inside the bar on the left. Names the radiogroup. |
| options | `InspectorSegment[]` | yes |  | The choices, drawn left to right in the bar's end. |
| value | `string` | no |  | The selected value (controlled). Leave unset and use `defaultValue` for an uncontrolled set. |
| defaultValue | `string` | no |  | The starting selection for an uncontrolled set. |
| name | `string` | no |  | The radios' shared `name`, for native form submission. Generated when unset. |
| disabled | `boolean` | no | `false` | Takes the whole set out of use. |
| size | `"default" \| "compact"` | no | `'default'` | Component size, matching Button: `default` is 40px tall, `compact` 32px. |
| onValueChange | `((value: string) => void)` | no |  | Called with the newly chosen value. |
| className | `string` | no | `''` | Additional CSS classes, applied to the bar. |

## Keyboard

Native radio inputs: the browser moves between them with the arrow keys. Those keys belong to the platform, so no test of this library presses them.

## Types

### InspectorSegment

One choice in an InspectorSegmentedControl.

```ts
interface InspectorSegment {
  /** The value reported when this segment is chosen. */
  value: string;
  /** Visible text. */
  label: string;
  /** Takes this one choice out of the set. */
  disabled?: boolean;
}
```
