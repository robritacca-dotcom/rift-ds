# Card stack

A deck of cards showing one at a time, flipped through with a lift-and-settle animation.

Generated from the rift-ds registry and prop JSDoc, version 1.49.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: data-display
- Import: `import { CardStack } from 'rift-ds';`
- Deep import: `import { CardStack } from 'rift-ds/components/CardStack/CardStack';`
- Rendering: client component (declares 'use client')
- Size: 1.2 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/card-stack
- Schema: https://rift-ds.com/schema/components/card-stack.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Carousel](https://rift-ds.com/components/carousel.md) instead when the slides run side by side, with arrows and dots.

## CardStack props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | no |  | The cards, in order. The first child starts on top. |
| index | `number` | no |  | Controlled top card, as an index into `children`. Pair with `onIndexChange`. Omit to let the stack own its position. |
| defaultIndex | `number` | no | `0` | Initial top card when uncontrolled. |
| onIndexChange | `((index: number) => void)` | no |  | Fires when the top card changes, with the new index. |
| peek | `number` | no | `2` | How many card edges peek out behind the top card. |
| loop | `boolean` | no | `true` | Wrap from the last card back to the first. Off, the stack stops at both ends. |
| advanceOnClick | `boolean` | no | `true` | Clicking the top card flips to the next. Clicks that land on a link or control inside the card are left alone, so a card can still carry its own actions. |
| label | `string` | no |  | Accessible name for the stack, e.g. "Open roles". |
| positionLabel | `((position: number, count: number) => string)` | no | `` (position: number, total: number) => `Card ${position} of ${total}` `` | Visually hidden status announcing the top card's place in the deck, given its 1-based position and the card count. Defaults to "Card 2 of 5". |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

With the stack focused, the arrow keys step to the next card and back, and Space and Enter also advance. The component's own stories test these keys.

Types from other packages: `ReactNode` (react).
