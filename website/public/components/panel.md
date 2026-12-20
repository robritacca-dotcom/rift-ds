# Panel

The plain dashboard surface: a rounded container with padding and a gap, borderless unless it needs an edge.

Generated from the rift-ds registry and prop JSDoc, version 1.57.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: layout
- Import: `import { Panel } from 'rift-ds';`
- Deep import: `import { Panel } from 'rift-ds/components/Panel/Panel';`
- Rendering: server-renderable (no 'use client')
- Size: 0.3 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/panel
- Schema: https://rift-ds.com/schema/components/panel.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Widget](https://rift-ds.com/components/widget.md) instead when the section has a title, rows and a footer.
- Use [Card](https://rift-ds.com/components/card.md) instead when the tile previews a page and links to it from an index grid.

## Panel props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| padding | `"none" \| "default" \| "compact"` | no | `'default'` | Interior padding: 'default' uses --padding-500, 'compact' uses --padding-400, 'none' removes it |
| bordered | `boolean` | no | `false` | Draws the container border the Widget tile wears. Pass it whenever the panel sits on a surface of its own fill, such as an app's content surface or a theme whose page matches the panel, so a KPI tile or a chart card keeps a visible edge. |
| surface | `"glass" \| "solid"` | no | `'solid'` | `solid` is the container fill. `glass` is the same fill made translucent over a blur, as Widget's tile is, for a panel that rests over a map, a photo or a shader scene. |
| className | `string` | no | `''` | Additional CSS classes |
| children | `ReactNode` | no |  | Panel content |

## Keyboard

Nothing here takes focus, so there are no keys. A test holds that.

Types from other packages: `ReactNode` (react).
