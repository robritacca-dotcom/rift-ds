# Action card

A change an assistant proposes and the reader confirms, then the record of what happened, with Undo while it can be reversed.

Generated from the rift-ds registry and prop JSDoc, version 1.66.1. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: ai
- Import: `import { ActionCard } from 'rift-ds';`
- Deep import: `import { ActionCard } from 'rift-ds/components/ActionCard/ActionCard';`
- Rendering: server-renderable (no 'use client')
- Size: 2.7 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/action-card
- Schema: https://rift-ds.com/schema/components/action-card.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Decision row](https://rift-ds.com/components/decision-row.md) instead when the item sits in a list on the page, waiting on the reader’s yes or no.
- Use [Interrupt card](https://rift-ds.com/components/interrupt-card.md) instead when the run is paused on a tool call and there is no change to show.

## ActionCard props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| title | `ReactNode` | yes |  | What the change is, with how much it touches: "Cancel orders: 69 orders". Collides with the native `title` tooltip attribute on purpose: the card shows it. |
| detail | `ReactNode` | no |  | A quiet line under the title: what the change leaves alone, and why ("Left as they are: 2 already shipped"). |
| facts | `ActionReadoutFact[]` | no |  | What the change will do, a line each, as ActionReadout lists what one did: shown over Confirm, then kept, under the receipt, by the confirmed card. A blocked card shows them too; a dismissed or undone card is one row and shows none. Write them for the state the card is in. |
| steps | `ActionCardStep[]` | no |  | Several changes made together, in order: each a numbered section with its own facts, under one title and answered once ("Allow Rift AI to make these 2 changes?"). Shown over Confirm, kept by the confirmed card, and by a blocked one, which marks each step that is `blocked`. A dismissed or undone card is one row and shows none. For one change, use `facts`. |
| icon | `string \| ReactNode` | no |  | The mark trailing the title, at the card's top end in every state: a Material Symbol name, or your own element. |
| status | `ActionCardStatus` | no | `'proposed'` | Where the change stands. Fully controlled by design: the host makes the change, so it owns whether it was made. `proposed` offers Confirm and Dismiss; `blocked` says the reader's own settings stop it, with no way to confirm it here (give `actions` the way to those settings); the others are the card's record. Defaults to `proposed`. |
| receipt | `ReactNode` | no |  | What the confirmed card says was done: "69 orders cancelled". Defaults to the title. |
| tone | `"default" \| "destructive"` | no | `'default'` | The colour of Confirm: `destructive` for a change that takes something away (a cancellation, a refund). Defaults to `default`. |
| onConfirm | `(() => void)` | no |  | Called by Confirm. The host makes the change, then sets `status` to `confirmed`. |
| onDismiss | `(() => void)` | no |  | Called by Dismiss. The host sets `status` to `dismissed`; nothing changed. |
| onAlwaysAllow | `(() => void)` | no |  | Called by Always allow, between Confirm and Dismiss, shown only when this is set: the change waits on the reader's permission, so the card asks for it, and this answer makes the change and stops the asking. Word the other two to match: `title` the question ("Allow Rift AI to refund ORD-1000201?"), `confirmLabel` "Allow once", `dismissLabel` "Don't allow". |
| onUndo | `(() => void)` | no |  | Called by Undo, in a confirmed card's foot beside the read-out, shown only when this is set. The host reverses the change and sets `status` to `undone`. |
| children | `ReactNode` | no |  | The card's body, between its facts and its foot: any of the library's content a change needs shown before it is confirmed (a draft document, a message as it will read, a small table). Kept by the confirmed card and shown by a blocked one; a dismissed or undone card is one row and shows none. |
| actions | `ReactNode` | no |  | More actions for the foot, after Confirm and Dismiss, or after the read-out and before Undo, which is always last: the way to the page a change landed on, for instance. Compact Buttons, which the host words and wires. A dismissed or undone card is one row and shows none. |
| confirmLabel | `string` | no | `'Confirm'` | The Confirm button's words. Defaults to "Confirm". |
| dismissLabel | `string` | no | `'Dismiss'` | The Dismiss button's words. Not "Cancel", which beside a cancellation reads as the action itself. Defaults to "Dismiss". |
| alwaysAllowLabel | `string` | no | `'Always allow'` | The Always allow button's words. Defaults to "Always allow". |
| undoLabel | `string` | no | `'Undo'` | The Undo button's words. Defaults to "Undo". |
| confirmedLabel | `string` | no | `'Confirmed'` | The read-out where Confirm stood, at the foot of a confirmed card beside Undo. Defaults to "Confirmed". |
| dismissedLabel | `string` | no | `'Not changed'` | What a dismissed card says after its title. Defaults to "Not changed". |
| blockedLabel | `string` | no | `'Blocked'` | The read-out at the foot of a blocked card, where Confirm would stand, and the mark on each of its `steps` that is blocked. Defaults to "Blocked". |
| undoneLabel | `string` | no | `'Undone'` | What an undone card says after its title. Defaults to "Undone". |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

Every row is pressed by an automated test, in a left-to-right and a right-to-left layout.

The buttons follows the WAI-ARIA button pattern (https://www.w3.org/WAI/ARIA/apg/patterns/button/).

| Key | What it does |
| --- | --- |
| Enter | Activates the button. |
| Space | Activates the button. |

## Types

### ActionCardStatus

Where a proposed change stands.

```ts
type ActionCardStatus = 'proposed' | 'confirmed' | 'dismissed' | 'undone' | 'blocked';
```

### ActionCardStep

One change of several on a card: its words, what it does, and whether the reader's settings stop it.

```ts
interface ActionCardStep extends ActionReadoutStep {
  /** The reader's own settings stop this one: it is marked, so a blocked card says which of its changes is in the way. */
  blocked?: boolean;
}
```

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

Declared by ActionReadout: `get_component("ActionReadout")`.

Types from other packages: `ReactNode` (react).
