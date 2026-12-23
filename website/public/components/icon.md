# Icon

One Material Symbol on the icon scale, decorative or named, plain, on a round tile, on a tile in an ambient accent, or as a small inline tile beside a name.

Generated from the rift-ds registry and prop JSDoc, version 1.61.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: typography
- Import: `import { Icon } from 'rift-ds';`
- Deep import: `import { Icon } from 'rift-ds/components/Icon/Icon';`
- Rendering: server-renderable (no 'use client')
- Size: 0.8 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/icon
- Schema: https://rift-ds.com/schema/components/icon.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Icon props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| name | `string` | no |  | The Material Symbol's name (`settings`, `arrow_forward`). A glyph that points along the reading direction mirrors in a right-to-left context. Not needed with `path`. |
| path | `string` | no |  | A shape of your own in place of a symbol, as the path of a 24 by 24 SVG: a company's logo, as Simple Icons publishes them. |
| size | `"500" \| "600" \| "800" \| "1200"` | no | `'600'` | The size, as a step on the icon scale (`--icon-size-600`, the size beside body text, by default). |
| tone | `"inherit" \| "default" \| "neutral"` | no | `'default'` | The glyph's colour role. `inherit` takes the colour of the text around it. |
| filled | `boolean` | no | `false` | Draws the filled form of the glyph, as a selected nav item does. |
| label | `string` | no |  | What the icon means, when it carries meaning no text beside it says. With a label the icon is an image with that name; without one it is decorative and hidden from assistive tech. |
| tile | `boolean` | no | `false` | Sets the glyph on a round tile of the icon fill, the mark at the head of a stat card or a list row. |
| accent | `IconAccent` | no | `undefined` | With `tile`, colours the tile in one of the ambient accent roles: the accent as a soft fill behind the glyph, and the glyph in the accent. A mark for one thing in a list of its kind (a project, a site), never an action. Unset, the tile takes the icon fill. |
| tileColor | `string` | no |  | With `tile`, a colour of the thing itself in place of an `accent` role, such as a company's own: any CSS colour. It colours the tile as `accent` does. |
| solid | `boolean` | no | `false` | With `accent` or `tileColor`, fills the tile with the whole colour, as an app's icon is, instead of a tint. The glyph is drawn white on a deep or mid fill and black on a light one, worked out from the fill. |
| inline | `boolean` | no | `false` | With `tile`, draws the tile as a small mark beside a name, in a table row, a list row or a nav row: the tile is the icon's own `size` across in place of a control's height, its glyph two thirds of it, at an organisation's mark corner. A link around the name underlines the name and never the glyph. |
| round | `boolean` | no | `false` | With `tile`, draws the tile as a true circle whatever the theme's radius. A container's `roundMarks` (Table, DataTable) does the same for every tile inside it. |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

Nothing here takes focus, so there are no keys. A test holds that.

## Types

### IconAccent

The ambient accent roles a tile can wear, each a `--color-core-accent-*` token every theme recolours.

```ts
type IconAccent = 'coral' | 'violet' | 'cobalt' | 'amber' | 'gold' | 'mint';
```
