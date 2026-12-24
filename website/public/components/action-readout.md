# Action readout

What a confirmed change did: a title over a list of facts, worked out from the records as they were just before it.

Generated from the rift-ds registry and prop JSDoc, version 1.63.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: ai
- Import: `import { ActionReadout } from 'rift-ds';`
- Deep import: `import { ActionReadout } from 'rift-ds/components/ActionReadout/ActionReadout';`
- Rendering: server-renderable (no 'use client')
- Size: 1.0 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/action-readout
- Schema: https://rift-ds.com/schema/components/action-readout.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## ActionReadout props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| title | `ReactNode` | yes |  | What was done, with how much: "69 orders cancelled". Collides with the native `title` tooltip attribute on purpose: the readout shows it. |
| facts | `ActionReadoutFact[]` | no |  | What it did, a line each: the status it moved, the money it touched, who it reached. |
| steps | `ActionReadoutStep[]` | no |  | Several changes made together, in order: each a numbered section with its own facts, as ActionCard stacks them. |
| icon | `string \| ReactNode` | no |  | A leading mark beside the title: a Material Symbol name, or your own element. |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

Nothing here takes focus, so there are no keys. A test holds that.

## Types

### ActionReadoutFact

One line of a readout: what it measures and its value, already written in the reader's locale.

```ts
interface ActionReadoutFact {
  /** What it measures: "Refunded". */
  label: string;
  /** Its value: "$101,137 across 52 orders". */
  value: React.ReactNode;
}
```

### ActionReadoutStep

One change of several: its words, and what it does.

```ts
interface ActionReadoutStep {
  /** What this one is: "Refund ORD-1000201", or "1 order refunded" once made. It is numbered for you. */
  title: React.ReactNode;
  /** What it does, a line each. */
  facts?: ActionReadoutFact[];
}
```

Types from other packages: `ReactNode` (react).
