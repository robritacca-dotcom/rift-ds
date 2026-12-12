# Accordion

Collapsible content sections for organising related information.

Generated from the rift-ds registry and prop JSDoc, version 1.49.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: data-display
- Import: `import { Accordion } from 'rift-ds';`
- Deep import: `import { Accordion } from 'rift-ds/components/Accordion/Accordion';`
- Rendering: client component (declares 'use client')
- Size: 0.6 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/accordion
- Schema: https://rift-ds.com/schema/components/accordion.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Tabs](https://rift-ds.com/components/tabs.md) instead when one section shows at a time, picked from a row of labels.

## Accordion props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| items | `AccordionItem[]` | yes |  | List of accordion items |
| multiple | `boolean` | no | `false` | Allow multiple items open at once |
| expanded | `string[]` | no |  | IDs of the expanded items, for a controlled accordion. Leave it undefined to let the component keep its own open state, seeded from `defaultExpanded`. |
| defaultExpanded | `string[]` | no | `[]` | IDs of initially expanded items when the accordion is uncontrolled |
| onExpandedChange | `((expanded: string[]) => void)` | no |  | Called with the IDs of the expanded items after the user opens or closes one |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

Every row is pressed by an automated test, in a left-to-right and a right-to-left layout.

Follows the WAI-ARIA accordion pattern (https://www.w3.org/WAI/ARIA/apg/patterns/accordion/).

| Key | What it does |
| --- | --- |
| Enter | Opens a closed section, and closes an open one. |
| Space | Does the same as Enter. |

## Types

### AccordionItem

```ts
interface AccordionItem {
  /** Unique identifier */
  id: string;
  /** Header text */
  title: string;
  /** Body content */
  content: React.ReactNode;
}
```

Types from other packages: `ReactNode` (react).
