# Skeleton

Placeholder loading indicators with text, circular, and rectangular variants.

Generated from the rift-ds registry and prop JSDoc, version 1.48.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: feedback
- Import: `import { Skeleton } from 'rift-ds';`
- Deep import: `import { Skeleton } from 'rift-ds/components/Skeleton/Skeleton';`
- Rendering: server-renderable (no 'use client')
- Size: 0.4 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/skeleton
- Schema: https://rift-ds.com/schema/components/skeleton.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Spinner](https://rift-ds.com/components/spinner.md) instead when there is no layout to preview, such as a button or a small region.

## Skeleton props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| variant | `"text" \| "circular" \| "rectangular"` | no | `'text'` | Shape of the skeleton |
| width | `string` | no |  | Width (CSS value, e.g. '100%', '200px') |
| height | `string` | no |  | Height (CSS value, e.g. '20px', '100px') |
| lines | `number` | no | `1` | Number of text lines to render (only for text variant) |
| loadingLabel | `string` | no | `'Loading'` | Accessible name announced while the placeholder shows. A passed `aria-label` takes precedence. |
| className | `string` | no | `''` | Additional CSS classes. On a multi-line text skeleton they apply to each line, not the group. |

## Keyboard

Nothing here takes focus, so there are no keys. A test holds that.
