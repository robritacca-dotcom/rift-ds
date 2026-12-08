# Code diff

Unified diff view for code changes, with added, removed, and context lines.

Generated from the rift-ds registry and prop JSDoc, version 1.48.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: ai
- Import: `import { CodeDiff } from 'rift-ds';`
- Deep import: `import { CodeDiff } from 'rift-ds/components/CodeDiff/CodeDiff';`
- Rendering: server-renderable (no 'use client')
- Size: 1.1 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/code-diff
- Schema: https://rift-ds.com/schema/components/code-diff.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Code block](https://rift-ds.com/components/code-block.md) instead when the code is shown as it is, with no change to mark.

## CodeDiff props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| diff | `string` | yes |  | A unified-format diff body. Lines starting with `+` render as additions, `-` as removals, `@@ … |
| filename | `string` | no |  | Filename shown in a header bar above the diff, with an additions/deletions summary |
| showLineNumbers | `boolean` | no | `true` | Show the old and new line number gutters |
| diffLabel | `((filename?: string) => string)` | no | `` (filename: string \| undefined) => filename ? `Code diff: ${filename}` : 'Code diff' `` | Accessible name for the scrolling diff region, given the `filename` when there is one. Defaults to "Code diff: <filename>", or "Code diff" without one. |
| changeLabels | `Partial<CodeDiffChangeLabels>` | no |  | Visually hidden text announced before each changed line, so the change type is not carried by colour and the marker alone. Merged over the English defaults: `added` "Added line:", `removed` "Removed line:". |
| statsLabel | `((additions: number, deletions: number) => string)` | no | `` (additions: number, deletions: number) => `${additions} added, ${deletions} removed` `` | The header's additions and deletions summary as a screen reader hears it, given both counts; the visible `+3 -1` is hidden from assistive technology. Defaults to "3 added, 1 removed". |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

A focusable scroll region: the browser scrolls it with the arrow, Page, Home and End keys. Those keys belong to the platform, so no test of this library presses them.

## Types

### CodeDiffChangeLabels

The visually hidden text announced before a changed line, per change type.

```ts
interface CodeDiffChangeLabels {
  /** Announced before an added line */
  added: string;
  /** Announced before a removed line */
  removed: string;
}
```

Types from other packages: `Partial` (typescript).
