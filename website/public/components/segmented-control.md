# Segmented control

Pill-style toggle between related views with keyboard navigation and icon support.

Generated from the rift-ds registry and prop JSDoc, version 1.49.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: actions
- Import: `import { SegmentedControl } from 'rift-ds';`
- Deep import: `import { SegmentedControl } from 'rift-ds/components/SegmentedControl/SegmentedControl';`
- Rendering: client component (declares 'use client')
- Size: 7.1 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/segmented-control
- Schema: https://rift-ds.com/schema/components/segmented-control.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Inspector segments](https://rift-ds.com/components/inspector-segmented-control.md) instead when the choice is one labelled row of an inspector panel, where it fills the row.
- Use [Tabs](https://rift-ds.com/components/tabs.md) instead when the options are distinct content sections with their own panels.
- Use [Toggle group](https://rift-ds.com/components/toggle-group.md) instead when several options can be on at once, or the buttons toggle settings such as text formatting.

## SegmentedControl props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| segments | `Segment[]` | yes |  | Array of segments |
| value | `string` | no |  | Value of the active segment, for a controlled control. Leave it undefined to let the component keep its own selection, seeded from `defaultValue`. |
| defaultValue | `string` | no |  | Value of the segment active on first render when the control is uncontrolled. Falls back to the first enabled segment. |
| onValueChange | `((value: string) => void)` | no |  | Called with the value of the segment the user selects |
| activeSegment | `string` | no |  | Legacy name for `value`. Deprecated: Use `value` instead. |
| onSegmentChange | `((value: string) => void)` | no |  | Legacy change callback; fires alongside `onValueChange`. Deprecated: Use `onValueChange` instead. |
| size | `"default" \| "compact"` | no | `'default'` | Component size |
| tone | `"default" \| "neutral"` | no |  | Colour of the active segment: `default` takes the action colour, `neutral` fills it grey, for a set whose selection should not carry the action colour's weight. |
| variant | `"neutral" \| "primary"` | no |  | Legacy name for `tone`, from before colour moved onto its own prop: `primary` is `tone="default"`. Deprecated: Use `tone` instead. |
| fullWidth | `boolean` | no | `false` | Full width — segments fill container |
| collapse | `boolean` | no | `false` | Shed parts rather than overflow when the container is too narrow for the strip. The control measures its own natural widths and drops to labels alone, then to icons alone, in that order — the label carries the meaning, so the icon goes first. It only falls to icons when every segment has one, and hidden labels stay in the accessibility tree, so nothing loses its name. Off by default; the control overflows as before. |
| showLabels | `boolean` | no | `true` | Show each segment's label beside its icon. Set it to `false` for an icon-only strip: each label becomes its segment's tooltip on hover and keyboard focus and stays the segment's name in the accessibility tree, and a segment without an icon keeps its label on screen. Defaults to `true`. |
| ariaLabel | `string` | no |  | Legacy accessible-name prop for the strip. Deprecated: Pass the native `aria-label` attribute instead. |
| cycle | `boolean` | no | `false` | Draw one circle in place of the strip, for a seat with room for a single control (a collapsed rail's foot, a condensed header's actions): it shows the current segment's glyph (a segment without an icon shows its label's first character), each press steps to the next enabled segment, round again, and the current label is its tooltip. Its accessible name comes from `cycleLabel`. ThemeToggle's `cycle` is this form. |
| cycleLabel | `((current: string, next: string) => string)` | no |  | The cycle circle's accessible name, from the current segment's label and the next one's. Default: the control's `aria-label`, then both, as in "View: List. Switch to Grid". |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

Every row is pressed by an automated test, in a left-to-right and a right-to-left layout.

Follows the WAI-ARIA tabs pattern (https://www.w3.org/WAI/ARIA/apg/patterns/tabs/).

| Key | What it does |
| --- | --- |
| Tab | Moves focus into the list at the selected tab, and out of the list on the next press. |
| Arrow Right | Moves to the next tab and selects it. The opposite arrow in a right-to-left layout. |
| Arrow Left | Moves to the previous tab and selects it. The opposite arrow in a right-to-left layout. |
| End | Moves to the last tab and selects it. |
| Home | Moves to the first tab and selects it. |

## Types

### Segment

```ts
interface Segment {
  /** Unique value for this segment */
  value: string;
  /** Display label */
  label: string;
  /** Optional icon — Material Symbol name (string) or custom element (ReactNode) */
  icon?: string | React.ReactNode;
  /** Whether disabled */
  disabled?: boolean;
  /**
   * A status the choice itself means. When this segment is selected, the pill
   * takes that status's colours (`--color-status-*`) in place of the action
   * colour, for a set whose options are statuses (Present, Late, Absent).
   * Idle segments, hover and the focus ring are unchanged.
   */
  status?: SegmentStatus;
  /** The id of the `role="tabpanel"` element this segment shows, written as its `aria-controls`. The consumer renders the panels. */
  panelId?: string;
}
```

### SegmentStatus

The status roles a segment can mean (see `Segment.status`).

```ts
type SegmentStatus = 'positive' | 'warning' | 'error' | 'info';
```

Types from other packages: `ReactNode` (react).
