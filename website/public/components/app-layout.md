# App layout

Full-page shell pairing the collapsible App sidebar with a content area, in flush, floating or inset mode, at either width and either density.

Generated from the rift-ds registry and prop JSDoc, version 1.70.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: layout
- Import: `import { AppLayout } from 'rift-ds';`
- Deep import: `import { AppLayout } from 'rift-ds/components/AppLayout/AppLayout';`
- Rendering: client component (declares 'use client')
- Size: 32.3 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/app-layout
- Schema: https://rift-ds.com/schema/components/app-layout.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Site layout](https://rift-ds.com/components/site-layout.md) instead when the page is a site of pages under a top header, such as documentation.

## AppLayout props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| sections | `AppSidebarSection[]` | yes |  | Sidebar navigation sections |
| profile | `AppSidebarProfile` | no |  | Sidebar profile |
| activeKey | `string` | no |  | Active nav item key |
| activeSubKey | `string` | no |  | Active sub-item key |
| activeTertiaryKey | `string` | no |  | Active third-level item key, listed in the sidebar's side panel |
| subNav | `"accordion" \| "panel"` | no | `'panel'` | Where sub-items show: straight into the sidebar's side panel, or its accordion (see AppSidebar). |
| defaultExpanded | `boolean` | no | `true` | Whether sidebar starts expanded. The rail folds by itself while a docked Drawer leaves the page too little room, and comes back when it closes. |
| logoText | `string` | no |  | Logo text next to icon |
| logo | `ReactNode` | no |  | Custom logo element |
| children | `ReactNode` | yes |  | Page content — centred in the main area |
| toolbar | `ReactNode` | no |  | The app's bar: a search trigger, a few icon buttons, the account's avatar. In `floating` it sits at the top of the content column, held there while the page scrolls, at the width the content runs (`width`). In `inset` it runs across the whole raised surface, above the content column, glass over the page unless `glass={false}`. In `flush` it is an app bar: a fixed band above the page from the rail to a docked chat, as tall as the rail's brand row with its padding, with one hairline under the brand row, the side panel's title and the bar. On a phone, below the mobile breakpoint, every mode draws it as the bar pinned at the top of the page beside the rail's drawer button; flush does it in CSS, so the server and the browser draw the same bar at every width. Lay its items out yourself, for example with an AppToolbar or a flex row; the slot only seats and pins them. |
| toolbarOverPanel | `boolean` | no | `false` | Runs the bar over the side panel's top row, from the rail's edge, in flush and inset: it starts in the same place whether a panel is open or not, so what leads it (a page's trail) never moves between pages, and the panel's title gives way to it. Floating keeps its bar in the content column. |
| glass | `boolean` | no | `true` | Draws the bar and an open side panel as glass in `flush` and `inset`: a thinned surface fill with a blur. The page runs on under both in either case; `glass` decides whether what scrolls under the bar and what reaches under the panel shows through, softened. Pass `false` for the solid bar and panel. Floating keeps its own progressive blur either way. On a phone the bar of every layout is clear over that blur, and `false` still draws flush's and inset's solid. |
| layout | `AppSidebarLayout` | no | `'inset'` | How the rail and the content meet the page, one of the three app shell modes. `flush` runs the rail edge to edge on the shell colour behind a hairline, the content centred beside it on the crisp app surface, nothing raised. `floating` floats the rail as a card of the shell colour, set off by the divider hairline and the shell shadow, the content centred on the crisp app surface around it. `inset` runs the rail flush on the shell colour and sets the content in a raised surface (hairline and shell shadow) inset from the other edges, which scrolls inside itself, and is the default. How wide the content runs is `width`, apart from the mode. |
| defaultLayout | `AppSidebarLayout` | no | `'inset'` | The mode the layout opens in when `layout` is left to it. An app's assistant can then change it (see `appearanceControls`). Defaults to `inset`. |
| onLayoutChange | `((layout: AppSidebarLayout) => void)` | no |  | Fires when the mode is changed through its control, by an assistant or an agent. With `layout` set, hold the new value here, or the mode can only be read. |
| width | `"contained" \| "full"` | no | `'contained'` | How wide the content runs, in any `layout`: `contained` centres it at the contained width (1120px here, or `--ds-shell-contained-width` set on the layout); `full` runs it the whole width the mode leaves it. An app's working column, so it takes none of SiteLayout's site-scale `containedWidth` steps. `inset` no longer forces full width, as it did up to 1.32: pass `width="full"` for that edge-to-edge inset. |
| defaultWidth | `"contained" \| "full"` | no | `'contained'` | The content width the layout opens at when `width` is left to it. Defaults to `contained`. |
| onWidthChange | `((width: "contained" \| "full") => void)` | no |  | Fires when the content width is changed through its control. With `width` set, hold the new value here, or it can only be read. |
| height | `"page" \| "viewport"` | no | `'page'` | How tall the page runs. `page` lets the content grow and the page (or, inset, the surface) scroll. `viewport` holds the shell to the window's height at every width, for a screen whose panes scroll themselves (a board, a calendar, a mail client): the content column takes the height the mode leaves under the bar, and its last child grows to fill it. |
| size | `AppShellSize` | no | `'default'` | The density of the app's chrome, on the row-control scale: `default` draws the rail's rows and the bar's controls at 40px, `compact` at 32px. One setting for both, so they are always in step: the rail takes it, and so does an AppToolbar anywhere inside the layout (the `toolbar` slot included) that is given no `size` of its own. |
| defaultSize | `AppShellSize` | no | `'default'` | The density the layout opens at when `size` is left to it. Defaults to `default`. |
| onSizeChange | `((size: AppShellSize) => void)` | no |  | Fires when the density is changed through its control. With `size` set, hold the new value here, or it can only be read. |
| appearanceControls | `boolean` | no | `true` | Registers the shell's own settings as app controls (`rift-ds/behaviors/AppControls`), so an app's assistant and a connected agent can set them as a person would: the mode (`appearance.shell`), the density (`appearance.density`), the content width (`appearance.content`) and, with `theme="inherit"`, the colour mode (`appearance.mode`). Each is settable when its prop is left to the layout or has its `on…Change`. A choice made this way lasts until the page reloads unless you store it from the callback. Under no `AppControlsProvider` nothing is registered. |
| theme | `"inherit" \| "dark"` | no | `'dark'` | Colour scheme: 'dark' pins the layout to the dark theme (the historical behaviour and the default); 'inherit' drops the pin so the layout follows the surrounding data-theme like any other component. |
| linkComponent | `LinkComponent` | no |  | The component its links render with, such as Next.js's `Link`, so they navigate through the app's router; passed on to the AppSidebar rail. Wins over a LinkProvider's; a plain `<a>` when neither is set. |
| sidebarProps | `AppLayoutSidebarProps` | no |  | The rest of the AppSidebar rail's options, passed through as they are, so an app on AppLayout has the same rail as the templates and a chat: folding sections (`collapsibleSections`), a footer action, the top and footer slots, the profile's more button, the drawer's entries and labels. The props AppLayout sets itself (the sections, the profile, the active keys, `subNav`, the logo, `layout`, the expanded state, the link component and the rail's seat) are its own. |
| mainId | `string` | no | `'main'` | The id of the main region, the skip link's target. |
| skipLinkLabel | `string` | no | `'Skip to content'` | The skip link's text, the page's first stop, which jumps past the sidebar and toolbar to the content. Pass an empty string for none. |
| className | `string` | no | `''` | Additional CSS classes on outer wrapper |

