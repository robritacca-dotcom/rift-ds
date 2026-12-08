# Heading

A heading whose outline level and type tier are chosen apart, with an optional link to itself.

Generated from the rift-ds registry and prop JSDoc, version 1.48.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: typography
- Import: `import { Heading } from 'rift-ds';`
- Deep import: `import { Heading } from 'rift-ds/components/Heading/Heading';`
- Rendering: server-renderable (no 'use client')
- Size: 0.6 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/heading
- Schema: https://rift-ds.com/schema/components/heading.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Section title](https://rift-ds.com/components/section-title.md) instead when the heading opens a page section, with a divider line or a count or action beside the title.
- Use [Text](https://rift-ds.com/components/text.md) instead when the text is running text rather than a title.

## Heading props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| level | `1 \| 2 \| 4 \| 3 \| 5 \| 6` | no | `2` | The heading's place in the document outline, which sets the element (`h1` to `h6`). Choose it for the outline, never for the size. |
| tier | `HeadingTier` | no |  | The type style it wears, apart from `level`, so a card's `h3` can look like a small title and a page's `h1` like a display line. Defaults to the level's own: heading-1 to heading-3 for levels 1 to 3, title-body below. |
| tone | `"default" \| "neutral"` | no | `'default'` | The colour role: `default` takes the tier's own (the display or heading text colour a theme can tone), `neutral` the secondary text colour for a quieter title. |
| truncate | `boolean` | no | `false` | Keep the heading on one line, ending in an ellipsis where it runs out of room. The full text stays in the accessible name. |
| balance | `boolean` | no | `false` | Balance the lines of a heading that wraps, so the last line is never a lone word. |
| align | `"center" \| "start" \| "end"` | no |  | Where the text sits on the line, along the reading direction. |
| anchor | `string \| boolean` | no |  | Give the heading an id and a "#" link to itself, shown on hover and focus, so a reader can link straight to the section. `true` makes the id from the heading's text ("Getting started" becomes `getting-started`); a string sets it. An `id` passed directly wins. |
| anchorLabel | `((text: string) => string)` | no | `` (text) => `Link to ${text}` `` | Accessible name of the anchor link, given the heading's text. Defaults to "Link to <text>". |
| children | `ReactNode` | no |  | The heading's text. |
| className | `string` | no | `''` | Additional CSS classes. |

## Keyboard

Nothing here takes focus, so there are no keys. A test holds that.

## Types

### HeadingTier

A heading type style, named as the type scale names it, from the largest.

```ts
type HeadingTier =
  | 'mega-1'
  | 'mega-2'
  | 'display-1'
  | 'display-2'
  | 'sub-display'
  | 'heading-1'
  | 'heading-2'
  | 'heading-3'
  | 'title-body';
```

Types from other packages: `ReactNode` (react).
