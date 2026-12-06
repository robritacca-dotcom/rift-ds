# Text

Running text in a tier of the type scale, with tones, truncation, and tabular figures.

Generated from the rift-ds registry and prop JSDoc, version 1.47.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: typography
- Import: `import { Text } from 'rift-ds';`
- Deep import: `import { Text } from 'rift-ds/components/Text/Text';`
- Rendering: server-renderable (no 'use client')
- Size: 0.4 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/text
- Schema: https://rift-ds.com/schema/components/text.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Heading](https://rift-ds.com/components/heading.md) instead when the text titles a section and belongs in the page’s outline.
- Use [Prose](https://rift-ds.com/components/prose.md) instead when the text is rendered markdown or rich agent output, with headings and lists.

## Text props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| tier | `TextTier` | no | `'paragraph'` | The type style: `paragraph` for body copy, `paragraph-sm` for helper copy and table cells, `caption` for the smallest notes, `overline` for an eyebrow above a title, `code` for an inline identifier in the code face. |
| as | `"div" \| "em" \| "label" \| "p" \| "span" \| "strong"` | no | `'p'` | The element it renders as. Defaults to `p`; `span` sits inside a line, `label` names a control (pass `htmlFor`). |
| tone | `"inherit" \| "default" \| "error" \| "positive" \| "warning" \| "neutral"` | no | `'default'` | The colour role: `default` the primary text, `neutral` the secondary for quieter copy, a status role for a message of that kind, `inherit` the surrounding colour. |
| weight | `"default" \| "emphasis"` | no | `'default'` | `emphasis` sets the tier's emphasis weight, the one heavier weight the type scale gives running text. |
| truncate | `boolean` | no | `false` | Keep the text on one line, ending in an ellipsis where it runs out of room. |
| lines | `number` | no |  | Clamp the text to this many lines, ending in an ellipsis. Overrides `truncate`. |
| numeric | `boolean` | no | `false` | Tabular figures, so digits line up in a column of amounts or times. |
| align | `"center" \| "start" \| "end"` | no |  | Where the text sits on the line, along the reading direction. `end` lines up a column of amounts. |
| htmlFor | `string` | no |  | The control this text names, when `as` is `label`. |
| children | `ReactNode` | no |  | The text. |
| className | `string` | no | `''` | Additional CSS classes. |

## Keyboard

Nothing here takes focus, so there are no keys. A test holds that.

## Types

### TextTier

A running-text type style, named as the type scale names it.

```ts
type TextTier = 'paragraph' | 'paragraph-sm' | 'caption' | 'overline' | 'code';
```

Types from other packages: `ReactNode` (react).
