# Instructions

Step-by-step guidance with numbered badges, connecting lines, and horizontal layout.

Generated from the rift-ds registry and prop JSDoc, version 1.48.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: data-display
- Import: `import { Instructions } from 'rift-ds';`
- Deep import: `import { Instructions } from 'rift-ds/components/Instructions/Instructions';`
- Rendering: server-renderable (no 'use client')
- Size: 0.8 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/instructions
- Schema: https://rift-ds.com/schema/components/instructions.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Timeline](https://rift-ds.com/components/timeline.md) instead when the entries are a history or a process told in order, each with a time or a title.

## Instructions props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| title | `string` | no |  | Instructions title, rendered as a heading above the steps. Note: this shadows the native `title` tooltip attribute, which Instructions does not expose. |
| steps | `InstructionStep[]` | yes |  | Array of instruction steps |
| size | `"default" \| "compact"` | no | `'default'` | Component size |
| direction | `"horizontal" \| "vertical"` | no | `'vertical'` | Layout direction |
| numbered | `boolean` | no | `true` | What a step without an `icon` shows in its badge: its number when true (the default), a small dot when false. A step's own `icon` always wins. |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

Nothing here takes focus, so there are no keys. A test holds that.

## Types

### InstructionStep

```ts
interface InstructionStep {
  /** Step label/title */
  label: string;
  /**
   * What the step says under its label. Plain text is set as a paragraph;
   * markup (a code block, a figure, a list) is set as a block the step holds.
   */
  description?: React.ReactNode;
  /** Optional custom icon — Material Symbol name (string) or custom element (ReactNode); defaults to step number */
  icon?: string | React.ReactNode;
}
```

Types from other packages: `ReactNode` (react).
