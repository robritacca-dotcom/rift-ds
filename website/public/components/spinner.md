# Spinner

Animated circular loading indicator in three sizes and a default, neutral or inherit tone.

Generated from the rift-ds registry and prop JSDoc, version 1.47.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: feedback
- Import: `import { Spinner } from 'rift-ds';`
- Deep import: `import { Spinner } from 'rift-ds/components/Spinner/Spinner';`
- Rendering: server-renderable (no 'use client')
- Size: 0.4 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/spinner
- Schema: https://rift-ds.com/schema/components/spinner.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Progress bar](https://rift-ds.com/components/progress-bar.md) instead when the completion fraction is known.
- Use [Skeleton](https://rift-ds.com/components/skeleton.md) instead when the content’s layout is known and can be drawn as placeholders while it loads.

## Spinner props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| size | `"sm" \| "md" \| "lg"` | no | `'md'` | Size of the spinner |
| tone | `"inherit" \| "default" \| "neutral"` | no |  | Colour of the arc: `default` in the primary text colour, `neutral` in the secondary one, `inherit` in `currentColor`, for use inside coloured controls. |
| variant | `"inherit" \| "neutral" \| "primary"` | no |  | Legacy name for `tone`, from before colour moved onto its own prop: `primary` is `tone="default"`. Deprecated: Use `tone` instead. |
| label | `string` | no | `'Loading'` | Accessible label, announced as the spinner's name. A passed `aria-label` takes precedence. |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

Nothing here takes focus, so there are no keys. A test holds that.
