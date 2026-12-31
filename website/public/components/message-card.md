# Message card

A structured rich-content card embedded in a chat message, with media, title, body, and actions.

Generated from the rift-ds registry and prop JSDoc, version 1.72.1. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: ai
- Import: `import { MessageCard } from 'rift-ds';`
- Deep import: `import { MessageCard } from 'rift-ds/components/MessageCard/MessageCard';`
- Rendering: server-renderable (no 'use client')
- Size: 1.2 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/message-card
- Schema: https://rift-ds.com/schema/components/message-card.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## MessageCard props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| title | `string` | no |  | Card heading. Note: this shadows the native `title` tooltip attribute, which MessageCard does not expose. |
| description | `string` | no |  | One or two lines under the title. |
| media | `ReactNode` | no |  | Top media slot — an image or chart, inset from the card edges with its own rounded corners. |
| icon | `string \| ReactNode` | no |  | Small icon trailing the title at the row's end — a Material Symbol name, or any custom element. |
| meta | `string` | no |  | Free-text metadata line, e.g. a domain or date, so callers keep their own formatting. |
| actions | `ReactNode` | no |  | Action row rendered in a footer outside the body — small secondary or tertiary Buttons, mirroring ToolCall's actions footer. Each is an icon and the destination or action it names, with no verb in front ("Docs", never "Open docs"). The row keeps to one line: where the card is short of room the icons step aside and the words alone answer. |
| className | `string` | no | `''` | Additional CSS classes |
| children | `ReactNode` | no |  | Body content between the description and the footer — rich content, a Prose block, an AttachmentGroup. |

## Keyboard

Nothing here takes focus, so there are no keys. A test holds that.

Types from other packages: `ReactNode` (react).
