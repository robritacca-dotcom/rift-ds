# Site header

A site's sticky top bar of section pills and mega menus, folding to a drawer when the pills no longer fit or below a set breakpoint.

Generated from the rift-ds registry and prop JSDoc, version 1.64.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: navigation
- Import: `import { SiteHeader } from 'rift-ds';`
- Deep import: `import { SiteHeader } from 'rift-ds/components/SiteHeader/SiteHeader';`
- Rendering: client component (declares 'use client')
- Size: 14.1 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/site-header
- Schema: https://rift-ds.com/schema/components/site-header.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Top app bar](https://rift-ds.com/components/top-app-bar.md) instead when the header tops a phone app screen, with a menu or a back button.

## SiteHeader props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| brand | `ReactNode` | no |  | The brand at the bar's start, usually a logo linking home. Rendered as given, so it carries its own link. |
| sections | `SiteHeaderSection[]` | yes |  | The site's top-level sections, in order. |
| currentHref | `string` | no |  | The path of the page being viewed, used to mark the current section, row and drawer item. |
| actions | `ReactNode` | no |  | Controls at the bar's end that stay at every width, such as a search button; `condensedActions`, when given, stand in for them on the condensed step. |
| condensedActions | `ReactNode` | no |  | The same controls drawn narrower, such as an icon-only CommandPaletteTrigger and a `cycle` ThemeToggle. When the full row stops fitting, these take the place of `actions` (the header adds `ds-site-header--condensed`), and the pills fold to the menu button only when the condensed row does not fit either. Without it the header folds as soon as the full row stops fitting. |
| wideActions | `ReactNode` | no |  | Controls at the bar's end that show only while the pills fit, such as a Get started button. Once the bar folds to its menu button they leave it; put their drawer twin in `drawerFooter`. |
| drawerFooter | `ReactNode` | no |  | Content for the drawer's footer, such as the controls `wideActions` holds in the bar. It shows on the drawer's first level only: a level the reader drilled into leaves it out. |
| drawerHeader | `ReactNode` | no |  | Content above the drawer's first level of rows, such as a search field. It leaves when the reader drills in. |
| drawerEntries | `DrillMenuEntry[]` | no |  | More of the drawer's first level, after the sections: rows and sections of DrillMenu entries, such as a row that drills into a site's resources or a group of settings that drill into their choices. Plain rows ahead of the first section join the sections' own list, with no gap; a section starts a group of its own. |
| drawerOpen | `boolean` | no |  | Whether the folded bar's drawer is open, for a host that owns that state. Pair with `onDrawerOpenChange`. |
| defaultDrawerOpen | `boolean` | no | `false` | Whether the drawer starts open, when the header owns its state. |
| onDrawerOpenChange | `((open: boolean) => void)` | no |  | Called when the drawer opens or closes, controlled or not. |
| initialFold | `"tablet" \| "mid" \| "never"` | no | `foldBelow ?? 'tablet'` | Where the bar folds before it has measured itself: on the first frame, which a server-rendered page shows before its script runs. Below this breakpoint (`tablet` or the wider `mid`) the bar starts folded by CSS alone, so a phone never sees the pills overflow; the measurement takes over once the script runs. Pick the step nearest where the pills stop fitting, or `never` for a bar that fits at every width. Defaults to `foldBelow` when that is set, so a bar told to fold at a step starts folded there too and never shifts when its script runs. |
| foldBelow | `"tablet" \| "mid"` | no | `undefined` | Fold the bar into its menu at or below this breakpoint even when the pills would fit (`tablet` is 959px and below, `mid` 1279px), for a site whose sidebar of pages leaves the page there: the menu then carries the pages (each section's `drawerItems`), so the reader always has one way in. Leave it out to fold only when the row runs out of room. |
| sticky | `boolean` | no | `true` | Whether the header sticks to the top of the viewport over a progressive blur. Off, it scrolls away with the page and draws no blur. |
| tintAfter | `number` | no | `0` | How far, in pixels, the page scrolls before the page-surface tint fades in over the sticky header's blur. By default it arrives with the first pixel of scroll, at the fast step, so page text never slides up under a clear bar. |
| linkComponent | `LinkComponent` | no |  | The component every link renders through, so a router's link (Next.js `Link`) navigates without a reload. Falls back to the nearest `LinkProvider`, then `<a>`. |
| navLabel | `string` | no | `'Primary'` | The accessible name of the section links' `<nav>` landmark. |
| newTabLabel | `string` | no | `'(opens in a new tab)'` | Read after an `external` section's label, since its arrow is drawn, not spoken. Defaults to "(opens in a new tab)". |
| drawerOpenLabel | `string` | no | `'Open menu'` | The accessible name of the menu button that opens the drawer. |
| drawerTitle | `string` | no | `'Menu'` | The drawer's title, naming the dialog. Shown at its top when there is no `brand`; with one, the brand takes its place and the title is read only by assistive tech. |
| drawerCloseLabel | `string` | no | `'Close menu'` | The accessible name of the drawer's close button. |
| drawerBackLabel | `((title: string) => string)` | no | `` (title) => `Back to ${title}` `` | The drawer's back row's accessible name, given the title of the level it returns to, for a site in another language. The drill menu's own default. |
| drawerOverviewLabel | `((label: string) => string)` | no | `` (label) => `${label} overview` `` | The text of the overview row a drilled level opens with when its row has a page of its own, given that row's label, for a site in another language. The drill menu's own default. |
| width | `"contained" \| "full"` | no | `undefined` | How wide the bar's contents run, read from the shell recipe's width axis. `contained` centres them in the contained width (1440px, or the nearest `--ds-shell-contained-width`) with the side gutter, lining up with a contained page below; `full` runs them edge to edge, the gutter aside. Leave it out and the bar fills whatever box the host gives it, with no gutter of its own; inside a SiteLayout it follows the layout's `headerWidth` instead. |
| className | `string` | no | `''` | Additional CSS classes on the `<header>`. |

## Keyboard

Focusing a section opens its panel, Arrow Down moves into it, and Escape closes it. The component's own stories test these keys.

## Types

### DrillMenuEntry

An entry on a level: a row, or a section of rows.

```ts
type DrillMenuEntry = DrillMenuItem | DrillMenuSection;
```

### DrillMenuItem

Declared by DrillMenu: `get_component("DrillMenu")`.

### DrillMenuSection

Declared by DrillMenu: `get_component("DrillMenu")`.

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

### MegaMenuItem

Declared by MegaMenu: `get_component("MegaMenu")`.

### MegaMenuShowcase

Declared by MegaMenu: `get_component("MegaMenu")`.

### SiteHeaderDrawerItem

A page in a section's drawer level. One with `items` drills into a level
of its own (a category of pages), opening with an overview row to `href`.

```ts
interface SiteHeaderDrawerItem {
  /** Where the row links; on a row with `items`, the overview row's destination. */
  href: string;
  /** Row text. */
  label: string;
  /** A second line under the label. */
  description?: string;
  /** Icon before the label: a Material Symbol name or a custom element. */
  icon?: string | React.ReactNode;
  /** The pages on the level this row opens. */
  items?: SiteHeaderDrawerItem[];
}
```

### SiteHeaderSection

One top-level section of the site: a pill in the bar, a row in the drawer.

```ts
interface SiteHeaderSection {
  /** A stable key for the section. */
  id: string;
  /** The pill's text. */
  label: string;
  /** The section's landing page: where a click on the pill goes. */
  href: string;
  /**
   * A mega menu for the section. Hovering or focusing the pill opens it; its
   * items are also the section's sub-list in the drawer.
   */
  mega?: {
    /** The panel's link rows. */
    items: MegaMenuItem[];
    /** A featured card beside the rows. */
    showcase?: MegaMenuShowcase;
  };
  /**
   * The section's sub-list in the drawer, when it should differ from its
   * menu's items: a page that needs a wide screen, say, left out of the
   * drawer that only narrow screens see. Defaults to the menu's items.
   */
  drawerItems?: SiteHeaderDrawerItem[];
  /**
   * Marks the section as the one being viewed. Left unset, the header works
   * it out from `currentHref`: the section's own page, a page under it, or
   * any page its menu lists.
   */
  current?: boolean;
  /**
   * Opens the section's page in a new tab, for a page a reader keeps beside
   * the site, such as a playground. The pill and the drawer's row wear the
   * external arrow, and the pill carries `newTabLabel` in its name.
   */
  external?: boolean;
}
```

Types from other packages: `ComponentPropsWithRef` (react), `ElementType` (react), `ReactNode` (react).
