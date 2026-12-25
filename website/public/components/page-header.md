# Page header

The top of a page: its breadcrumb, mark, title, description and actions, folding the actions under the text when narrow.

Generated from the rift-ds registry and prop JSDoc, version 1.64.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: layout
- Import: `import { PageHeader } from 'rift-ds';`
- Deep import: `import { PageHeader } from 'rift-ds/components/PageHeader/PageHeader';`
- Rendering: server-renderable (no 'use client')
- Size: 6.5 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/page-header
- Schema: https://rift-ds.com/schema/components/page-header.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Section title](https://rift-ds.com/components/section-title.md) instead when the heading opens a section within a page rather than the page itself.

## PageHeader props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| title | `ReactNode` | yes |  | The page's title, its heading. Note: this shadows the native `title` tooltip attribute, which PageHeader does not expose. |
| description | `ReactNode` | no |  | A sentence under the title on what the page is for or what it holds. |
| media | `ReactNode` | no |  | A mark for what the page is about, such as a company's logo or a person's Avatar: it stands before the title, with the description under the title and never under the mark. Decorative beside the name, so hide it from assistive tech unless it says more. |
| breadcrumb | `BreadcrumbItem[]` | no |  | The trail above the title, from the top of the app to this page; the last item is this page and takes no `href`. It keeps to one line: the levels that do not fit fold behind an ellipsis button. |
| breadcrumbFromBar | `boolean` | no | `false` | Shows the breadcrumb only while the app bar has handed it the trail: an AppToolbar with `leadingOverflow="page"` in the same AppLayout, too narrow to show it whole (and always on a phone, 600px and under). Wider, the bar carries the trail and the header starts at its title. |
| breadcrumbMoreLabel | `string` | no | `'Show the levels between'` | Accessible name of the button that lists the breadcrumb's folded levels, where the row is too narrow for them all. |
| actions | `ReactNode` | no |  | The page's own actions at the end of the title row: one primary Button, a secondary or two. On a narrow page they take the row under the text. |
| headingLevel | `1 \| 2` | no | `1` | The heading's place in the outline. The page's title is its `h1`; a header inside a tab or a pane can be an `h2`. |
| linkComponent | `LinkComponent` | no |  | The component the breadcrumb's links render with, such as Next.js's `Link`, so they navigate through the app's router; a plain `<a>` when unset. This component can render on the server, so it never reads a LinkProvider: pass the prop even under one. |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

Its breadcrumb links and the actions passed in are native links and buttons, reached with Tab. Those keys belong to the platform, so no test of this library presses them.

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
