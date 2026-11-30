# Funnel chart

Ordered funnel stages as centred trapezoid bands, each sized by its share of the first stage.

Generated from the rift-ds registry and prop JSDoc, version 1.43.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: charts
- Import: `import { FunnelChart } from 'rift-ds/charts'; // needs the optional recharts peer`
- Deep import: `import { FunnelChart } from 'rift-ds/components/FunnelChart/FunnelChart';`
- Rendering: client component (declares 'use client')
- Size: 3.0 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/funnel-chart
- Schema: https://rift-ds.com/schema/components/funnel-chart.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## FunnelChart props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| locale | `string` | no |  | The BCP 47 locale the values, tooltips and value axis are written in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`. |
| data | `FunnelStage[]` | yes |  | Ordered stages, first stage widest. Each later stage's width is its share of the first. |
| title | `string` | no |  | Chart title, in the shared chart header. Note: this shadows the native `title` tooltip attribute, which FunnelChart does not expose. |
| subtitle | `string` | no |  | Description text below the title. |
| bare | `boolean` | no | `false` | Strip the card chrome (border, padding, fill) when the chart sits inside another panel that supplies the surface |
| height | `number` | no | `190` | Chart area height in pixels. |
| showLabels | `boolean` | no | `true` | Shows each stage's name beside its band. Turn off when a legend under the chart already carries the names. |
| summaryLabel | `((data: FunnelStage[]) => string)` | no |  | The chart's accessible name, summarising every stage, given `data` when it holds at least one stage. Defaults to "Funnel: " then each stage's label and reading (its `displayValue`, else the value in the reader's locale), comma-separated, e.g. "Funnel: Visits 12,400, Sign-ups 3,100". |
| emptyLabel | `string` | no | `'Funnel, no data'` | The chart's accessible name when `data` is empty. Defaults to "Funnel, no data". |
| minStageShare | `number` | no |  | Floor percentage from the stepped-bar rendering this chart used to have. Deprecated: The funnel now draws true trapezoids sized by value, so a height floor no longer applies; the prop is ignored. |
| loading | `boolean` | no | `false` | Holds the chart's placeholder, the outline of this chart type, in place of the chart while its data is still being fetched. Before its first draw the chart shows the same placeholder by itself, so this is only for a wait the host knows about. |
| loadingLabel | `string` | no | `'Loading chart'` | Accessible name announced while `loading`. |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

The chart takes focus and the arrow keys step through its data points, which is the charting engine’s own keyboard layer. Those keys belong to the platform, so no test of this library presses them.

## Types

### FunnelStage

One stage of the funnel, ordered widest first.

```ts
interface FunnelStage {
  /** Stage name, shown beside the stage and read into the chart's accessible label. */
  label: string;
  /** Raw count for the stage — drives the stage's width as a share of the first stage. */
  value: number;
  /**
   * Preformatted value ("96.4K") for the tooltip and the accessible label.
   * Falls back to the raw `value`, locale-formatted.
   */
  displayValue?: string;
}
```
