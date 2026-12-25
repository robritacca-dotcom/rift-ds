# Legend tile

The labelled value tile under a chart: a series dot, the series name, and its reading, on a soft neutral fill.

Generated from the rift-ds registry and prop JSDoc, version 1.65.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: charts
- Import: `import { LegendTile } from 'rift-ds';`
- Deep import: `import { LegendTile } from 'rift-ds/components/LegendTile/LegendTile';`
- Rendering: server-renderable (no 'use client')
- Size: 0.9 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/legend-tile
- Schema: https://rift-ds.com/schema/components/legend-tile.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## LegendTile props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| label | `string` | yes |  | The series name shown above the value. Truncates with an ellipsis rather than wrapping. |
| value | `string \| number` | yes |  | The reading for this series. A number is written in `locale`; pass a string when the value carries its own formatting or a unit. |
| swatch | `string` | no |  | Any CSS colour for the series dot — consumers typically pass a chart palette token, e.g. `var(--color-chart-series-1)`. When omitted, no dot renders. |
| locale | `string` | no | `'en-US'` | The BCP 47 locale a number `value` is written in, such as `de-DE`. Defaults to `en-US`. LegendTile can render from a Server Component, so it takes the prop alone and reads no LocaleProvider. |
| loading | `boolean` | no | `false` | Holds a placeholder where the value goes while the reading is being fetched. The label and its dot stay. |
| loadingLabel | `string` | no | `'Loading'` | Accessible name announced while `loading`. |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

Nothing here takes focus, so there are no keys. A test holds that.
