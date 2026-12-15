---
name: new-demo
description: Start a second demo beside the Rift demo (another business over fictional data that a person, its assistant and an agent over MCP can change). Use when asked to start a new demo. Reads the seams that are still Rift-specific and fixes them in the engine before the new demo's rows go in.
icon: add_box
displayDescription: "Starts another demo from a registry row and its own catalogue. Today the engine has a few Rift-specific seams; the recipe names them and fixes them in the engine first, so the second demo, and every one after it, is rows, not plumbing."
invoke: ["start a new demo for [X]","add a second demo","new demo"]
category: build
metadata:
  internal: true
---

# new-demo

**Read the plan first, every time.** Before any demo work, read `plans/master-plan.md` (the order of work, what is frozen, the open decisions) and `plans/ai-layer.md` (the design every demo change keeps). Check the change against the owner's three goals: first-party AI and MCP AI read and write consistently; the act of building guarantees it; the recipe stays consumable. If the master plan's current phase freezes this kind of change (Phase 1 adds no page, action or table), stop and say so before writing anything. When the work changes what the plan says, update the plan in the same change.

A demo is a registry row (`website/src/data/demos/registry.json`), its catalogue of actions, its ledger of fictional records and its pages. The Rift demo is the only one so far, so some seams still name it. Fix them in the engine first, one change, proved on the Rift demo with `eval:demos` and `eval:merchant` unchanged; then the new demo is rows.

## The seams to generalise first

- The chat route (`website/src/app/api/merchant-chat/route.ts`) and its context (`website/src/lib/merchant-chat-context.ts`) read `demoManifest("rift")`, the orders ledger and the assistant name from a closed list. They take the demo from the request instead.
- The MCP demo tools (`website/src/lib/demos/mcp.ts`, `rift.ts`) act on the orders catalogue and ledger. They take the demo's catalogue and ledger from the demo instead.
- The parts, pages and page titles the context accepts come from the Rift demo's row. They come from the request's demo.
- `DEMO_FOLDERS` in `scripts/validate-template-density.mjs` names the Rift demo's folders, so a second demo's pages would escape the Density rule. It reads the demo folders from the registry instead.

## Then the rows

1. The registry row: `id` (permanent: it is in every store code), `label`, `codePrefix`, `pitch`, `parts`, `pages`, `controls`, `instructions`, `workflows`, `starters`, `listed`.
2. Its catalogue, with `new-demo-action` for each action, and its ledger of fictional records.
3. Its pages, with `new-demo-page` for each.

## Check

Everything `new-demo-page` and `new-demo-action` check, for both demos, and two people on the two demos at once never see each other's changes.
