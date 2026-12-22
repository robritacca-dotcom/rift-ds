# Sub-nav panel

Secondary navigation column listing one section's pages, with group headings and one level of accordion nesting.

Generated from the rift-ds registry and prop JSDoc, version 1.61.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: layout
- Import: `import { SubNavPanel } from 'rift-ds';`
- Deep import: `import { SubNavPanel } from 'rift-ds/components/SubNavPanel/SubNavPanel';`
- Rendering: client component (declares 'use client')
- Size: 8.6 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/sub-nav-panel
- Schema: https://rift-ds.com/schema/components/sub-nav-panel.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Side nav](https://rift-ds.com/components/side-nav.md) instead when the links run several levels deep in a drawer or a long sidebar.

## SubNavPanel props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| items | `SubNavPanelItem[]` | yes |  | Items to list, optionally grouped with `group` and nested one level with `children` |
| title | `string` | no |  | Heading at the top of the panel, usually the label of the item that opened it. Also the panel's accessible name, after a native `aria-label`; with neither, the panel is named "Section navigation". Note: this shadows the native `title` tooltip attribute, which SubNavPanel does not expose. |
| activeKey | `string` | no |  | Key of the item for the current page. Its accordion parent starts open |
| defaultOpenKeys | `string[]` | no |  | Keys of the accordion rows open on first render, in addition to the active item's parent |
| onCollapse | `(() => void)` | no |  | Renders a collapse button beside the heading and calls this when it is pressed |
| collapseLabel | `string` | no |  | Accessible name of the collapse button. Defaults to "Collapse <title>", or "Collapse panel" when there is no title |
| onClose | `(() => void)` | no |  | Renders a close button (an X) beside the heading and calls this when it is pressed, for a panel laid over another, such as a setting's choices over a locked page panel: closing dismisses it rather than folding the panel away. Takes the place of the collapse button when both are given |
| closeLabel | `string` | no |  | Accessible name of the close button. Defaults to "Close <title>", or "Close panel" when there is no title |
| onBack | `(() => void)` | no |  | Renders a back row above the heading and calls this when it is pressed, for a host that drills into the panel as a screen of its own |
| backLabel | `string` | no | `'Back'` | Label of the back row |
| className | `string` | no | `''` | Additional CSS classes |
| linkComponent | `LinkComponent` | no |  | The component its links render with, such as Next.js's `Link`, so they navigate through the app's router. Wins over a LinkProvider's; a plain `<a>` when neither is set. |
| size | `AppShellSize` | no | `'default'` | The density of the rows, on the row-control scale: `default` rows are 40px, `compact` 32px with the small paragraph type. Beside an AppSidebar or inside an AppLayout it takes their size when it is given none, so the two columns stay at one density. |

## Keyboard

Every row is pressed by an automated test, in a left-to-right and a right-to-left layout.

The collapsible section follows the WAI-ARIA disclosure pattern (https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/).

| Key | What it does |
| --- | --- |
| Enter | Opens what it controls, and closes it when it is open. |
| Space | Does the same as Enter. |

## Types

### AppShellSize

The row-control scale an app shell's chrome is drawn at: `default` is 40px, `compact` 32px.

```ts
type AppShellSize = 'default' | 'compact';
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

### SubNavPanelItem

```ts
interface SubNavPanelItem {
  /** Unique key for this item */
  key: string;
  /** Display label */
  label: string;
  /** Renders the item as a real link to this URL instead of a button. Ignored when the item has children, whose row is the accordion toggle: only an AppSidebar top-level item with children is a link that also opens them */
  href?: string;
  /** Click handler — also fires on a link item, so a consumer can route client-side */
  onClick?: () => void;
  /** Trailing pill, e.g. unread items. A count takes the count badge colours; a word stays a quiet pill */
  badge?: string | number;
  /** A second line under the label, such as what a choice does */
  description?: string;
  /** Icon before the label: a Material Symbol name (string) or a custom element, such as a swatch */
  icon?: string | React.ReactNode;
  /** In a list of choices, whether this row is the chosen one: true carries the chosen mark, and either value sets `aria-pressed`. Picking a choice is an action, so the panel stays open */
  selected?: boolean;
  /** Group heading this item sits under; consecutive items sharing a group render beneath one heading */
  group?: string;
  /** Nested items — turns this row into an accordion. One level deep: grandchildren are not rendered */
  children?: SubNavPanelItem[];
}
```

Types from other packages: `ComponentPropsWithRef` (react), `ElementType` (react), `ReactNode` (react).
