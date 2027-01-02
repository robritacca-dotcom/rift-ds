# Interrupt card

A human-in-the-loop checkpoint with a question from the agent and option buttons to decide.

Generated from the rift-ds registry and prop JSDoc, version 1.73.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: ai
- Import: `import { InterruptCard } from 'rift-ds';`
- Deep import: `import { InterruptCard } from 'rift-ds/components/InterruptCard/InterruptCard';`
- Rendering: server-renderable (no 'use client')
- Size: 3.0 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/interrupt-card
- Schema: https://rift-ds.com/schema/components/interrupt-card.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Question card](https://rift-ds.com/components/question-card.md) instead when the answer keeps the conversation going, sent as the next message.
- Use [Action card](https://rift-ds.com/components/action-card.md) instead when it asks to make one change it can show, with Undo after.

## InterruptCard props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| title | `string` | yes |  | The question, e.g. "Allow file edit?". Note: this shadows the native `title` tooltip attribute, which InterruptCard does not expose. |
| description | `string` | no |  | One line of context under the title. |
| icon | `string \| ReactNode` | no |  | A Material Symbol name trailing the title, or any custom element. No icon by default. |
| options | `InterruptCardOption[]` | no |  | The choices, rendered as buttons left to right. |
| onValueChange | `((value: string) => void)` | no |  | Fires with the chosen option's value. |
| value | `string` | no |  | The already-chosen value. When set, the card renders its answered state: the options go and a badge takes the icon's place at the title's end, worded as the decision made, in the status that choice records. |
| answeredLabel | `string` | no |  | Override the answered status badge's text (default: the chosen option's `answeredLabel`, then its label). |
| waitingLabel | `string` | no | `'Waiting for your decision'` | Visually hidden status announced while the card waits for a decision. Defaults to "Waiting for your decision". |
| className | `string` | no | `''` | Additional CSS classes |
| children | `ReactNode` | no |  | Detail slot between the description and the options — typically a `<ToolCall status="pending">` showing what wants to run. |
| bare | `boolean` | no | `false` | Strip the card chrome (fill, border, radius) when the card sits inside another panel that supplies the surface, such as AiButton's request panel. |

## Keyboard

Every row is pressed by an automated test, in a left-to-right and a right-to-left layout.

The buttons follows the WAI-ARIA button pattern (https://www.w3.org/WAI/ARIA/apg/patterns/button/).

| Key | What it does |
| --- | --- |
| Enter | Activates the button. |
| Space | Activates the button. |

## Types

### InterruptCardAnsweredVariant

The status an answered card records: an approval, one that holds only for now, a refusal, or none of them.

```ts
type InterruptCardAnsweredVariant = 'positive' | 'warning' | 'error' | 'neutral';
```

### InterruptCardOption

One choice the card offers, rendered as a Button in the options footer.

```ts
interface InterruptCardOption {
  /** Value passed to `onValueChange` when this option is chosen. */
  value: string;
  /** Button text, e.g. "Allow once". */
  label: string;
  /** The icon before the text, a Material Symbol name. An approval's options take the Permissions page's own: `check` for this once, `done_all` for always, `block` for a refusal. Shown where the card has room for every option's icon on one line, and on the status badge once this option is chosen, unless `answeredIcon` says otherwise. */
  icon?: string;
  /**
   * Visual weight: `primary` for the recommended choice, `secondary` (the
   * default) for the rest. `danger` is the legacy value from before colour
   * moved onto `tone`, and renders as `variant="secondary" tone="destructive"`.
   */
  variant?: 'primary' | 'secondary' | 'danger';
  /** Colour, passed to the option's Button: `destructive` for dangerous approvals. */
  tone?: 'default' | 'destructive';
  /**
   * The status the answered card's badge takes once this option is chosen.
   * Defaults to `positive` for a `primary` option, `error` for a destructive
   * one and `neutral` for the rest; set `error` on a refusal such as "Deny".
   */
  answeredVariant?: InterruptCardAnsweredVariant;
  /**
   * What the answered card's status badge says once this option is chosen,
   * written as the decision made rather than the button pressed, e.g.
   * "Denied" for "Deny". Defaults to `label`.
   */
  answeredLabel?: string;
  /**
   * A Material Symbol for the answered card's status badge once this option is
   * chosen, in place of its check or cross: the one a settings page shows the
   * same choice with, so the two read as one thing.
   */
  answeredIcon?: string;
}
```

Types from other packages: `ReactNode` (react).
