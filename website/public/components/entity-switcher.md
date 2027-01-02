# Entity switcher

Switcher for the company, team, or account a screen is scoped to, with a logo, icon, or initials mark and levels that drill in.

Generated from the rift-ds registry and prop JSDoc, version 1.73.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: navigation
- Import: `import { EntitySwitcher } from 'rift-ds';`
- Deep import: `import { EntitySwitcher } from 'rift-ds/components/EntitySwitcher/EntitySwitcher';`
- Rendering: client component (declares 'use client')
- Size: 9.7 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/entity-switcher
- Schema: https://rift-ds.com/schema/components/entity-switcher.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Dropdown menu](https://rift-ds.com/components/dropdown-menu.md) instead when the menu holds commands only, with no entity the screen is scoped to.

## EntitySwitcher props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| items | `EntitySwitcherItem[]` | yes |  | The top level of the tree. Its shape decides the list: all leaves is one flat list, any children make it drill in. |
| value | `string` | no |  | The selected entity's id (controlled). |
| defaultValue | `string` | no |  | The entity selected at first (uncontrolled). The first entity when omitted. |
| onValueChange | `((id: string, item: EntitySwitcherItem) => void)` | no |  | Called with the id and the entity when one is picked. |
| open | `boolean` | no |  | Whether the panel is open (controlled). |
| defaultOpen | `boolean` | no | `false` | Whether the panel starts open (uncontrolled). |
| onOpenChange | `((open: boolean) => void)` | no |  | Called when the panel opens or closes. |
| collapsed | `boolean` | no |  | The mark alone, the rest of the trigger faded out, and the panel opening beside it rather than below: the form for a collapsed rail. The mark never moves between the two forms. Left unset, it follows a host rail that marks itself `data-expanded="false"` (AppSidebar's `persistentTopSlot`). |
| size | `AppShellSize` | no | `'default'` | The trigger's density, the app shell's: `compact` draws the mark at 24px, the compact rail's avatar, where `default` draws it at 32px. In an AppSidebar's top slot or inside an AppLayout it takes their size when it is given none. |
| actions | `EntitySwitcherAction[]` | no |  | Commands after the entities, below a separator, such as an account's settings and signing out: each closes the panel and runs. They stay on every level and through a search. With a single entity and no levels (an account menu) the entity heads the panel as plain text rather than a choice, and the commands are the menu. |
| linkComponent | `LinkComponent` | no |  | The component an action's `href` renders with, such as Next.js's `Link`, so it navigates through the app's router. Wins over a LinkProvider's; a plain `<a>` when neither is set. |
| searchThreshold | `number` | no | `8` | How many entities, across every level, before the search field appears. |
| switcherLabel | `string` | no | `'Switch entity'` | Accessible name of the trigger and the panel; the selected entity's name follows it on the trigger. |
| searchLabel | `string` | no | `'Search'` | Placeholder and accessible name of the search field. |
| backLabel | `string` | no | `'Back to {name}'` | The row that climbs out of a level. `{name}` is the level above. |
| topLevelLabel | `string` | no | `'all'` | Stands in for `{name}` in `backLabel` when the level above is the top. |
| wholeBranchLabel | `string` | no | `'All of {name}'` | The description of the row that picks a whole branch, leading its level. `{name}` is the branch. |
| emptyLabel | `string` | no | `'Nothing matches'` | Shown when a search finds nothing. |
| className | `string` | no | `''` | Additional CSS classes on the root. |

## Keyboard

Every row is pressed by an automated test, in a left-to-right and a right-to-left layout.

Follows the WAI-ARIA menu pattern (https://www.w3.org/WAI/ARIA/apg/patterns/menubar/).

| Key | What it does |
| --- | --- |
| On open | Opening the menu moves focus into it. |
| Arrow Down | Moves to the next item. |
| Arrow Up | Moves to the previous item. |
| End | Moves to the last item. |
| Home | Moves to the first item. |
| A letter | Moves to the next item whose name starts with it. |
| Escape | Closes the menu and returns focus to what opened it. |

## Types

### AppShellSize

The row-control scale an app shell's chrome is drawn at: `default` is 40px, `compact` 32px.

```ts
type AppShellSize = 'default' | 'compact';
```

### AvatarFill

Declared by Avatar: `get_component("Avatar")`.

### EntitySwitcherAction

A command after the entities, such as an account's settings or signing out.

```ts
interface EntitySwitcherAction {
  /** Unique id. */
  id: string;
  /** The row's text, and its accessible name. */
  label: string;
  /** Icon in the mark's seat: a Material Symbol name (string) or a custom element (ReactNode). */
  icon?: string | React.ReactNode;
  /** Makes the row a real link to this URL, through the switcher's `linkComponent`, such as an account's settings page. */
  href?: string;
  /** Marks a command that ends or removes something, such as signing out: it takes the destructive colour. */
  destructive?: boolean;
  /** Disabled state: shown, skipped by the arrow keys' picks, and inert. */
  disabled?: boolean;
  /** Runs when it is picked, the panel closing first; also fires on a link row, so a host can route client-side. */
  onSelect?: () => void;
}
```

### EntitySwitcherItem

One entity in the tree: a company, a business unit, a team, an advertiser, an account.

```ts
interface EntitySwitcherItem {
  /** Unique across the whole tree; the value `value` and `onValueChange` carry. */
  id: string;
  /** The entity's name: the trigger's title and the row's label. */
  name: string;
  /** One line under the name. The trigger falls back to the entity's path when it is omitted. */
  description?: string;
  /** A logo or photo, by image URL, filling the mark's tile. Wins over `icon`. Decorative: the name carries the entity. */
  logo?: string;
  /** The mark when there is no `logo`: a Material Symbol name (string) or any element (ReactNode), such as an inline SVG logo. Initials stand in when both are omitted. */
  icon?: string | React.ReactNode;
  /** Which of Avatar's six fills the tile takes, so entities read apart at a glance. Initials and a Material Symbol `icon` take it; a `logo` or an element passed as `icon` keeps the plain tile, since it brings its own colours. Plain when omitted. */
  fill?: AvatarFill;
  /** The entities under this one. Any child anywhere in the tree makes the list drill in. */
  children?: EntitySwitcherItem[];
  /** Whether the entity is shown but cannot be picked or opened. */
  disabled?: boolean;
}
```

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
