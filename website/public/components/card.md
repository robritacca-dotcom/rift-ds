# Card

A titled preview tile for index grids, with a case-study variant carrying a cover, company logo and dek.

Generated from the rift-ds registry and prop JSDoc, version 1.49.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: data-display
- Import: `import { Card } from 'rift-ds';`
- Deep import: `import { Card } from 'rift-ds/components/Card/Card';`
- Rendering: client component (declares 'use client')
- Size: 1.0 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/card
- Schema: https://rift-ds.com/schema/components/card.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Payment card](https://rift-ds.com/components/payment-card.md) instead when the tile is a payment card, drawn as its face with the brand, the last four digits and the holder.
- Use [Panel](https://rift-ds.com/components/panel.md) instead when the surface holds a dashboard’s content rather than previewing a page.
- Use [Bento tile](https://rift-ds.com/components/bento-tile.md) instead when the tile is a feature in a bento grid with a shader texture.
- Use [Entity card](https://rift-ds.com/components/entity-card.md) instead when the tile shows only an icon or a picture with a label, and links nowhere.

## Card props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| variant | `"default" \| "case-study"` | no | `'default'` | Card variant |
| title | `string` | yes |  | Card title displayed below the preview. Note: this shadows the native `title` tooltip attribute, which Card does not expose. |
| children | `ReactNode` | no |  | Preview content rendered inside the card (default variant only) |
| interactive | `boolean` | no | `false` | Whether the card is interactive (hoverable) |
| className | `string` | no | `''` | Additional CSS classes |
| href | `string` | no |  | Where the card goes. With it the card renders as a link in either variant, through `linkComponent`: the default variant becomes a link named by its title and wears the interactive lift, and the case-study variant links its whole tile. A case-study card without it, or one marked `placeholder`, is a still tile that does not lift. |
| coverSrc | `string` | no |  | Cover image src |
| cover | `ReactNode` | no |  | Cover content rendered in place of the image — for a cover that is drawn rather than photographed (an SVG, a chart, a live preview). Takes precedence over `coverSrc`, and fills the same fixed-ratio slot. |
| coverAlt | `string` | no |  | Cover image alt text |
| companyLogo | `string` | no |  | Path to the company logo shown in the eyebrow |
| companyName | `string` | no |  | Company name shown in the eyebrow |
| dek | `string` | no |  | Subtitle / dek line below the title |
| placeholder | `boolean` | no | `false` | Render as a disabled placeholder (no href, dimmed, not interactive) |
| linkComponent | `LinkComponent` | no |  | The component the link renders with, such as Next.js's `Link`, so it navigates through the app's router. Wins over a LinkProvider's; a plain `<a>` when neither is set. |

## Keyboard

Nothing here takes focus, so there are no keys. A test holds that.

## Types

### LinkComponent

A component that renders a link in place of a plain `<a>`, such as a router's.

```ts
type LinkComponent = React.ElementType<LinkComponentProps>;
```

### LinkComponentProps

The props a link component receives: every anchor attribute, the ref, and
an `href` that is always a string. Next.js's `Link` takes these as they
are; a router whose link takes `to` instead needs a one-line adapter:
`({ href, ...props }) => <RouterLink to={href} {...props} />`.

```ts
type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };
```

Types from other packages: `ComponentPropsWithRef` (react), `ElementType` (react), `ReactNode` (react).
