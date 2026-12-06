# Treemap

Nested rectangles sized by value for part-to-whole breakdowns.

Generated from the rift-ds registry and prop JSDoc, version 1.47.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: charts
- Import: `import { Treemap } from 'rift-ds/charts'; // needs the optional recharts peer`
- Deep import: `import { Treemap } from 'rift-ds/components/Chart/Treemap';`
- Rendering: client component (declares 'use client')
- Size: 3.7 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/treemap
- Schema: https://rift-ds.com/schema/components/treemap.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Pie chart](https://rift-ds.com/components/pie-chart.md) instead when a few parts make up one whole.

## Treemap props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| locale | `string` | no |  | The BCP 47 locale the values, tooltips and value axis are written in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`. |
| data | `TreemapDataItem[]` | yes |  | Hierarchical data — each item needs `name` and `size` (or `children`) |
| dataKey | `string` | no | `'size'` | Key used for sizing rectangles |
| title | `string` | no |  | Chart title, in the shared chart header; it also names the figure. Note: this replaces the native `title` tooltip attribute, which the chart does not expose. |
| subtitle | `string` | no |  | Description text below the title |
| summaryItems | `ChartSummaryItem[]` | no |  | Summary stats displayed in the header |
| height | `number` | no | `350` | Chart area height in pixels |
| bare | `boolean` | no | `false` | Strip the card chrome (border, padding, fill) when the chart sits inside another panel that supplies the surface |
| sizeLabel | `string` | no | `'Size'` | The tooltip's name for a tile's value. Defaults to "Size". |
| loading | `boolean` | no | `false` | Holds the chart's placeholder, the outline of this chart type, in place of the chart while its data is still being fetched. Before its first draw the chart shows the same placeholder by itself, so this is only for a wait the host knows about. |
| loadingLabel | `string` | no | `'Loading chart'` | Accessible name announced while `loading`. |
| className | `string` | no | `''` | Additional CSS classes on the wrapper |

## Keyboard

Nothing here takes focus, so there are no keys. A test holds that.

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

### TreemapDataItem

```ts
interface TreemapDataItem {
  /** Display name for the node */
  name: string;
  /** Numeric size — determines rectangle area */
  size: number;
  /** Optional fill colour */
  color?: string;
  /** Nested children for hierarchical data */
  children?: TreemapDataItem[];
  [key: string]: unknown;
}
```
