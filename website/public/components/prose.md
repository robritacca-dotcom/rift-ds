# Prose

Token-styled typography for rendered markdown and rich agent output.

Generated from the rift-ds registry and prop JSDoc, version 1.47.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: ai
- Import: `import { Prose } from 'rift-ds';`
- Deep import: `import { Prose } from 'rift-ds/components/Prose/Prose';`
- Rendering: server-renderable (no 'use client')
- Size: 0.3 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/prose
- Schema: https://rift-ds.com/schema/components/prose.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Text](https://rift-ds.com/components/text.md) instead when the text is one run in a tier of the type scale.

## Prose props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| size | `"default" \| "sm"` | no | `'default'` | Body scale. `sm` maps paragraphs, lists and code to the small paragraph tokens for dense chat contexts. |
| tableSize | `"default" \| "compact"` | no | `'default'` | Density of the tables inside: `compact` tightens the cell padding to the library Table's compact step, for long or dense tables. |
| className | `string` | no | `''` | Additional CSS classes |
| children | `ReactNode` | no |  | The rendered markup to style — the output of whatever markdown renderer the consumer uses. |

## Keyboard

Every row is pressed by an automated test, in a left-to-right and a right-to-left layout.

The links follows the WAI-ARIA link pattern (https://www.w3.org/WAI/ARIA/apg/patterns/link/).

| Key | What it does |
| --- | --- |
| Enter | Follows the link. |

Types from other packages: `ReactNode` (react).
