# Selection card

Large option cards for high-visibility choices like settings and onboarding, with radio, checkbox or per-card toggle indicators.

Generated from the rift-ds registry and prop JSDoc, version 1.65.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: data-display
- Import: `import { SelectionCard } from 'rift-ds';`
- Deep import: `import { SelectionCard } from 'rift-ds/components/SelectionCard/SelectionCard';`
- Rendering: client component (declares 'use client')
- Size: 3.6 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/selection-card
- Schema: https://rift-ds.com/schema/components/selection-card.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Checkbox](https://rift-ds.com/components/checkbox.md) instead when the options are plain form fields and several can be chosen.
- Use [Radio button](https://rift-ds.com/components/radio-button.md) instead when the options are plain form fields and only one can be chosen.

## SelectionCard props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| mode | `"checkbox" \| "radio" \| "toggle"` | no | `'radio'` | Selection mode — radio (single), checkbox (multi), or toggle (each card is an on/off switch) |
| options | `SelectionCardOption[]` | yes |  | Available options |
| layout | `"grid" \| "list"` | no | `'list'` | How the cards are laid out: `list` stacks them, one to a row, and `grid` puts as many side by side as fit, each at least 240px wide, which suits cards with a picture (`media`). |
| value | `string \| string[]` | no |  | Currently selected value(s), controlled: a string for radio, a string[] otherwise. Leave undefined to let the group keep its own selection, seeded from `defaultValue`. |
| defaultValue | `string \| string[]` | no |  | Selected value(s) on first render when uncontrolled (`value` undefined). |
| onValueChange | `((value: string \| string[]) => void)` | no |  | Called with the next selection — a string in radio mode, an array otherwise |
| name | `string` | no |  | Form field name, also the group's aria-label when none is given. When set, each selected option's `value` submits with an enclosing form through a hidden input, repeated in checkbox and toggle modes as a set of native checkboxes does; a disabled option submits nothing. In a form, name the group with `aria-label` too, so a field key is never what a screen reader announces. |
| className | `string` | no | `''` | Additional CSS classes |
| onChange | `((value: string \| string[]) => void)` | no |  | Legacy change handler, kept for backwards compatibility. Deprecated: Use `onValueChange` instead. |

## Keyboard

Every row is pressed by an automated test, in a left-to-right and a right-to-left layout.

The cards follows the WAI-ARIA checkbox pattern (https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/).

| Key | What it does |
| --- | --- |
| Space | Ticks the box, or clears it when it is ticked. |

The cards in radio mode follows the WAI-ARIA radio group pattern (https://www.w3.org/WAI/ARIA/apg/patterns/radio/).

| Key | What it does |
| --- | --- |
| Tab | Moves focus into the group at one option, and out of the group on the next press. |
| Arrow Right | Moves to the next option and chooses it. The opposite arrow in a right-to-left layout. |
| Arrow Left | Moves to the previous option and chooses it. The opposite arrow in a right-to-left layout. |
| End | Moves to the last option and chooses it. |
| Home | Moves to the first option and chooses it. |

## Types

### SelectionCardOption

```ts
interface SelectionCardOption {
  /** Unique value for this option */
  value: string;
  /** Primary label */
  label: string;
  /** Optional description text below the label */
  description?: string;
  /** A mark at the card's start: a Material Symbol by name, or a node such as an `Icon`, an `Avatar`, a company's logo. Decorative: the label names it. */
  icon?: string | React.ReactNode;
  /** A picture of the choice across the top of the card, above its words: a drawing of a layout, a photograph, an `<img>`. Its corners are clipped to `--radius-200`, one step inside the card's. Decorative: the label names it. */
  media?: React.ReactNode;
  /**
   * Content at the end of the label's line, set apart from it: a price, a
   * plan's seat count, a figure. Read as part of the card's name.
   */
  meta?: React.ReactNode;
  /** A mark beside the label, such as a `Badge` saying "Current". Read as part of the card's name. */
  badge?: React.ReactNode;
  /** Whether this option is disabled */
  disabled?: boolean;
}
```

Types from other packages: `ReactNode` (react).
