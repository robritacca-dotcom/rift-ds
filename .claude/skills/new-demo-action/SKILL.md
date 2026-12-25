---
name: new-demo-action
description: Add an action to the Rift demo (a change a person, Rift AI and an agent over MCP can all make to its orders or its other records), written once as a catalogue row so every surface gets it with no plumbing touched. Use when asked to add an action, a bulk change, or "let the demo do X".
icon: bolt
displayDescription: "Adds one change to the Rift demo as a single catalogue row: the selection bar's button, Rift AI's proposal card, the agent's preview and apply over MCP, the How it works tables and the evals all follow from it. If anything else needs editing, the plumbing has a gap to fix first."
invoke: ["add a [X] action to the demo","let the demo [X] orders","new demo action"]
category: build
metadata:
  internal: true
---

# new-demo-action

**Read `agent-ready.md` first, every time.** It holds the rules every part of a demo keeps, and its last section, In this repository, says which plan to read next and what checks each rule. If the master plan's current phase freezes this kind of change, stop and say so before writing anything.

Add a change to the Rift demo's orders, or to any of its other records (products, customers, storefronts, accounts, saved reports, calendar plans), written once. The row is the whole feature: if a step below asks for an edit to a route, a tool, the store, the chat's prompt or the MCP server, stop: that is a gap in the plumbing, fixed in the engine first, never worked around in the action.

## Before you start

