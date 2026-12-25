# Question card

An agent's question with answers to pick or type: one or several, a set asked a step at a time, kept as a record once answered.

Generated from the rift-ds registry and prop JSDoc, version 1.66.1. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: ai
- Import: `import { QuestionCard } from 'rift-ds';`
- Deep import: `import { QuestionCard } from 'rift-ds/components/QuestionCard/QuestionCard';`
- Rendering: client component (declares 'use client')
- Size: 10.0 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/question-card
- Schema: https://rift-ds.com/schema/components/question-card.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Interrupt card](https://rift-ds.com/components/interrupt-card.md) instead when the run is paused on a tool call until the reader allows or denies it.

## QuestionCard props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| questions | `QuestionCardQuestion[]` | yes |  | The questions, asked one at a time when there is more than one. |
| values | `QuestionCardAnswer[]` | no |  | The answers already given. When set, the card renders its answered state and stops taking input: the options stay where they were, the picked ones marked and the rest dimmed, so the record of the choice stays in place. An empty array records a skip. |
| onValuesChange | `((answers: QuestionCardAnswer[]) => void)` | no |  | Fires with every question's answer once the last one is given. |
| onSkip | `(() => void)` | no |  | Fires when the person declines with nothing answered. Once a question of a set is answered, skipping the others sends what was given through `onValuesChange`, the rest empty. Its presence is what shows the Skip button. |
| disabled | `boolean` | no | `false` | The moment to answer has passed: the options stay on screen, dimmed and inert, under a line saying so. |
| labels | `Partial<QuestionCardLabels>` | no |  | Replacement copy for the words the card draws itself. |
| className | `string` | no | `''` | Additional CSS classes |

## QuestionSummary props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| items | `QuestionSummaryItem[]` | yes |  | The questions and their answers, in the order they were asked. |
| missingLabel | `string` | no | `'No answer'` | What stands in the answer's place for a question left without one. |
| variant | `"plain" \| "card"` | no | `'card'` | `card` draws the summary in its own hairline frame, as a set's record under the reply that asked it. `plain` drops the frame, for a surface that brings its own, such as the message bubble that sent the answers. |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

The digits pick an option by its position, and Enter or Space choose the focused one. A lone question answers on the pick, and on its button in a set, with several answers to pick, or with one already suggested. The component's own stories test these keys.

## Types

### QuestionCardAnswer

What the person answered to one question.

```ts
interface QuestionCardAnswer {
  /** The `id` of the question answered. */
  questionId: string;
  /** The `value` of every option picked, in the options' order. */
  values: string[];
  /** The text written in the "Something else" field, when it was used. */
  other?: string;
}
```

### QuestionCardLabels

Every word the card draws itself.

```ts
interface QuestionCardLabels {
  /** The last row, when `other` is set. */
  other: string;
  /** The placeholder of the field it opens. */
  otherPlaceholder: string;
  /** Sends the answers. */
  submit: string;
  /** Moves to the next question. */
  next: string;
  /** Moves back a question. */
  back: string;
  /** Declines a lone question, or passes over one question of a set. */
  skip: string;
  /** Declines the whole set, or what is left of it once something is answered. Defaults to "Skip all". */
  skipAll?: string;
  /** Shown once skipped. */
  skipped: string;
  /** Shown when the moment to answer passed. */
  unanswered: string;
  /** The step count by a set's heading. */
  step: (current: number, total: number) => string;
  /** Above a one-answer question's options. */
  chooseOne: string;
  /** Above a several-answer question's options, from its `min` and `max`. */
  chooseMany: (min: number, max: number, total: number) => string;
  /** Under the option `defaultValue` picked. Defaults to "Suggested". */
  suggested?: string;
  /** Read aloud after each option picked. Defaults to "(chosen)". */
  chosen?: string;
}
```

### QuestionCardOption

One answer a question offers.

```ts
interface QuestionCardOption {
  /** Stable identifier reported in the answer's `values`. */
  value: string;
  /** The answer as the person would say it, e.g. "Next.js". One line. */
  label: string;
  /** A quiet second line under the label: what choosing it means. */
  description?: string;
}
```

### QuestionCardQuestion

One question the card asks.

```ts
interface QuestionCardQuestion {
  /** Stable identifier reported in the answer's `questionId`. */
  id: string;
  /** The question in a few words, e.g. "Which framework?". Always the options' accessible name. */
  prompt: string;
  /** `single` takes one option, `multi` any number of them. */
  mode?: 'single' | 'multi';
  /** The answers on offer, in order. Empty, with `other`, makes the card a text field. */
  options: QuestionCardOption[];
  /** Offer a last "Something else" row that opens a text field. */
  other?: boolean;
  /** Shows Skip on this question alone; its answer comes back empty. */
  optional?: boolean;
  /** `single` only: the `value` picked to start with, marked as a suggestion. */
  defaultValue?: string;
  /** `multi` only: the fewest options that make an answer. Defaults to 1. */
  min?: number;
  /** `multi` only: the most options that can be picked. Defaults to all of them. */
  max?: number;
}
```

### QuestionSummaryItem

One question in a summary, and what was answered to it.

```ts
interface QuestionSummaryItem {
  /** The question, as it was asked. */
  prompt: string;
  /** Every answer given, as the person would say each one. Empty when none was. */
  answers: string[];
}
```

Types from other packages: `Partial` (typescript).
