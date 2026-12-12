# Contribution graph

A year of activity, one cell per day.

Generated from the rift-ds registry and prop JSDoc, version 1.49.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: charts
- Import: `import { ContributionGraph } from 'rift-ds';`
- Deep import: `import { ContributionGraph } from 'rift-ds/components/ContributionGraph/ContributionGraph';`
- Rendering: server-renderable (no 'use client')
- Size: 4.0 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/contribution-graph
- Schema: https://rift-ds.com/schema/components/contribution-graph.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## ContributionGraph props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| days | `ContributionDay[]` | yes |  | One entry per day. Each is drawn on its own weekday's row, so a day left out is an empty cell. |
| title | `string` | no |  | Chart title, in the shared chart header. Note: this replaces the native `title` tooltip attribute, which the graph does not expose. |
| subtitle | `string` | no |  | Description text below the title. |
| bare | `boolean` | no | `false` | Strip the card chrome (border, padding, fill) when the chart sits inside another panel that supplies the surface |
| caption | `string` | no |  | Summary line shown under the grid, e.g. "496 contributions in the last year" |
| fill | `boolean` | no | `true` | Whether the week columns stretch to fill the graph's width. Defaults to `true`. Set `false` to keep every column at the base cell size, so a short run of weeks draws small squares at the start of its box instead of large ones. |
| showMonthLabels | `boolean` | no | `true` | Show month labels above the grid |
| showLegend | `boolean` | no | `true` | Show the Less → More legend under the grid |
| gridLabel | `string` | no |  | Accessible name for the grid of day cells, which renders as one image. Falls back to `caption`, then to "Contribution activity". |
| lessLabel | `string` | no | `'Less'` | The legend's low-end word. Defaults to "Less". |
| moreLabel | `string` | no | `'More'` | The legend's high-end word. Defaults to "More". |
| locale | `string` | no | `'en-US'` | The BCP 47 locale the dates are written in: the default month labels above the grid ("Jan" to "Dec" in `en-US`) and the date in each cell's default tooltip ("Jul 8, 2026"), and the weekday each column starts on. Defaults to `en-US`. |
| weekStartsOn | `Weekday` | no |  | The weekday each column starts on, 0 (Sunday) to 6 (Saturday). Defaults to the first day of the week in `locale`: Sunday in `en-US`, Monday in `de-DE`. |
| monthLabels | `string[]` | no |  | The month labels above the grid: twelve entries, January first. Defaults to the short month names in `locale` ("Jan" to "Dec" in `en-US`); a list of any other length falls back to the default. |
| cellLabel | `((count: number, date: Date) => string)` | no |  | A day cell's tooltip, given its count and date. Defaults to "No contributions", "1 contribution" or "N contributions", then "on" and the date in `locale`'s short form (e.g. "Jul 8, 2026"). |
| className | `string` | no | `''` | Additional CSS classes |
| loading | `boolean` | no | `false` | Draws the grid with every day empty, pulsing, while the activity is being fetched: the weeks `days` covers, or half a year when it is empty. |
| loadingLabel | `string` | no | `'Loading'` | Accessible name announced while `loading`. |
| error | `string` | no |  | A failed load's message. It replaces the drawing with an error state, announced, with a Try again button when `onRetry` is given. |
| onRetry | `(() => void)` | no |  | Called by the error state's Try again button. Without it the error shows with no button. |
| emptyState | `ReactNode` | no |  | What to render when there is nothing to draw, in place of the built-in empty state. |
| stateLabels | `Partial<ChartStateLabels>` | no |  | The words of the empty and failed states, merged over their English defaults: the empty title and line, a failed load's title and its retry button. |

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

### ContributionDay

```ts
interface ContributionDay {
  /** ISO date string, e.g. "2026-07-08" */
  date: string;
  /** Number of contributions on this day */
  count: number;
  /** Intensity level 0 (none) to 4 (most) — drives the cell colour */
  level: 0 | 1 | 2 | 3 | 4;
}
```

### Weekday

A day of the week as `Date.getDay()` numbers it: 0 is Sunday, 6 is Saturday.

```ts
type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
```

Types from other packages: `Date` (typescript), `Partial` (typescript), `ReactNode` (react).
