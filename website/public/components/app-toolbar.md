# App toolbar

The bar along the top of an app’s page: its trail, the search, icon controls, a secondary action, the AI button and a primary action, folding as it narrows.

Generated from the rift-ds registry and prop JSDoc, version 1.62.1. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: layout
- Import: `import { AppToolbar } from 'rift-ds';`
- Deep import: `import { AppToolbar } from 'rift-ds/components/AppToolbar/AppToolbar';`
- Rendering: client component (declares 'use client')
- Size: 19.5 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/app-toolbar
- Schema: https://rift-ds.com/schema/components/app-toolbar.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Table toolbar](https://rift-ds.com/components/table-toolbar.md) instead when the bar sits over a table and holds its search, filters and view settings.
- Use [Schedule toolbar](https://rift-ds.com/components/schedule-toolbar.md) instead when the bar sits over a calendar, stepping through days, weeks and months.
- Use [Toolbar](https://rift-ds.com/components/toolbar.md) instead when the controls act on a canvas or a view and sit together in one pill.

## AppToolbar props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| leading | `ReactNode` | no |  | What leads the bar, before the search: the page's Breadcrumb, usually, when the bar runs above the page and the page header leaves its trail to it. It never folds; it gives up room as the bar narrows, after the spacer. Drawn as given while `loading` too, since it is the page's, not the bar's: pass a placeholder of your own if it waits on data. |
| leadingOverflow | `"page" \| "clip"` | no | `'clip'` | What `leading` does when the bar is too narrow to show it whole beside its controls (and always on a phone, 600px and under). `clip` keeps it in the bar, clipped from its start so the page it ends on stays in view; `page` hands it to the page, whose PageHeader shows the same trail (`breadcrumbFromBar`), and takes it back when there is room again. |
| searchPlacement | `"center" \| "start" \| "end"` | no | `'start'` | Where the search sits. `start` (the default) leads the bar, after any `leading` content. `center` holds it at the middle of the bar whatever stands either side, a fixed 320px field, while the bar is wide enough (960px) to keep it clear of both; narrower, it falls back to the start. `end` seats it just before the icon controls, where the folded search's icon sits, as a site's header carries its search beside its controls. |
| onSearch | `MouseEventHandler<HTMLButtonElement>` | no |  | Opens the app's search, usually a CommandPalette. When given, the bar starts with a search field, never narrower than a usable field, folded to its icon when the bar is narrow. The field is a CommandPaletteTrigger the bar draws itself: pass this handler rather than seating a trigger of your own beside the bar, which the bar cannot fold. |
| searchLabel | `string` | no | `'Search or ask anything'` | The search field's prompt and accessible name. Default "Search or ask anything". |
| searchKeys | `string` | no | `'mod+k'` | The shortcut the search field shows, in the shortcut grammar. The palette owns the key itself; this only draws it. |
| searchGlass | `boolean` | no | `false` | Frosts the search field, in both its forms, for a bar that rides over a busy ground (a map or a shader under the top of the page), so its prompt reads over it. The other controls are ghost buttons and draw no fill. |
| actions | `AppToolbarAction[]` | no | `[]` | The icon controls at the end, borderless: notifications, a calendar, help, settings. On a narrow bar, or one too narrow for how many there are, every one after the first moves into a More menu, except those that open a panel or are links, and except when only one could move, which stays in the bar. |
| onChat | `MouseEventHandler<HTMLButtonElement>` | no |  | Opens the app's AI chat. When given, an AiButton follows the icon controls, folded to its icon when the bar is narrow. |
| chatLabel | `string` | no | `'Ask AI'` | The AI chat button's label. Default "Ask AI". |
| chatIcon | `string \| ReactNode` | no |  | The AI chat button's icon: a Material Symbol name or a node, such as the product's own mark. Default `auto_awesome`. |
| chatState | `AgentStatusState` | no | `'idle'` | What the agent behind the AI button is doing, in AgentStatus's vocabulary, so the button can show it working. |
| chatExpanded | `boolean` | no |  | Whether the chat the AI button opens is open now, announced as the button's expanded state. |
| primaryAction | `AppToolbarPrimaryAction` | no |  | The page's primary action, last in the row: a primary Button with a leading icon, the AI button's size, folded to its icon when the bar is narrow. |
| secondaryAction | `AppToolbarSecondaryAction` | no |  | A secondary action before the AI button: a secondary Button with a leading icon, the AI button's size, folded to its icon when the bar is narrow, opening its `panel` when it has one. |
| size | `"default" \| "compact"` | no | `'default'` | The size of every control in the bar, on the row-control scale: `default` is 40px, `compact` 32px. The search, the icon controls, the AI button and the primary action always share one height. Inside an AppLayout the bar takes the layout's `size` when it is given none, so the bar and the rail stay at one density. |
| linkComponent | `LinkComponent` | no |  | The component the actions' links render with, such as Next.js's `Link`, so they navigate through the app's router. Wins over a LinkProvider's; a plain `<a>` when neither is set. |
| toolbarLabel | `string` | no | `'App toolbar'` | The bar's accessible name. Default "App toolbar". |
| moreLabel | `string` | no | `'More'` | The More menu button's name, shown when the bar is narrow. Default "More". |
| className | `string` | no | `''` | Additional CSS classes on the bar |
| loading | `boolean` | no | `false` | Draws the bar as placeholders while the app loads: each control the bar was given becomes a shape of its size, folding with the bar's width as the control would, so nothing moves when the controls arrive. |
| loadingLabel | `string` | no | `'Loading'` | Accessible name announced while `loading`. Default "Loading". |

## Keyboard

Tab moves through its controls in order; each control, the More menu among them, keeps its own keys. Those keys belong to the platform, so no test of this library presses them.

## Types

### AgentStatusState

```ts
type AgentStatusState =
  | 'idle'
  | 'thinking'
  | 'working'
  | 'waiting'
  | 'done'
  | 'error';
```

### AppToolbarAction

One of the bar's icon controls, drawn as a borderless IconButton.

```ts
interface AppToolbarAction {
  /** Stable id for the action. */
  id: string;
  /** Material Symbol name (string) or custom element. */
  icon: string | React.ReactNode;
  /** What the action does: the button's accessible name, its tooltip, and its row in the More menu. */
  label: string;
  /** Runs the action. Not called when the action has a `menu` or a `panel`, which its press opens instead. */
  onSelect?: () => void;
  /**
   * Makes the control a link to this address instead, such as the settings
   * page. A link never folds into the More menu, since a menu row is not a
   * link.
   */
  href?: string;
  /**
   * A panel the button opens below it, such as a NotificationCenter. The
   * panel draws its own surface; the bar gives it the floating edge. An
   * action with a panel never folds into the More menu, since a menu row
   * cannot open one.
   */
  panel?: React.ReactNode;
  /**
   * Choices the button opens in a DropdownMenu below it, for a setting picked
   * from the bar (the theme, the colour mode, a layout). Folded into the More
   * menu, they are its row's sub-menu. The bar does not register the choices
   * for an app's assistant: whatever owns the setting does, with
   * `useAppControl`. Ignored when the action has a `panel` or an `href`.
   */
  menu?: DropdownMenuEntry[];
  /** Holds the action unavailable, in its seat or as its row in the More menu. */
  disabled?: boolean;
  /** A count or dot on the button, such as unread notifications. */
  badge?: number | string | true;
}
```

### AppToolbarAgent

An outside agent shown on the toolbar's secondary action, drawn by AiButton.

```ts
interface AppToolbarAgent {
  /** The agent's mark: its host's logo, or a StatusDot in the state's colour for an agent with none. */
  logo: React.ReactNode;
  /** What the agent is doing, on the button's ring. */
  state?: AgentStatusState;
  /** The colour its ring wears, as any CSS colour (AiButton's `ringColor`). */
  ringColor?: string;
}
```

### AppToolbarPrimaryAction

The bar's one primary action: a primary Button with a leading icon, last in the row.

```ts
interface AppToolbarPrimaryAction {
  /** What the action does: the button's label, and its name when the bar folds it to its icon. */
  label: string;
  /** Material Symbol name (string) or custom element, leading the label. */
  icon: string | React.ReactNode;
  /** Runs the action. */
  onSelect?: () => void;
}
```

### AppToolbarSecondaryAction

The bar's one secondary action: a secondary Button with a leading icon,
before the AI button, for a control the page offers beside its assistant
(connecting an outside agent, say). With `panel` it opens that panel below
it, as an icon control's does.

```ts
interface AppToolbarSecondaryAction {
  /** What the action does: the button's label, and its name when the bar folds it to its icon. */
  label: string;
  /** Material Symbol name (string) or custom element, leading the label. */
  icon: string | React.ReactNode;
  /** Runs the action. */
  onSelect?: () => void;
  /** Content the button opens in a Popover below it, padded by the popover as any popover's content is (unlike an icon control's panel, which is a card that draws its own surface). */
  panel?: React.ReactNode;
  /** The panel's accessible name, when the button's label is too short to name it. Defaults to `label`. */
  panelLabel?: string;
  /**
   * An agent connected from outside, over MCP for instance, that this action
   * stands for. Set, the action draws as an AiButton wearing the agent's
   * `logo` in place of `icon`, with its `state` on the button's ring in the
   * agent's `ringColor` (AiButton's own props), in both the wide and the
   * folded form, so the bar shows the outside agent at work beside its own
   * assistant without reading as it.
   */
  agent?: AppToolbarAgent;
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

### Shortcut

A shortcut in the grammar above, such as `mod+k`, `shift+?` or `g i`.

```ts
type Shortcut = string;
```

Types from other packages: `ComponentPropsWithRef` (react), `ElementType` (react), `HTMLButtonElement` (typescript), `MouseEventHandler` (react), `ReactNode` (react).
