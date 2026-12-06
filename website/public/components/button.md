# Button

Primary, secondary and tertiary emphasis, each in a default, neutral or destructive tone, with icons, loading, and default and compact sizes.

Generated from the rift-ds registry and prop JSDoc, version 1.47.1. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: actions
- Import: `import { Button } from 'rift-ds';`
- Deep import: `import { Button } from 'rift-ds/components/Button/Button';`
- Rendering: client component (declares 'use client')
- Size: 1.7 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/button
- Schema: https://rift-ds.com/schema/components/button.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Icon button](https://rift-ds.com/components/icon-button.md) instead when the action is an icon alone and should name itself on hover.
- Use [Link](https://rift-ds.com/components/link.md) instead when the press takes the reader to another page, especially inside a sentence.

## Button props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| label | `string` | no | `'Button'` | Button text content. When it is absent, plain-text `children` stand in for it (with a development warning), and failing both the button reads "Button". |
| children | `ReactNode` | no |  | Plain text to use as the label when `label` is absent. Anything richer than text is ignored; prefer `label`. |
| iconLeft | `string \| ReactNode` | no |  | Icon for left side — Material Symbol name (string) or custom element (ReactNode) |
| iconRight | `string \| ReactNode` | no |  | Icon for right side — Material Symbol name (string) or custom element (ReactNode) |
| variant | `"destructive" \| "neutral" \| "primary" \| "secondary" \| "tertiary"` | no | `'primary'` | Emphasis: `primary` (filled), `secondary` (outlined) or `tertiary` (ghost). The colour is `tone`'s job. `neutral` and `destructive` are legacy values from before the split: `neutral` renders as `variant="primary" tone="neutral"` and `destructive` as `variant="secondary" tone="destructive"`. |
| tone | `"default" \| "destructive" \| "neutral"` | no | `'default'` | Colour, independent of emphasis. `default` carries the action colour, `neutral` the greys, `destructive` the danger colour. Tertiary is already grey, so `neutral` leaves it unchanged; a tertiary `destructive` takes the outlined look, since a danger action needs a visible edge. Left unset, a legacy `variant` (`neutral` or `destructive`) supplies the tone instead. |
| size | `"default" \| "compact"` | no | `'default'` | Button size |
| iconOnly | `boolean` | no | `false` | Draws the button holding only its icon, on an even box. The label stays as its accessible name. For an icon action that also names itself on hover, use IconButton, which wears a tooltip. |
| disabled | `boolean` | no |  | Whether the button is disabled |
| loading | `boolean` | no |  | Shows a spinner in the left icon slot and blocks interaction while an async action runs. Keeps the variant's full-colour appearance (unlike `disabled`) and sets `aria-busy` on the rendered element. |
| glass | `boolean` | no |  | Frosts the button for a busy ground (a shader, a photo, a chart): the page behind it is blurred, an outlined or ghost button takes the glass fill at rest and a filled one lets a little of the ground through its colour. Hover and press are the variant's own. Works on every `variant` and `tone`. |
| type | `"button" \| "submit" \| "reset"` | no | `'button'` | The button's native type. Defaults to `button`, so a button inside a form never submits it by accident; set `submit` on the form's submit button, or `reset`. Ignored when `href` renders a link. |
| href | `string` | no |  | Optional href — renders as <a> instead of <button> |
| target | `string` | no |  | Optional target attribute for links |
| rel | `string` | no |  | Optional rel attribute for links |
| linkComponent | `LinkComponent` | no |  | The component the link renders with, such as Next.js's `Link`, so it navigates through the app's router. Wins over a LinkProvider's; a plain `<a>` when neither is set. |
| ariaCurrent | `boolean` | no |  | Marks this link as the current page (adds aria-current="page") |
| className | `string` | no | `''` | Additional CSS classes |
| priority | `"destructive" \| "primary" \| "secondary" \| "tertiary"` | no |  | Legacy alias for `variant`. Deprecated: Use `variant` instead. |
| state | `"default" \| "active" \| "disabled" \| "hover"` | no |  | Documentation-only interaction state. Deprecated: Use `disabled` for the disabled state. Documentation-only affordance for rendering a *static* interaction state in Storybook and the showcase site. Real hover/active styling comes from CSS pseudo-classes and needs no prop — for docs, prefer `className="ds-button--hover"`. |
| icon | `string \| ReactNode` | no |  | Legacy alias for `iconLeft` — Material Symbol name (string) or custom element (ReactNode). Deprecated: Use `iconLeft` instead. |
| text | `boolean` | no | `true` | Legacy toggle for showing the text label. Deprecated: Use `iconOnly`, the spelling the button family shares. |

## Keyboard

Every row is pressed by an automated test, in a left-to-right and a right-to-left layout.

Follows the WAI-ARIA button pattern (https://www.w3.org/WAI/ARIA/apg/patterns/button/).

| Key | What it does |
| --- | --- |
| Enter | Activates the button. |
| Space | Activates the button. |

## Types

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
