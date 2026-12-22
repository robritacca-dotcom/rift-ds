# Page backdrop

A live scene behind the opening of a page, such as a map, that can dissolve into the page and drift away as it scrolls.

Generated from the rift-ds registry and prop JSDoc, version 1.61.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: layout
- Import: `import { PageBackdrop } from 'rift-ds';`
- Deep import: `import { PageBackdrop } from 'rift-ds/components/PageBackdrop/PageBackdrop';`
- Rendering: server-renderable (no 'use client')
- Size: 0.3 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/page-backdrop
- Schema: https://rift-ds.com/schema/components/page-backdrop.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Shader field](https://rift-ds.com/components/shader-field.md) instead when the scene is an ambient field behind a whole page and nothing in it can be pressed.

## PageBackdrop props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| scene | `ReactNode` | yes |  | What is drawn behind the page's opening: a map, a globe, a picture. It fills the backdrop's box. |
| ratio | `number` | no | `2.5` | The scene's shape as a number, width over height (`2.5` is five wide to two tall), so it is never cropped as the page widens. A plain number, unlike ImageCompare's `aspectRatio`, which takes a CSS `aspect-ratio` string. |
| fade | `"none" \| "edges"` | no | `'edges'` | How the scene ends. `edges` dissolves it into the page on every side, lightest behind the title. `none` leaves it whole, for a scene with an outline of its own, such as a globe. |
| parallax | `boolean` | no | `false` | The scene leaves with the page, more slowly than the content passing over it. Without it the scene holds still and the content passes over. Reduced motion turns the slower pace off, and the scene scrolls away with the page. |
| children | `ReactNode` | no |  | The page's opening, over the scene: its PageHeader, then whatever sits at the scene's foot, such as a MapLegend. |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

It takes no keys of its own: the scene and the header passed in keep theirs, reached with Tab. Those keys belong to the platform, so no test of this library presses them.

Types from other packages: `ReactNode` (react).
