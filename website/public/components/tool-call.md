# Tool call

The record of one tool invocation, with its arguments and result behind a disclosure.

Generated from the rift-ds registry and prop JSDoc, version 1.73.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: ai
- Import: `import { ToolCall } from 'rift-ds';`
- Deep import: `import { ToolCall } from 'rift-ds/components/ToolCall/ToolCall';`
- Rendering: client component (declares 'use client')
- Size: 1.6 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/tool-call
- Schema: https://rift-ds.com/schema/components/tool-call.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## ToolCall props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| name | `string` | yes |  | The tool that was invoked, shown in monospace. |
| status | `ToolCallStatus` | no | `'success'` | Where the call has got to. Drives the colour, the indicator, and the default status text. |
| summary | `string` | no |  | One line describing this particular call, e.g. the target path or query. |
| duration | `string` | no |  | How long the call took, e.g. "1.2s". Free text, so callers keep their own formatting. |
| statusLabel | `string` | no |  | Override the status text shown beside the indicator. |
| open | `boolean` | no |  | Open state for controlled use. Pair with `onOpenChange`. |
| defaultOpen | `boolean` | no | `false` | Open state for uncontrolled use. |
| onOpenChange | `((open: boolean) => void)` | no |  | Fires whenever the panel opens or closes. |
| actions | `ReactNode` | no |  | Controls for a call awaiting a decision — allow, deny, always allow. Rendered outside the collapsible panel, so approving never requires expanding the call first. The row keeps to one line: where the card is short of room the icons step aside and the words alone answer. |
| className | `string` | no | `''` | Additional CSS classes |
| children | `ReactNode` | no |  | The call's arguments and result. |

## Keyboard

Every row is pressed by an automated test, in a left-to-right and a right-to-left layout.

The collapsible section follows the WAI-ARIA disclosure pattern (https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/).

| Key | What it does |
| --- | --- |
| Enter | Opens what it controls, and closes it when it is open. |
| Space | Does the same as Enter. |

## Types

### ToolCallStatus

```ts
type ToolCallStatus = 'pending' | 'running' | 'success' | 'error';
```

Types from other packages: `ReactNode` (react).
