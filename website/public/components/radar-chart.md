# Radar chart

Multi-axis comparison of series across categories on a radial grid.

Generated from the rift-ds registry and prop JSDoc, version 1.42.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: charts
- Import: `import { RadarChart } from 'rift-ds/charts'; // needs the optional recharts peer`
- Deep import: `import { RadarChart } from 'rift-ds/components/Chart/RadarChart';`
- Rendering: client component (declares 'use client')
- Size: 3.5 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/radar-chart
- Schema: https://rift-ds.com/schema/components/radar-chart.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## RadarChart props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| locale | `string` | no |  | The BCP 47 locale the values, tooltips and value axis are written in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`. |
| data | `Record<string, unknown>[]` | yes |  | Array of data objects — each should have a category key and one or more value keys |
| categoryKey | `string` | no | `'subject'` | Key in data for the category labels on each axis |
| series | `RadarSeriesConfig[]` | yes |  | One or more radar series to render |
| title | `string` | no |  | Chart title, in the shared chart header; it also names the figure. Note: this replaces the native `title` tooltip attribute, which the chart does not expose. |
| subtitle | `string` | no |  | Description text below the title |
| summaryItems | `ChartSummaryItem[]` | no |  | Summary stats displayed in the header |
| height | `number` | no | `350` | Chart area height in pixels |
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

### RadarSeriesConfig

```ts
interface RadarSeriesConfig {
  /** Key in data for this series */
  dataKey: string;
  /** Display name (shown in tooltip and legend) */
  label: string;
  /** Fill / stroke colour — CSS value */
  color?: string;
  /** Fill opacity (0–1) */
  fillOpacity?: number;
}
```

Types from other packages: `Record` (typescript).
