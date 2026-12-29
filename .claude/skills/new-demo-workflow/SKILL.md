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

**This is the Shop's shape.** A workflow is a named row of the Shop's registry, which the framework has no equal for: `rift-ds/app` makes several changes on one card (`propose_changes`), but an app declares no named sequence. On a demo built on the framework alone (the Family demo, the Hospital demo) a workflow cannot be added this way.

**Read `agent-ready.md` first, every time.** It holds the rules every part of a demo keeps, and its last section, In this repository, says which plan to read next and what checks each rule. If the master plan freezes this kind of change, stop and say so before writing anything.

A workflow is a sequence of actions the catalogue already has, run in order, each on the records as the step before leaves them (the library's `planSequence`). It is a row, never a tool: if it needs a change the catalogue cannot make, add that action first with `new-demo-action`.

## Steps

1. **The row.** In `website/src/data/demos/registry.json`, add to the demo's `workflows` (the Rift demo has no such list today, so the first workflow starts it, beside `starters`): `id`, `label`, `description` (what it does and when to use it, for a model and a person, at most 512 characters) and `steps`, two to four action ids in order. The manifest refuses a step that is not an action. A step is an id alone, so a workflow suits actions on orders that take nothing. One over other records, or over an action with params, needs `steps` to carry them and a case of its own in `evals/demos/cases.mjs` first: that is a gap in the engine to fill, not a row to add.
2. **A starter, if it is worth offering.** A line in the demo's `starters` that asks for it in a person's words.

## What follows with no edit

Rift AI is told it (the manifest's workflows) and proposes it with the engine's `propose_changes`: one card, one answer (none asked when every step is on Always allow), one Undo. An agent reads it in `demo_overview` and previews it with `demo_preview`'s `steps`; `demo_apply` makes it whole or not at all, with the native confirm where the client has one; `demo_undo` takes it all back. `eval:demos` asks for it by name on an order every step changes.

## Check

- `npx vitest run --project site` (the manifest test builds it).
- the new row's cases of `npm run eval:demos` once against the dev server (`--filter-pattern`), and the full eval before a ship.
- Ask Rift AI for it by name on a ticked order; Allow once; Undo.
