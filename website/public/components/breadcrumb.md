# Breadcrumb

Hierarchical navigation trail showing the user's location within the site, folding its middle levels behind a button when the row is narrow.

Generated from the rift-ds registry and prop JSDoc, version 1.62.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: navigation
- Import: `import { Breadcrumb } from 'rift-ds';`
- Deep import: `import { Breadcrumb } from 'rift-ds/components/Breadcrumb/Breadcrumb';`
- Rendering: server-renderable (no 'use client')
- Size: 5.8 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/breadcrumb
- Schema: https://rift-ds.com/schema/components/breadcrumb.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Breadcrumb props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| items | `BreadcrumbItem[]` | yes |  | Ordered list of breadcrumb items |
| maxItems | `number` | no |  | Maximum visible items before collapsing (min 2: first + last) |
| overflow | `"wrap" \| "collapse"` | no | `'wrap'` | What a trail too long for its row does. `wrap` (the default) runs it on to a second line. `collapse` keeps it on one: the levels in the middle fold behind an ellipsis button that lists them as links, the first level and the current page staying in view, and the current page is cut with an ellipsis only when it cannot fit alone. Use it wherever the row can be narrow: a phone, an app bar, a side panel. It fills its row to measure it, and `maxItems` still caps how many levels show. |
| moreLabel | `string` | no | `'Show the levels between'` | Accessible name of the button that lists the folded levels, with `overflow="collapse"`. |
| className | `string` | no | `''` | Additional CSS classes |
| ariaLabel | `string` | no |  | Legacy accessible-name prop for the nav landmark. Deprecated: Pass the native `aria-label` attribute instead. |
| linkComponent | `LinkComponent` | no |  | The component its links render with, such as Next.js's `Link`, so they navigate through the app's router; a plain `<a>` when unset. This component can render on the server, so it never reads a LinkProvider: pass the prop even under one. |

## Keyboard

Every row is pressed by an automated test, in a left-to-right and a right-to-left layout.

Follows the WAI-ARIA link pattern (https://www.w3.org/WAI/ARIA/apg/patterns/link/).

| Key | What it does |
| --- | --- |
| Enter | Follows the link. |

The button that lists the folded levels follows the WAI-ARIA disclosure pattern (https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/).

| Key | What it does |
| --- | --- |
| Enter | Opens what it controls, and closes it when it is open. |
| Space | Does the same as Enter. |

## Types

### BreadcrumbItem

```ts
interface BreadcrumbItem {
  /** Display label */
  label: string;
  /** Link href — omit for the current / last item */
  href?: string;
  /**
   * A mark before the label: a Material Symbol by name, or a node such as a
   * company's logo, an `Icon` at size `500`. Decorative. With
   * `overflow="collapse"` the first level keeps its icon when its label no
   * longer fits, so where the trail starts is always in view.
   */
  icon?: string | React.ReactNode;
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
