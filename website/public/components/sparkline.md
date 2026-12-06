# Sparkline

Inline trend line for stats and table cells, drawn without axes or chrome.

Generated from the rift-ds registry and prop JSDoc, version 1.47.1. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: charts
- Import: `import { Sparkline } from 'rift-ds';`
- Deep import: `import { Sparkline } from 'rift-ds/components/Sparkline/Sparkline';`
- Rendering: server-renderable (no 'use client')
- Size: 1.0 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/sparkline
- Schema: https://rift-ds.com/schema/components/sparkline.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Line chart](https://rift-ds.com/components/line-chart.md) instead when the reader needs axes, a legend or the values.

## Sparkline props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| data | `number[]` | yes |  | The series to plot, in order. Values are normalised into the viewBox. |
| variant | `"area" \| "line"` | no | `'line'` | Rendering treatment — a bare line, or a line with a soft fill underneath. |
| tone | `"error" \| "positive" \| "neutral" \| "accent" \| "negative"` | no | `'accent'` | Colour role for the line and end dot. `accent` follows the chart palette's lead colour; `positive`/`error` map to the trend pair (up and down), named like the status roles Gauge and the status components use; `neutral` recedes to secondary text. `negative` is the legacy name for `error`. |
| showDot | `boolean` | no | `true` | Marks the final point with a small dot. |
| strokeWidth | `number` | no | `2` | Line thickness in viewBox units — an SVG geometry attribute, not a token. |
| width | `number` | no | `120` | ViewBox width. Also the default rendered width; the SVG scales to its container when sized externally via CSS. Intentionally shadows the native SVG `width` attribute, which it sets. |
| height | `number` | no | `32` | ViewBox height. Also the default rendered height; the SVG scales to its container when sized externally via CSS. Intentionally shadows the native SVG `height` attribute, which it sets. |
| label | `string` | no |  | Accessible description of the trend, e.g. "Revenue, trending up". When omitted the SVG is decorative and hidden from assistive technology. |
| loading | `boolean` | no | `false` | Draws a quiet placeholder line, pulsing, in place of the trend while its data is being fetched. `data` is ignored meanwhile. |
| loadingLabel | `string` | no | `'Loading'` | Accessible name announced while `loading`. |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

Nothing here takes focus, so there are no keys. A test holds that.
