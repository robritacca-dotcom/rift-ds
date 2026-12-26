# Mention

An inline reference to an entity or a skill, with the menu that @ or / opens while typing or from a composer button and the tag it leaves in the message.

Generated from the rift-ds registry and prop JSDoc, version 1.67.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: ai
- Import: `import { Mention } from 'rift-ds';`
- Deep import: `import { Mention } from 'rift-ds/components/Mention/Mention';`
- Rendering: client component (declares 'use client')
- Size: 2.4 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/mention
- Schema: https://rift-ds.com/schema/components/mention.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Mention props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| trigger | `string` | no | `'@'` | The character that opened the mention, drawn a step quieter than the name. |
| className | `string` | no | `''` | Additional CSS classes |
| children | `ReactNode` | no |  | The name: a person, a file, a skill. |

## MentionMenu props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| items | `MentionItem[]` | yes |  | The items to list, already filtered and ordered. |
| activeId | `string` | no |  | The `id` of the highlighted item: the one Enter would choose. |
| onActiveChange | `((id: string) => void)` | no |  | Fires with an item's `id` when the pointer moves onto it. |
| onSelect | `((item: MentionItem) => void)` | no |  | Fires with the item a person chose. Note: this replaces the native `onSelect` text-selection event, which MentionMenu does not expose. |
| query | `string` | no | `''` | The text typed so far. The part of each label that matches it is drawn stronger. |
| label | `string` | no | `'Suggestions'` | Accessible name for the list. |
| emptyText | `ReactNode` | no |  | Shown in place of the list when `items` is empty. Without it an empty menu renders nothing. |
| className | `string` | no | `''` | Additional CSS classes |

## MentionText props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| text | `string` | yes |  | The plain text, exactly as it was typed or sent. |
| sources | `MentionSource[]` | yes |  | The sources whose items count as mentions in this text. |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

The list of suggestions is driven from the field it belongs to: the arrow keys move, Enter chooses and Escape closes. The component's own stories test these keys.

## Types

### MentionItem

One thing a person can reference: a teammate, a file, a skill.

```ts
type MentionItem = {
  /** Stable identity, unique within its source. */
  id: string;
  /** The name shown in the menu and written after the trigger. */
  label: string;
  /** A quieter second phrase on the row: a role, a path. */
  description?: string;
  /** Leading mark, decorative: a Material Symbol name or any node. */
  icon?: string | React.ReactNode;
  /** Extra words the filter matches. */
  keywords?: string[];
  /** Listed but not choosable. */
  disabled?: boolean;
};
```

### MentionSource

Everything one trigger character opens: `@` for entities, `/` for skills.

```ts
type MentionSource = {
  /** The single character that opens this source. */
  trigger: string;
  /** The items it offers. */
  items: MentionItem[];
  /** Finds items for what is typed, spaces included, when `items` would be too long. */
  search?: (query: string) => MentionItem[];
  /** Reads an unlisted item off the start of a text. */
  match?: (text: string) => MentionItem | null | undefined;
  /** Accessible name for this source's menu. */
  label?: string;
  /** A Composer button opening this list with a search; `icon` defaults to the trigger, `label` to the source's. */
  button?: { icon?: string | React.ReactNode; label?: string };
};
```

Types from other packages: `ReactNode` (react).
