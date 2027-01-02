# Table

Data table with flexible cell content, striped rows, a frameless look, compact sizing, code columns, a held first column, and rows that follow their link.

Generated from the rift-ds registry and prop JSDoc, version 1.73.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: data-display
- Import: `import { Table } from 'rift-ds';`
- Deep import: `import { Table } from 'rift-ds/components/Table/Table';`
- Rendering: server-renderable (no 'use client')
- Size: 3.9 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/table
- Schema: https://rift-ds.com/schema/components/table.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Data table](https://rift-ds.com/components/data-table.md) instead when the rows need sorting, filtering, paging, editing or loading from a server.

## Table props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| columns | `TableColumn[]` | yes |  | Column definitions |
| rows | `TableRow[]` | yes |  | Row data |
| size | `"default" \| "compact"` | no | `'default'` | Visual size |
| striped | `boolean` | no | `false` | Alternating row background colours |
| bordered | `boolean` | no | `false` | Adds an outer border + border-radius container, a tinted thead background, and `--color-divider` row lines — matching the bordered table style used on markdown content pages. `frameless` wins when both are set. |
| stickyHeader | `boolean` | no | `false` | Holds the header while the rows scroll under it: the table fills its container's height and scrolls inside it, so give the container one. The header has no fill, so it works on glass; where the browser has no scroll timelines it scrolls away with the rows. Not for a `bordered` table. |
| pinFirstColumn | `boolean` | no | `false` | Holds the first column in place while a table wider than its container scrolls sideways under it, so a row never loses its name: a statement with a column a month, a comparison. For a `bordered` or a `frameless` table; the plain one ignores it. DataTable pins any column by its own menu. |
| stickyToPage | `boolean` | no | `false` | Holds the header at the top of the page as it scrolls, and the `total` rows the table ends with at the bottom, while any of the table is on screen: for a statement longer than the screen. They sit under whatever the host pins over the page (`--ds-sticky-top`, which AppLayout sets). Wins over `stickyHeader`, which is for a table that scrolls in a box of its own. |
| columnDividers | `boolean` | no | `false` | Draws a vertical line between columns, as well as the lines between rows. A frameless table draws none. |
| frameless | `boolean` | no | `false` | Draws the table with no frame: no outline, no header band and no column dividers, the first and last columns' content flush with the page, and a hovered row lifted into a raised tile that reaches past the columns. The page needs room for that reach on both sides (`--padding-400`). Wins over `bordered`. On a phone (a viewport under `BREAKPOINT_PHONE_PX`) it is drawn as the plain table, the outer control as an ordinary column. |
| roundMarks | `boolean` | no | `false` | Draws every mark in the cells (an Avatar, an AvatarGroup, an Icon tile, a PixelAvatar tile, a logo) as a true circle whatever the theme's radius, through the shared mark hook, `--ds-mark-radius`. A wide picture is not a mark and keeps its corners. |
| outerControl | `boolean` | no | `false` | With `frameless`, makes the first column the row's outer control: a 32px column, its content centred, that sits inside the tile's start and shows on hover, on keyboard focus, when checked, or while any row is checked. Put a drag grip or a checkbox in it. The page needs 40px of room on the table's start side for it, which leaves a gap before the page's edge. Leave at least one other column without a width: when every column has one, the browser stretches them all, the control's with them. |
| rowLinks | `boolean` | no | `false` | Makes the whole row the target of the link (or button) its row header holds: the pointer and the link's underline say so on hover, and a press anywhere on the row follows it, except on the row's other controls or while text is being selected. The link stays the row's one tab stop. A row with nothing to follow stays plain. For a table whose rows open something; DataTable's `rowHref` is the same for a table of records. |
| caption | `string` | no |  | Accessible caption for the table |
| captionHidden | `boolean` | no | `false` | Whether to visually hide the caption (still available to screen readers) |
| loading | `boolean` | no | `false` | Holds placeholder rows under the header while the rows are being fetched: as many as `rows` holds, or five when it is empty. |
| loadingLabel | `string` | no | `'Loading'` | Accessible name announced while `loading`. |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

Nothing here takes focus, so there are no keys. A test holds that.

## Types

### TableColumn

```ts
interface TableColumn {
  /** Unique column identifier, used as the key into each row's cells */
  key: string;
  /** Header label displayed in the column header */
  header: React.ReactNode;
  /** Optional column width (CSS value like '200px', '30%', 'auto') */
  width?: string;
  /** Text alignment for cells in this column. `start` (the default) and `end` follow the reading direction, so a number column set to `end` sits right in English and left in Arabic; `left` and `right` are screen sides. */
  align?: 'start' | 'center' | 'end' | 'left' | 'right';
  /** The column's current sort, the direction DataTable's sorts use, set as `aria-sort` on its header so a screen reader announces it while reading the column. Leave unset on unsorted columns. */
  sort?: 'asc' | 'desc';
  /** Whether this column names each row. Its cells render as row headers (`<th scope="row">`), so moving along a row announces which record it is. */
  rowHeader?: boolean;
  /** Set the column's cells in the code face, wrapping long values at any character: for prop names, types, defaults, tokens and other code a reference table lists. */
  mono?: boolean;
  /** Keeps the column's cells on one line, never broken at a space or a hyphen, with digits of one width so figures line up: for ids, dates and amounts. */
  noWrap?: boolean;
}
```

### TableRow

```ts
interface TableRow {
  /** Unique row identifier */
  id: string;
  /** Cell values keyed by column key — each accepts any React node */
  cells: Record<string, React.ReactNode>;
  /** Whether the row is selected, drawn with the table's selected-row tint. */
  selected?: boolean;
  /** `heading` opens a group of rows in the emphasis weight; `total` is a row the ones above add up to, in the emphasis weight under a heavier rule. */
  variant?: 'default' | 'heading' | 'total';
}
```

Types from other packages: `ReactNode` (react), `Record` (typescript).