## Keyboard

The rail is AppSidebar, which carries the layout’s keys. The layout adds only its skip link, a native link. AppSidebar's stories test these keys.

## Types

### AppLayoutSidebarProps

The AppSidebar options AppLayout passes through untouched (`sidebarProps`).

```ts
type AppLayoutSidebarProps = Omit<
  AppSidebarProps,
  | 'sections'
  | 'profile'
  | 'activeKey'
  | 'activeSubKey'
  | 'activeTertiaryKey'
  | 'subNav'
  | 'expanded'
  | 'defaultExpanded'
  | 'onExpandedChange'
  | 'logo'
  | 'logoText'
  | 'layout'
  | 'size'
  | 'floating'
  | 'fixed'
  | 'responsive'
  | 'linkComponent'
>;
```

### AppShellSize

The row-control scale an app shell's chrome is drawn at: `default` is 40px, `compact` 32px.

```ts
type AppShellSize = 'default' | 'compact';
```

### AppSidebarItem

Declared by AppSidebar: `get_component("AppSidebar")`.

### AppSidebarLayout

The three app shell modes, how the rail meets the page: edge to edge behind a hairline, floating as a card, or flush beside a raised inset surface.

```ts
type AppSidebarLayout = 'flush' | 'floating' | 'inset';
```

