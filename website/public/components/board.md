# Board

A kanban board: cards in columns, moved by drag, keys or menu, with counts, limits and a card that opens.

Generated from the rift-ds registry and prop JSDoc, version 1.70.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: data-display
- Import: `import { Board } from 'rift-ds';`
- Deep import: `import { Board } from 'rift-ds/components/Board/Board';`
- Rendering: client component (declares 'use client')
- Size: 11.9 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/board
- Schema: https://rift-ds.com/schema/components/board.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Data table](https://rift-ds.com/components/data-table.md) instead when the rows need sorting, totals or comparing across many fields.
- Use [Gantt chart](https://rift-ds.com/components/gantt-chart.md) instead when the dates each piece of work starts and ends on matter more than its stage.

## Board props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| columns | `BoardColumn[]` | yes |  | The columns, in order. |
| cards | `BoardCard[]` | yes |  | The cards, each naming its column, in the order they stack. The host owns them: the board never moves one by itself. |
| onCardMove | `((move: BoardMove) => void)` | no |  | Called once when a person moves a card, by drag, keys or menu. Update `cards` to make the move; leave them to refuse it. Without this the board only reads. |
| onCardOpen | `((cardId: string) => void)` | no |  | Called when a card is pressed, to open it. A card with an `href` is a link instead. |
| onCardAdd | `((columnId: string) => void)` | no |  | Called by the add button in a column's header, which shows only when this is set. |
| selectedCardId | `string \| null` | no |  | The card open beside the board, marked as the current one. |
| reorderable | `boolean` | no | `false` | Lets a card take a place within a column, not just a column: a line shows where it will land, and Alt with the up and down arrows steps it. |
| fit | `boolean` | no | `false` | Keeps every column in view: the columns share the board's width in even parts, and a card's content is clipped at its card. For a fixed, small set of columns. A column never gets narrower than its name needs: past that the board scrolls, and on a phone a column takes most of the screen, as without it. Without it the columns keep a readable width and the board scrolls. |
| size | `"default" \| "compact"` | no | `'default'` | Density of the cards and the menus. |
| columnTitleAs | `"h2" \| "h3" \| "h4"` | no | `'h3'` | The heading level of the column labels. |
| linkComponent | `LinkComponent` | no |  | Renders a card's link in place of `<a>`, such as Next.js's `Link`. Defaults to the nearest LinkProvider's. |
| locale | `string` | no |  | BCP 47 locale the counts are written in. Defaults to the nearest LocaleProvider's. |
| emptyLabel | `string` | no | `'No cards'` | What an empty column says. |
| moveToLabel | `string` | no | `'Move to'` | Heading of the columns listed in a card's menu. |
| cardMenuLabel | `((title: string) => string)` | no | `` (title) => `Actions for ${title}` `` | Accessible name of a card's menu button, given its title. |
| columnMenuLabel | `((column: string) => string)` | no | `` (column) => `${column} options` `` | Accessible name of a column's menu button, given its label. |
| addLabel | `((column: string) => string)` | no | `` (column) => `Add to ${column}` `` | Accessible name of a column's add button, given its label. |
| countLabel | `((count: number, limit?: number) => string)` | no | `` (count: number, limit?: number) => { const cards = `${count} ${count === 1 ? 'card' : 'cards'}`; if (limit === undefined) return cards; return count > limit ? `${cards}, over the limit of ${limit}` : `${cards}, limit ${limit}`; } `` | A column's count as it is announced, given the number of cards and the column's limit. |
| movedLabel | `((title: string, column: string) => string)` | no | `` (title, column) => `${title} moved to ${column}.` `` | What is announced once a card has moved, given its title and its new column. |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

On a focused card, the arrow keys walk the cards, Alt+Left or Alt+Right moves it a column, and on a reorderable board Alt+Up or Alt+Down moves it a place. A card that does not open takes these on its menu button, where a plain Down arrow opens the menu instead. Escape cancels a drag. The component's own stories test these keys.

## Types

### BoardCard

One card of a board. Only the title is needed; each slot left out takes no room.

```ts
interface BoardCard {
  /** Names the card in every callback. */
  id: string;
  /** The column the card stands in. */
  columnId: string;
  /** What the card is: its one strong line, and the name its controls are announced with. */
  title: string;
  /** The quiet line over the title: where the card belongs, such as a customer or a parent item. */
  context?: React.ReactNode;
  /** Who is on it, at the end of the first line: an AvatarGroup or an Avatar at its small size. */
  people?: React.ReactNode;
  /** A row of small marks under the context, normally Badges. */
  tags?: React.ReactNode;
  /** The quiet last line, such as a date. */
  meta?: React.ReactNode;
  /** Where the card leads, which makes the whole card a link. Wins over the board's `onCardOpen`. */
  href?: string;
  /** The card's own menu entries, listed above Move to. */
  menu?: DropdownMenuEntry[];
  /** Holds the card where it is: no drag, no Alt with the arrow keys and no Move to. It still opens, and plain arrows still walk to and from it. */
  locked?: boolean;
}
```

### BoardColumn

One column of a board.

```ts
interface BoardColumn {
  /** Names the column in a card's `columnId` and in every callback. */
  id: string;
  /** The column's heading. */
  label: string;
  /** The most cards the column should hold, shown beside its count ("3 / 4"). A column over it says so; nothing is refused. */
  limit?: number;
  /** The column's own menu, opened from its header. */
  menu?: DropdownMenuEntry[];
  /** Whether the header offers the add button when the board has `onCardAdd`. True unless set. */
  canAdd?: boolean;
  /** What an empty column says, in place of the board's `emptyLabel`. */
  emptyLabel?: string;
}
```

### BoardMove

A move a person asked for.

```ts
interface BoardMove {
  /** The card moved. */
  cardId: string;
  /** The column it stood in. */
  from: string;
  /** The column it should stand in. */
  to: string;
  /** Its place among the other cards of that column, from 0. The column's end, unless the board is `reorderable`. */
  index: number;
}
```

### DropdownMenuEntry

Declared by DropdownMenu: `get_component("DropdownMenu")`.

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
