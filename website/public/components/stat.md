# Stat

Headline metrics with labels, trend deltas, an optional icon tile and caption, and a slot for a sparkline.

Generated from the rift-ds registry and prop JSDoc, version 1.43.2. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: data-display
- Import: `import { Stat } from 'rift-ds';`
- Deep import: `import { Stat } from 'rift-ds/components/Stat/Stat';`
- Rendering: server-renderable (no 'use client')
- Size: 1.8 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/stat
- Schema: https://rift-ds.com/schema/components/stat.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Stat props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| value | `ReactNode` | yes |  | The headline number, e.g. "~900%" or "3.8M" — or a node, such as an AnimatedNumber, for figures that move |
| label | `string` | yes |  | What the number measures |
| delta | `string` | no |  | Optional change annotation, e.g. "+42% vs last quarter" |
| trend | `"neutral" \| "up" \| "down"` | no | `'neutral'` | Direction of the delta: it draws the arrow, and colours the delta too unless `sentiment` says otherwise. |
| sentiment | `"positive" \| "neutral" \| "negative"` | no | `` the colour `trend` gives `` | Whether the change is good news, apart from which way it went: `positive`, `negative` or `neutral`. It sets the delta's colour and leaves the arrow to `trend`, so a figure where lower is better (a response time, a churn rate) shows a down arrow in the positive colour. Without it the colour follows `trend`: up is positive, down is negative. |
| deltaPlacement | `"auto" \| "inline" \| "stacked"` | no | `'stacked'` | Where the delta sits: stacked below the label, inline to the right of the value (bottom-aligned), or `auto`: inline while the stat has room and stacked once it is narrow, such as a KPI tile in a two-up phone grid. `auto` fills its parent's width and reads its own, so it restacks wherever it sits, whatever the viewport. Each tile decides for itself, so in a row whose figures differ much in length one delta can wrap while its neighbours sit inline; give every Stat in such a row `stacked` (or `inline`) and they all take one shape. |
| size | `"default" \| "large"` | no | `'default'` | Stat size |
| icon | `string \| ReactNode` | no |  | A decorative mark in a round tile above the value, naming what the metric is about: a Material Symbol name (string) or a node. |
| caption | `ReactNode` | no |  | A short note at the far end of the top row, in the caption face: the period the figure covers ("Last 30 days"), its source. |
| captionPlacement | `"head" \| "label"` | no | `'head'` | Where the caption sits: `head`, at the far end of the top row beside the icon, or `label`, a second line under the label. Defaults to `head`. |
| children | `ReactNode` | no |  | Shown after the value, label and delta, such as a Sparkline of the metric's recent history or an AvatarGroup of who it counts. |
| locale | `string` | no | `'en-US'` | The BCP 47 locale a number `value` is written in, such as `ar-EG`. Defaults to `en-US`. This component can render from a Server Component, so it takes the prop alone and reads no LocaleProvider. |
| loading | `boolean` | no | `false` | Holds a placeholder where the value goes, and one for the delta when a `delta` is passed, while the figure is being fetched. The label, icon and caption stay. |
| loadingLabel | `string` | no | `'Loading'` | Accessible name announced while `loading`. |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

Nothing here takes focus, so there are no keys. A test holds that.

Types from other packages: `ReactNode` (react).
