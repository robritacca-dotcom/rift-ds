# Banner

Full-width status strip for page-level announcements, with an action slot and optional dismissal.

Generated from the rift-ds registry and prop JSDoc, version 1.47.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: feedback
- Import: `import { Banner } from 'rift-ds';`
- Deep import: `import { Banner } from 'rift-ds/components/Banner/Banner';`
- Rendering: server-renderable (no 'use client')
- Size: 0.6 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/banner
- Schema: https://rift-ds.com/schema/components/banner.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Alert](https://rift-ds.com/components/alert.md) instead when the message belongs to one part of the page and sits in the content beside it.

## Banner props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| variant | `"error" \| "info" \| "positive" \| "warning" \| "neutral"` | no | `'info'` | Status variant determines colour and default icon |
| title | `string` | no |  | Short leading emphasis before the body text. Deliberately shadows the native `title` attribute — a banner never needs a hover tooltip. |
| children | `ReactNode` | no |  | Banner body content — a single line of text, rendered inside the banner's paragraph |
| icon | `string \| ReactNode` | no |  | Custom icon override — Material Symbol name (string) or custom element (ReactNode) |
| action | `ReactNode` | no |  | Action slot on the trailing edge, for a compact Button or link |
| dismissible | `boolean` | no | `false` | Whether the banner shows a dismiss button |
| onDismiss | `(() => void)` | no |  | Callback when the dismiss button is clicked |
| dismissLabel | `string` | no | `'Dismiss banner'` | Accessible name of the dismiss button. |
| align | `"center" \| "start"` | no | `'start'` | Horizontal alignment of the banner content |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

Nothing here takes focus, so there are no keys. A test holds that.

Types from other packages: `ReactNode` (react).
