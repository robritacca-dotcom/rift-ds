---
name: new-demo-workflow
description: Add a named workflow to the Rift demo, a sequence of its existing actions in order that Rift AI and an agent propose as one change, answered once and undone together. Use when asked to add a workflow, a multi-step change, or "let the demo do X then Y".
icon: playlist_play
displayDescription: "Adds a named sequence of the demo's actions as one registry row. Rift AI proposes it on one card, an agent previews and applies it as one step over MCP, one Undo takes it all back, and the eval tests it from its row."
invoke: ["add a [X] workflow to the demo","let the demo [X] then [Y]","new demo workflow"]
category: build
metadata:
  internal: true
---

# new-demo-workflow

**Read the plan first, every time.** Before any demo work, read `plans/master-plan.md` (the order of work, what is frozen, the open decisions) and `plans/ai-layer.md` (the design every demo change keeps). Fernwork Studio's work also reads `plans/studio-demo.md`, which owns that demo's order of work and status. Check the change against the owner's three goals: first-party AI and MCP AI read and write consistently; the act of building guarantees it; the recipe stays consumable. If the master plan's current phase freezes this kind of change, stop and say so before writing anything. When the work changes what the plan says, update the plan in the same change.

A workflow is a sequence of actions the catalogue already has, run in order, each on the records as the step before leaves them (the library's `planSequence`). It is a row, never a tool: if it needs a change the catalogue cannot make, add that action first with `new-demo-action`.

## Steps

1. **The row.** In `website/src/data/demos/registry.json`, add to the demo's `workflows`: `id`, `label`, `description` (what it does and when to use it, for a model and a person, at most 512 characters) and `steps`, two to four action ids in order. The manifest refuses a step that is not an action. A step is an id alone, so a workflow suits actions on orders that take nothing. One over other records, or over an action with params, needs `steps` to carry them and a case of its own in `evals/demos/cases.mjs` first: that is a gap in the engine to fill, not a row to add.
2. **A starter, if it is worth offering.** A line in the demo's `starters` that asks for it in a person's words.

## In Fernwork Studio

A workflow there is a row of `website/src/lib/demos/studio/actions.ts`, not of the registry's `workflows`, because its steps cross several kinds of record:

1. **The row**, as `new-demo-action` writes one: what it edits (`apply`) or makes (`creates`). Add `find` when it finds its own records (everything overdue), and `then` for the steps after its own, over the record it made.
2. **Its words**: a case in `studioReadout` (`website/src/lib/demos/studio/records.ts`).
3. **Its control** in the registry's `controls`, where a person starts it.
4. **Its tests**: a case in `website/src/lib/demos/studio/round-trip.test.ts` (the types ask for it) and in `evals/demos/cases.mjs`.

It previews, applies and undoes as one change on every surface, and needs no tool, card or route edit.

## What follows with no edit

Rift AI is told it (the manifest's workflows) and proposes it with `propose_order_sequence`: one card, one answer (none asked when every step is on Always allow), one Undo. An agent reads it in `demo_overview` and previews it with `demo_preview`'s `steps`; `demo_apply` makes it whole or not at all, with the native confirm where the client has one; `demo_undo` takes it all back. `eval:demos` asks for it by name on an order every step changes.

## Check

- `npx vitest run --project site` (the manifest test builds it).
- `npm run eval:demos` against the dev server.
- Ask Rift AI for it by name on a ticked order; Allow once; Undo.