### AppSidebarProfile

```ts
interface AppSidebarProfile {
  /** User display name */
  name: string;
  /** The quiet second line under the name, usually the email. Left empty, the row shows the name alone */
  email?: string;
  /** Avatar image URL */
  avatarUrl?: string;
  /** A mark of its own in the avatar's place, such as a generated avatar; wins over `avatarUrl` */
  avatar?: React.ReactNode;
  /** The account's menu, such as its settings and signing out. Given, the block is an EntitySwitcher, the same trigger and panel as a switcher in `topSlot`, holding this account and these commands, and it keeps its mark on the collapsed rail */
  actions?: EntitySwitcherAction[];
}
```

### AppSidebarProps

The props of AppSidebar: `get_component("AppSidebar")`.

### AppSidebarSection

```ts
interface AppSidebarSection {
  /** The heading above the group. Optional for a single section and for the first; with more than one, give the rest their heading, so every group the gaps set apart is named. A section with `content` may name its own groups instead */
  category?: string;
  /** Nav items in this section. Pass an empty list for a section that is all `content` */
  items: AppSidebarItem[];
  /** Stable identity for the section's fold state, the key `collapsedSections` lists. Defaults to `category`; set it when the heading is translated or may change, or two headings share their text */
  id?: string;
  /**
   * The section's own content after its rows, for a rail whose content is
   * more than destinations (a chat's history). On the expanded rail it sits
   * under the section's fold, at the rail's expanded width; the collapsed
   * rail, which has no room for it, folds it away; in the drawer it follows
   * the section's rows on the first level. A function is told where it is
   * drawn, so its rows can close the drawer.
   */
  content?: React.ReactNode | ((context: AppSidebarSectionContext) => React.ReactNode);
  /** A button in the section's heading on the expanded rail, and a row after the section's rows in the drawer, such as a project list's add */
  action?: AppSidebarSectionAction;
  /**
   * Where the section sits on the rail: `start` stacks it under the ones before
   * it, from the top; `end` seats it at the foot of the rail, above the footer,
   * so controls (an Appearance group, say) stand apart from the pages. List end
   * sections last: they keep their order and stack upward from the foot. On a
   * rail too short for both, the gap closes and the rail's rows scroll as one list,
   * and the phone drawer lists every section in order.
   * @default 'start'
   */
  placement?: 'start' | 'end';
}
```

### AppSidebarSectionAction

Declared by AppSidebar: `get_component("AppSidebar")`.

### AppSidebarSectionContext

Declared by AppSidebar: `get_component("AppSidebar")`.

### EntitySwitcherAction

Declared by EntitySwitcher: `get_component("EntitySwitcher")`.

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

Types from other packages: `ComponentPropsWithRef` (react), `ElementType` (react), `Omit` (typescript), `ReactNode` (react).
