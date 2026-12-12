# Document chip (Deprecated)

**Deprecated.** Use `AttachmentTile` instead.

A legacy one-row file reference, superseded by the attachment tile and kept for existing consumers.

Generated from the rift-ds registry and prop JSDoc, version 1.49.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: deprecated
- Import: `import { DocumentChip } from 'rift-ds';`
- Deep import: `import { DocumentChip } from 'rift-ds/components/DocumentChip/DocumentChip';`
- Rendering: server-renderable (no 'use client')
- Size: 1.5 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/document-chip
- Schema: https://rift-ds.com/schema/components/document-chip.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## DocumentChip props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| name | `string` | yes |  | File name, truncated with an ellipsis when it outgrows the tile. |
| fileType | `DocumentChipFileType` | no | `'generic'` | Document type — picks the leading Material Symbol. |
| icon | `string \| ReactNode` | no |  | Override the type icon — a Material Symbol name, or any custom element. |
| meta | `string` | no |  | Free-text metadata line, e.g. "1.2 MB" or "12 pages" — callers keep their own formatting. |
| progress | `number` | no |  | Upload progress, 0–100. While set, replaces the metadata line with a progress bar. |
| error | `string` | no |  | Error message — replaces the metadata line and colours the tile with the error pair. |
| size | `"default" \| "compact"` | no | `'default'` | Tile size. Compact drops the metadata line — name only — for dense composer rows. |
| onClick | `MouseEventHandler<HTMLButtonElement>` | no |  | Click handler — presence makes the chip body (icon + text) an interactive button. |
| onRemove | `(() => void)` | no |  | Remove handler — renders a trailing close button. |
| removeLabel | `string` | no | `'Remove file'` | Accessible label for the remove button. |
| progressLabel | `((name: string) => string)` | no | `` (fileName: string) => `Uploading ${fileName}` `` | Accessible name of the upload progress bar, given the file name. Defaults to "Uploading <name>". |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

Nothing here takes focus, so there are no keys. A test holds that.

## Types

### DocumentChipFileType

```ts
type DocumentChipFileType =
  | 'pdf'
  | 'doc'
  | 'sheet'
  | 'slide'
  | 'image'
  | 'code'
  | 'archive'
  | 'generic';
```

Types from other packages: `HTMLButtonElement` (typescript), `MouseEventHandler` (react), `ReactNode` (react).
