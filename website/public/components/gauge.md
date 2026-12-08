# Gauge

A radial dial for a single bounded reading, recoloured through the status roles as it crosses thresholds.

Generated from the rift-ds registry and prop JSDoc, version 1.48.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: charts
- Import: `import { Gauge } from 'rift-ds';`
- Deep import: `import { Gauge } from 'rift-ds/components/Gauge/Gauge';`
- Rendering: server-renderable (no 'use client')
- Size: 3.5 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/gauge
- Schema: https://rift-ds.com/schema/components/gauge.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Radial chart](https://rift-ds.com/components/radial-chart.md) instead when several completion rings sit together.

## Gauge props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| value | `number` | yes |  | Current reading. Clamped into the `min`–`max` range for drawing. |
| min | `number` | no | `0` | Lower bound of the dial. |
| max | `number` | no | `100` | Upper bound of the dial. |
| tone | `"error" \| "positive" \| "warning" \| "neutral" \| "accent"` | no | `'accent'` | Colour role for the value arc. `accent` (the default) follows the chart palette's lead colour. Ignored while a threshold matches — thresholds exist so the dial recolours itself as the reading crosses them. |
| thresholds | `GaugeThreshold[]` | no |  | Colour switch points, e.g. warning at 70 and error at 90. The highest threshold at or below the current reading wins; below them all, the `tone` prop applies. |
| showValue | `boolean` | no | `true` | Shows the reading in the centre of the dial. |
| formatValue | `((value: number) => string)` | no |  | Formats the centre reading — for units, precision, or locale. |
| label | `string` | no |  | What the reading measures, shown as a caption under it and used as the accessible name, e.g. "CPU usage". |
| title | `string` | no |  | Chart title, in the shared chart header. Note: this shadows the native `title` tooltip attribute, which Gauge does not expose. |
| subtitle | `string` | no |  | Description text below the title. |
| bare | `boolean` | no | `false` | Strip the card chrome (border, padding, fill) when the chart sits inside another panel that supplies the surface |
| size | `number` | no | `120` | Rendered dial diameter in pixels. The arc geometry scales with it. |
| strokeWidth | `number` | no | `12` | Arc thickness in pixels. |
| locale | `string` | no | `'en-US'` | The BCP 47 locale the value is written in when no `formatValue` is given, such as `ar-EG`. Defaults to `en-US`. This component can render from a Server Component, so it takes the prop alone and reads no LocaleProvider. |
| loading | `boolean` | no | `false` | Draws the empty dial, pulsing, with a placeholder where the reading goes, while the value is being fetched. The label stays. |
| loadingLabel | `string` | no | `'Loading'` | Accessible name announced while `loading`. |
| error | `string` | no |  | A failed load's message. It replaces the drawing with an error state, announced, with a Try again button when `onRetry` is given. |
| onRetry | `(() => void)` | no |  | Called by the error state's Try again button. Without it the error shows with no button. |
| stateLabels | `Partial<ChartStateLabels>` | no |  | The words of the empty and failed states, merged over their English defaults: the empty title and line, a failed load's title and its retry button. |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

Nothing here takes focus, so there are no keys. A test holds that.

## Types

### ChartStateLabels

The words of a chart's empty and failed states, merged over their English defaults.

```ts
type ChartStateLabels = {
  /** The headline when there is nothing to draw. */
  emptyTitle: string;
  /** The line under it; empty by default, since only the host knows what fills the chart. */
  emptyDescription: string;
  /** The headline of a failed load; the host's `error` message reads under it. */
  errorTitle: string;
  /** The retry button's label, shown when the host passes `onRetry`. */
  retry: string;
};
```

### GaugeThreshold

One colour switch point: at or above `value`, the dial takes `tone`.

```ts
interface GaugeThreshold {
  /** Reading at which this tone takes over. */
  value: number;
  /** Tone applied from this reading upward. */
  tone: 'accent' | 'positive' | 'warning' | 'error' | 'neutral';
}
```

Types from other packages: `Partial` (typescript).
