# Radial chart

Concentric progress rings for completion and KPI readouts.

Generated from the rift-ds registry and prop JSDoc, version 1.47.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: charts
- Import: `import { RadialChart } from 'rift-ds/charts'; // needs the optional recharts peer`
- Deep import: `import { RadialChart } from 'rift-ds/components/Chart/RadialChart';`
- Rendering: client component (declares 'use client')
- Size: 3.2 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/radial-chart
- Schema: https://rift-ds.com/schema/components/radial-chart.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Gauge](https://rift-ds.com/components/gauge.md) instead when one bounded reading is coloured by the thresholds it crosses.

## RadialChart props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| locale | `string` | no |  | The BCP 47 locale the values, tooltips and value axis are written in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`. |
| data | `RadialDataItem[]` | yes |  | Array of data items — each renders as a concentric ring |
| maxValue | `number` | no | `100` | Maximum value for the radial scale (100 = percentage) |
| title | `string` | no |  | Chart title, in the shared chart header; it also names the figure. Note: this replaces the native `title` tooltip attribute, which the chart does not expose. |
| subtitle | `string` | no |  | Description text below the title |
| summaryItems | `ChartSummaryItem[]` | no |  | Summary stats displayed in the header |
| height | `number` | no | `350` | Chart area height in pixels |
| innerRadius | `number` | no | `40` | Inner radius of the innermost ring |
| outerRadius | `number` | no | `140` | Outer radius of the outermost ring |
| showLegend | `boolean` | no | `true` | Show legend |
| centerLabel | `string` | no |  | Headline printed in the donut hole, e.g. "46%"; pairs best with showLegend false, since the legend shifts the rings above centre |
| centerSublabel | `string` | no |  | Small caption under the centre headline |
| bare | `boolean` | no | `false` | Strip the card chrome (border, padding, fill) when the chart sits inside another panel that supplies the surface |
| loading | `boolean` | no | `false` | Holds the chart's placeholder, the outline of this chart type, in place of the chart while its data is still being fetched. Before its first draw the chart shows the same placeholder by itself, so this is only for a wait the host knows about. |
| loadingLabel | `string` | no | `'Loading chart'` | Accessible name announced while `loading`. |
| className | `string` | no | `''` | Additional CSS classes on the wrapper |

## Keyboard

The chart takes focus and the arrow keys step through its data points, which is the charting engine’s own keyboard layer. Those keys belong to the platform, so no test of this library presses them.

## Types

### ChartSummaryItem

```ts
interface ChartSummaryItem {
  /** Label shown above the value */
  label: string;
  /** Formatted value to display */
  value: string | number;
}
```

### RadialDataItem

```ts
interface RadialDataItem {
  /** Display name */
  name: string;
  /** Numeric value */
  value: number;
  /** Ring fill colour */
  color?: string;
}
```
