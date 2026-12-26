# Meter

Level indicator for a known quantity, with a status-coloured fill, or cut into shares of a whole, and an optional value readout.

Generated from the rift-ds registry and prop JSDoc, version 1.67.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: feedback
- Import: `import { Meter } from 'rift-ds';`
- Deep import: `import { Meter } from 'rift-ds/components/Meter/Meter';`
- Rendering: server-renderable (no 'use client')
- Size: 1.0 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/meter
- Schema: https://rift-ds.com/schema/components/meter.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Progress bar](https://rift-ds.com/components/progress-bar.md) instead when the bar shows a task moving towards done.

## Meter props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| value | `number` | no | `0` | Current level |
| min | `number` | no | `0` | Lower bound of the range |
| max | `number` | no | `100` | Upper bound of the range |
| label | `string` | no |  | Visible label naming what is measured, doubling as the meter's accessible name. A native `aria-label` takes precedence, and with neither the meter is announced as "Level". |
| showValue | `boolean` | no | `false` | Shows the value readout on the trailing edge of the label row |
| valueText | `string` | no |  | Readout override — replaces the default percentage, spoken via aria-valuetext |
| variant | `"error" \| "info" \| "positive" \| "warning" \| "neutral"` | no | `'info'` | Status role colouring the fill |
| parts | `MeterPart[]` | no |  | Cuts the bar into shares of a whole, in order, in place of one `value`: paid, due and late, or billed and unbilled. `max` is the whole, and the sum of the parts when omitted; a smaller sum leaves the rest of the bar empty, so several meters on one `max` compare. `variant` does not apply. Colour never names a share on its own: put a LegendTile or a key by it. |
| size | `"default" \| "compact"` | no | `'default'` | Component size (bar height) |
| locale | `string` | no | `'en-US'` | The BCP 47 locale the default percentage readout is written in, such as `ar-EG`. Defaults to `en-US`. This component can render from a Server Component, so it takes the prop alone and reads no LocaleProvider. |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

Nothing here takes focus, so there are no keys. A test holds that.

## Types

### MeterPart

One share of a Meter drawn in `parts`.

```ts
interface MeterPart {
  /** What the share is. Spoken with its figure. */
  label: string;
  /** Its size, in the meter's own unit. */
  value: number;
  /** Its figure as text, such as `$1,200`. The value itself by default. */
  valueText?: string;
  /** Any CSS colour. The chart series in order by default. */
  color?: string;
}
```
