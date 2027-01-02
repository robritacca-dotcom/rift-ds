# Action card

A change an assistant proposes and the reader confirms, then the record of what happened, with Undo while it can be reversed.

Generated from the rift-ds registry and prop JSDoc, version 1.73.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: ai
- Import: `import { ActionCard } from 'rift-ds';`
- Deep import: `import { ActionCard } from 'rift-ds/components/ActionCard/ActionCard';`
- Rendering: server-renderable (no 'use client')
- Size: 3.8 kB gzipped with everything it imports, peer dependencies not counted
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
| facts | `ActionReadoutFact[]` | no |  | What the change will do, a line each, as ActionReadout lists what one did: shown over the answers, then kept, under the receipt, by the confirmed card. A blocked card shows them too; a dismissed or undone card is one row and shows none. Write them for the state the card is in. |
| steps | `ActionCardStep[]` | no |  | Several changes made together, in order: each a numbered section with its own facts, under one title and answered once ("Allow Rift AI to make these 2 changes?"). Shown over the answers, kept by the confirmed card, and by a blocked one, which marks each step that is `blocked`. A dismissed or undone card is one row and shows none. For one change, use `facts`. |
| icon | `string \| ReactNode` | no |  | The mark trailing the title while the card asks, and on the one-row dismissed and undone records: a Material Symbol name, or your own element. A confirmed or blocked card shows its status badge in that place instead, and a confirmed card laid out as a `row` shows its check. |
| status | `ActionCardStatus` | no | `'proposed'` | Where the change stands. Fully controlled by design: the host makes the change, so it owns whether it was made. `proposed` offers its answers (Allow once and Don’t allow); `blocked` says the reader's own settings stop it, with no way to confirm it here (give `actions` the way to those settings); the others are the card's record. Defaults to `proposed`. |
| layout | `"row" \| "card"` | no | `'card'` | The shape of a confirmed card. `row` draws it as one row, the height of a closed ToolCall: a check, what was done, and its `actions` and Undo at the row's end, with no facts, steps or body. For something done that moved no record and needs no reading: a page opened. The other statuses draw as they do in `card`, the default. |
| receipt | `ReactNode` | no |  | What the confirmed card says was done: "69 orders cancelled". Defaults to the title. |
| tone | `"default" \| "destructive"` | no | `'default'` | The colour of the button that makes the change: `destructive` for a change that takes something away (a cancellation, a refund). Defaults to `default`. |
| onConfirm | `(() => void)` | no |  | Called by the button that makes the change (Allow once). The host makes the change, then sets `status` to `confirmed`. |
| onDismiss | `(() => void)` | no |  | Called by the button that turns it down (Don’t allow). The host sets `status` to `dismissed`; nothing changed. |
| onAlwaysAllow | `(() => void)` | no |  | Called by Always allow, between Confirm and Dismiss, shown only when this is set: the change waits on the reader's permission, so the card asks for it, and this answer makes the change and stops the asking. `title` is then the question ("Allow Rift AI to refund ORD-1000201?"). |
| onUndo | `(() => void)` | no |  | Called by Undo, the last button of a confirmed card's foot, shown only when this is set. The host reverses the change and sets `status` to `undone`. |
| children | `ReactNode` | no |  | The card's body, between its facts and its foot: any of the library's content a change needs shown before it is confirmed (a draft document, a message as it will read, a small table). Kept by the confirmed card and shown by a blocked one; a dismissed or undone card is one row and shows none. |
| actions | `ReactNode` | no |  | More actions for the foot, after the answers, or before Undo, which is always last: the way to the page a change landed on, for instance. Compact Buttons, which the host words and wires, each an icon and the destination or action it names, with no verb in front ("Orders", never "Go to Orders"). The foot keeps to one line: where the card is short of room the icons step aside and the words alone answer. A dismissed or undone card is one row and shows none. |
| confirmLabel | `string` | no | `'Allow once'` | The words of the button that makes the change. Defaults to "Allow once": the card's answers are worded as the permission they give, in every app, so a card and the Permissions page say the same thing. |
| dismissLabel | `string` | no | `'Don’t allow'` | The words of the button that turns the change down. Not "Cancel", which beside a cancellation reads as the action itself. Defaults to "Don’t allow". |
| alwaysAllowLabel | `string` | no | `'Always allow'` | The Always allow button's words. Defaults to "Always allow". |
| confirmIcon | `string \| null` | no | `'check'` | The icon on the button that makes the change, a Material Symbol name: the single check of a yes for this once. A card whose answers are other words (Send) names its own, and `null` shows none. Defaults to `check`. Shown where the card has room for every answer's icon on one line; in a narrower card the words alone answer. |
| alwaysAllowIcon | `string \| null` | no | `'done_all'` | The icon on Always allow: the Permissions page's own for that setting. Defaults to `done_all`; `null` shows none. Shown where the card has room for every answer's icon on one line; in a narrower card the words alone answer. |
| dismissIcon | `string \| null` | no | `'block'` | The icon on the button that turns the change down: the Permissions page's own for Blocked. Defaults to `block`; `null` shows none. Shown where the card has room for every answer's icon on one line; in a narrower card the words alone answer. |
| confirmedIcon | `string` | no | `'check'` | The icon on a confirmed card's status badge: `done_all` for an answer that always allows, as the Permissions page marks it. Defaults to `check`. |
| undoLabel | `string` | no | `'Undo'` | The Undo button's words. Defaults to "Undo". |
| confirmedLabel | `string` | no | `'Allowed once'` | What a confirmed card's status says, on the badge at its title's end: the answer that was given. Defaults to "Allowed once"; a change made with nothing asked says "Done". In `layout="row"` it is not shown: it is only part of the card's accessible name. |
| dismissedLabel | `string` | no | `'Not allowed'` | What a dismissed card says after its title. Defaults to "Not allowed". |
| blockedLabel | `string` | no | `'Blocked'` | What a blocked card's status says, on the badge at its title's end, and the mark on each of its `steps` that is blocked. Defaults to "Blocked". |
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