- Read `website/src/lib/order-actions.ts` (the catalogue) and `website/src/lib/demos/engine/actions.ts` (`defineAppAction`, the row's required fields).
- Decide what the action changes. One on orders may write `OrderEdit`'s `status`, `payment`, `shippedOn` and `refund`, each held to the ledger's own values by `sanitiseEdits`. One on any other record writes that kind's fields, the rows of `CATALOGUE_FIELDS` in `website/src/lib/demos/rift-catalogue.ts`.

## Steps

1. **The row.** In `ORDER_ACTIONS`, add the id to `OrderActionId` and a `defineAppAction` row with every field: `label`; `description` (when to use it, written for a model, at most 512 characters; the manifest refuses more); `done`; `confirm`; `verb`; `effect`; `icon` (a Material Symbol name written as a literal); `entity: "orders"`; `risk` (`safe` or `destructive`, which sets the card's tone and what an agent is told); `undo` (`"revert"`, or `{ irreversible: "<the reason a preview states>" }`); `skip` (the reason an order is left alone, or null); `apply` (the edit).
   Two more fields are its permission, and the type requires both (`website/src/lib/demos/engine/permissions.ts`): `needs`, `write` on every feature it changes and `read` on any other whose data its words show (the manifest refuses a feature the demo does not have); and `impact`, the most harm its worst use can do: `none` when it only adds something the person alone sees, `low` for an edit to such a thing or a record nobody acts on, `medium` for a change others may see or work from that Undo puts right, `high` for money that moves, prices changed across many, a core record deleted, or anything that cannot be undone. It sets where the action's permission starts: `high` on Ask first, where each change asks on its card to be allowed, and the rest on Always allow, where it is made at once and its card says what changed, with Undo.
   Every row also declares `asks`: what to ask when a request leaves it out, which record first and then the form's inputs, by the form's own labels and with only values the form takes. The `input`, `which` and `whatChanges` helpers in `website/src/lib/demos/rift-record-actions.ts` write them for a record (an order row uses `askWhichOrders` in `website/src/lib/order-actions.ts`), `extra` marks what a new record can do without, which is skipped and left blank, `usual` picks a value to start with only where one really is the usual, and `website/src/lib/demos/record-questions.test.ts` holds them. Never ask what a record already says of itself, and give the action one eval with the details said and one with them left out, both things a person running the business would ask.

   **On any other record**, the row goes in `RECORD_ACTIONS` in `website/src/lib/demos/rift-record-actions.ts` instead, its id in `RecordActionId`, written with that file's `row` helper (`adding`, `editing` and `deleting` cover the usual three), which fills in `entity`, `needs`, `risk` and `undo`. What it takes is `params`: closed kinds, or one short checked line where the person's own words are what is kept (a `text`, or `other` on a `choice` whose list is only a start). A new typed field is the owner's decision, and goes in `website/src/lib/demos/typed-text.ts`, in the list `website/src/lib/demos/engine/params.test.ts` holds (it fails on one not there) and on /privacy, all in the same change. A new field on a kind is a row of `CATALOGUE_FIELDS`, and that kind's add and edit actions take it at once, except a storefront's, which take only what the business decides (`SHOP_FIELDS`); where a new record should be asked for it, add it to the add action's `asks` too.
2. **A new field, only if it writes one.** For orders: add it to `OrderEdit`, to `sanitiseEdits` (validated against the ledger's choices), and, if a person needs to see it change, a fact in `readoutFor`. A status or payment change is already a fact.
3. **The control that performs it.** In `website/src/data/demos/registry.json`, add the id to the `actions` of every control row that performs it (the selection bar, Rift AI's proposal card). The manifest refuses an action no control performs.

A param that names another record (a project, a client) is a `record` param in `website/src/lib/demos/studio/actions.ts`, never a list of ids: its choices are read from the ledger as it stands, so a record added this visit can be named. An action whose callers in words may send something its form never does (a length of time in place of an end) says so in `shorthand`, whose doc comment in the same file owns the rule. An action that makes a record gives its kind a row in `website/src/lib/demos/studio/kinds.ts`, which owns the shape of its id and its page.

An action that does another's work (makes the record another action makes, or runs its row in `then`) names it in `uses`, so blocking that one blocks this one too. An action that is another one only when some value is given (an edit that sets a price is also a price change) names it in `also` (read by the Rift demo; Fernwork Studio's rows have no such case yet), a function of its params, so it takes that action's permission as well: asked where that one asks, blocked where it is blocked. Add its row to the "a change that is also another action's" tests in `website/src/lib/demos/record-round-trip.test.ts`.

## What follows with no edit

Its permission: the button, Rift AI's proposal and an agent's preview are offered and refused by `needs`, each change asks to be allowed or is made at once as its permission says, and AI permissions, under Settings, lists it (`website/src/lib/demos/app.ts` declares them to the app framework, `rift-ds/app`). What happens next, refuse, ask, confirm or make it at once, is one decision, `nextActionStep` in `src/chat/permissions.ts`, read by the card, the server and an agent alike: never work it out a second way. Its line in the activity log, with who, through what, when and what it changed.

The toast a change lands with, worded from the row's `done` (`website/src/components/templates/MerchantSales/orderToast.tsx`; for Rift AI and an agent, `website/src/components/demos/riftActivity.tsx` gives it the Activity line's words, and none when the reader is already looking at the change); the selection bar's button and its confirm (for a record, its table's row menu and bar, and its page and panel, through `website/src/components/demos/RecordActions.tsx`); Rift AI's tool, prompt and proposal card; sequences that include it; `demo_overview`, `demo_preview`, `demo_apply` and `demo_undo` with their native confirm; the How it works tables; and for an action on orders, the round-trip test (it alone, and paired with every other order action as a sequence) and `eval:demos`'s generated case. An action on any other record needs both by hand: a row of `GIVEN` in `website/src/lib/demos/record-round-trip.test.ts` (a kind's add action needs one only when it takes typed words), and a case in `evals/demos/record-cases.mjs`, filed under its rule of `spec.md` the same way as every other (`vars.rule` when it tests more than doing what was asked). A change to what Rift AI must do starts in `spec.md`, whose last section says how.

## In Fernwork Studio

An action there is a row of `website/src/lib/demos/studio/actions.ts`, and two things do not follow from it: a case in `studioReadout` (`website/src/lib/demos/studio/records.ts`) for what its card shows, and a case in `website/src/lib/demos/studio/round-trip.test.ts` (the types ask for it). Its eval case is written by hand in `evals/demos/cases.mjs`. Every case is filed under a rule of `spec.md` by its description (`evals/demos/rules.mjs`): where none of the patterns there fits, or a nearer one would misfile it, give the case its rule in `vars.rule`, or the run stops.

## Check

- `npx vitest run --project site` (the round trips cover it) and the website's type-check.
- `node scripts/generate-site-icons.mjs` if the icon is new, then `node scripts/validate-generated-files.mjs`.
- `npm run eval:demos` and `npm run eval:merchant` against the dev server.
- Ask Rift AI for it on a ticked order, and an agent over MCP (`demo_preview`, then `demo_apply`).
- Make it from the bar, from Rift AI and from an agent: one made by hand lands with Show, then Undo; an agent's, or Rift AI's with the chat closed, with Activity, Chat and Undo; and Rift AI's with the chat open with no toast, since its card says it (`agent-ready.md` rule 5). Rift AI's cards say what changed, from → to ( `/labs/chat-cards` shows every card part).
