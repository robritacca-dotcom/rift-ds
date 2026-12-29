# Bar chart

Bars for comparing values across categories or time, in columns or in rows, with summary stats and tooltips.

Generated from the rift-ds registry and prop JSDoc, version 1.71.1. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: charts
- Import: `import { BarChart } from 'rift-ds/charts'; // needs the optional recharts peer`
- Deep import: `import { BarChart } from 'rift-ds/components/Chart/BarChart';`
- Rendering: client component (declares 'use client')
- Size: 6.4 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/bar-chart
- Schema: https://rift-ds.com/schema/components/bar-chart.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Stacked bar chart](https://rift-ds.com/components/stacked-bar-chart.md) instead when each bar splits into the parts of its total, or each label compares two or more bars side by side.

## BarChart props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| locale | `string` | no |  | The BCP 47 locale the values, tooltips and value axis are written in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`. |
| data | `Record<string, unknown>[]` | yes |  | Array of data objects |
| xKey | `string` | no | `'label'` | Key in data for x-axis values |
| yKey | `string` | no | `'value'` | Key in data for y-axis values |
| dataLabel | `string` | no | `'Value'` | Display name for the data series (shown in tooltip) |
| title | `string` | no |  | Chart title, in the shared chart header; it also names the figure. Note: this replaces the native `title` tooltip attribute, which the chart does not expose. |
| subtitle | `string` | no |  | Description text below the title |
| summaryItems | `ChartSummaryItem[]` | no |  | Summary stats displayed in the header |
| barColor | `string` | no |  | Bar fill colour — CSS value or token reference |
| height | `number` | no | `350` | Chart area height in pixels |
| markers | `ChartMarker[]` | no |  | Marks points on the category axis with a dashed line across the plot and a few words over it: where today falls in a schedule, when a term renews. `at` is one of the `xKey` values; one that is not in the data draws nothing. |
| yAxisFormatter | `((value: number) => string)` | no |  | Y-axis tick formatter, such as a currency or a percent. Defaults to a short number in the chart's locale. |
| valueFormatter | `((value: number) => string)` | no |  | Writes a value in the tooltip, such as a currency or a percent. Defaults to the full number in the chart's locale. |
| orientation | `"horizontal" \| "vertical"` | no | `'vertical'` | Which way the bars run. `horizontal` lays each category on a row of its own with its name in full beside it: use it for a ranking of long names, which columns on a narrow chart would thin out. |
| bare | `boolean` | no | `false` | Strip the card chrome (border, padding, fill) when the chart sits inside another panel that supplies the surface |
| onActiveChange | `ChartActiveHandler` | no |  | Called when the active point changes: with the row of `data` under the pointer or the keyboard cursor and its index, and with `null, null` once neither is on the plot. For a headline figure that follows the cursor. |
| loading | `boolean` | no | `false` | Holds the chart's placeholder, the outline of this chart type, in place of the chart while its data is still being fetched. Before its first draw the chart shows the same placeholder by itself, so this is only for a wait the host knows about. |
| loadingLabel | `string` | no | `'Loading chart'` | Accessible name announced while `loading`. |
| error | `string` | no |  | A failed load's message. It replaces the drawing with an error state, announced, with a Try again button when `onRetry` is given. |
| onRetry | `(() => void)` | no |  | Called by the error state's Try again button. Without it the error shows with no button. |
| emptyState | `ReactNode` | no |  | What to render when there is nothing to draw, in place of the built-in empty state. |
| stateLabels | `Partial<ChartStateLabels>` | no |  | The words of the empty and failed states, merged over their English defaults: the empty title and line, a failed load's title and its retry button. |
| drawingLabel | `string` | no |  | The accessible name of the drawing, the tab stop whose arrow keys step through the data. Defaults to `title`, else "Chart". |
| className | `string` | no | `''` | Additional CSS classes on the wrapper |

## Keyboard

The chart takes focus and the arrow keys step through its data points, which is the charting engine’s own keyboard layer. Those keys belong to the platform, so no test of this library presses them.

## Types

### ChartActiveHandler

The `onActiveChange` callback of the charts drawn from one `data` array
over a shared x-axis (Area, Line, Bar, StackedBar, Combo): the active row
of `data` and its index, or `null, null` when no point is active.

```ts
type ChartActiveHandler = (
  datum: Record<string, unknown> | null,
  index: number | null,
) => void;
```

### ChartMarker

A point on a chart's category axis worth pointing at: where today falls in a schedule, when a term renews.

```ts
interface ChartMarker {
  /** The category it sits on: one of the chart's `xKey` values, as the data spells it. One that is not in the data draws nothing. */
  at: string | number;
  /** A few words over the line: "Today". Left out, the line stands alone. */
  label?: string;
}
```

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

### ChartSummaryItem

```ts
interface ChartSummaryItem {
  /** Label shown above the value */
  label: string;
  /** Formatted value to display */
  value: string | number;
}
```

Types from other packages: `Partial` (typescript), `ReactNode` (react), `Record` (typescript).
