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

**Read the plan first, every time.** Before any demo work, read `plans/master-plan.md` (the order of work, what is frozen, the open decisions) and `plans/ai-layer.md` (the design every demo change keeps). Check the change against the owner's three goals: first-party AI and MCP AI read and write consistently; the act of building guarantees it; the recipe stays consumable. If the master plan's current phase freezes this kind of change, stop and say so before writing anything. When the work changes what the plan says, update the plan in the same change.

A demo is a registry row (`website/src/data/demos/registry.json`), its catalogue and record types (`website/src/lib/demos/catalogues.ts`), its working parts (`website/src/lib/demos/apps.ts`: its reads and its store's operations) and its pages. The chat route (`website/src/app/api/merchant-chat/route.ts`), its context (`website/src/lib/merchant-chat-context.ts`), the manifest (`website/src/lib/demos/manifest.ts`) and the MCP demo tools (`website/src/lib/demos/mcp.ts`) take all of it from the demo a request names (the store code's prefix, or the context's `demo`), and `scripts/validate-template-density.mjs` reads the demos' page folders from the registry. `website/src/lib/demos/apps.test.ts` fails a registry row without its catalogue and app row.

## The seams still open

Read `plans/studio-demo.md` (Phase 1) for where they stand. Until round A2 lands:
- The store's operations (`website/src/lib/demos/rift.ts`) and the chat's proposal tools plan over one ledger of orders. A demo with other records needs records and several linked record types in the engine first (round A2), and actions with inputs (round A3).

## Then the rows

1. The registry row: `id` (permanent: it is in every store code), `label`, `codePrefix`, `pitch`, `parts`, `pages`, `controls`, `instructions`, `workflows`, `starters`, `listed`.
2. Its catalogue row in `website/src/lib/demos/catalogues.ts`, its app row in `website/src/lib/demos/apps.ts`, `new-demo-action` for each action, and its ledger of fictional records.
3. Its pages, with `new-demo-page` for each.

## Check

Everything `new-demo-page` and `new-demo-action` check, for both demos, and two people on the two demos at once never see each other's changes.
