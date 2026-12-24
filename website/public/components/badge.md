# Badge

Small inline status labels with info, positive, warning, error, and neutral variants.

Generated from the rift-ds registry and prop JSDoc, version 1.63.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: data-display
- Import: `import { Badge } from 'rift-ds';`
- Deep import: `import { Badge } from 'rift-ds/components/Badge/Badge';`
- Rendering: server-renderable (no 'use client')
- Size: 0.6 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/badge
- Schema: https://rift-ds.com/schema/components/badge.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Chip](https://rift-ds.com/components/chip.md) instead when the label is an attribute, a filter or metadata rather than a status.
- Use [Status dot](https://rift-ds.com/components/status-dot.md) instead when a dot, with or without a label beside it, is enough to carry the status.

## Badge props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| label | `string` | yes |  | Badge label text |
| variant | `"error" \| "info" \| "positive" \| "warning" \| "neutral"` | no | `'neutral'` | Badge variant determines colour |
| icon | `string \| ReactNode` | no |  | A mark before the label: a Material Symbol by name, or a node such as a company's logo, an `Icon` at size `500`. Decorative: the label says what it is. |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

Nothing here takes focus, so there are no keys. A test holds that.

Types from other packages: `ReactNode` (react).
