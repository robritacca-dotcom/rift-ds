---
name: new-demo
description: Start another demo beside the Rift demo and Fernwork Studio (another business over fictional data that a person, its assistant and an agent over MCP can change). Use when asked to start a new demo. Follows the engine Fernwork Studio proved: a registry row, a catalogue row, an app row and pages.
icon: add_box
displayDescription: "Starts another demo from a registry row and its own catalogue. The engine takes everything from the demo a request names, so a new demo is rows, not plumbing."
invoke: ["start a new demo for [X]","add a second demo","new demo"]
category: build
metadata:
  internal: true
---

# new-demo

**Read the plan first, every time.** Before any demo work, read `plans/master-plan.md` (the order of work, what is frozen, the open decisions) and `plans/ai-layer.md` (the design every demo change keeps). Fernwork Studio's work also reads `plans/studio-demo.md`, which owns that demo's order of work and status. Check the change against the owner's three goals: first-party AI and MCP AI read and write consistently; the act of building guarantees it; the recipe stays consumable. If the master plan's current phase freezes this kind of change, stop and say so before writing anything. When the work changes what the plan says, update the plan in the same change.

A demo is a registry row (`website/src/data/demos/registry.json`), its catalogue and record types (`website/src/lib/demos/catalogues.ts`), its working parts (`website/src/lib/demos/apps.ts`: its reads and its store's operations) and its pages. The chat route (`website/src/app/api/merchant-chat/route.ts`), its context (`website/src/lib/merchant-chat-context.ts`), the manifest (`website/src/lib/demos/manifest.ts`) and the MCP demo tools (`website/src/lib/demos/mcp.ts`) take all of it from the demo a request names (the store code's prefix, or the context's `demo`), and `scripts/validate-template-density.mjs` reads the demos' page folders from the registry. `website/src/lib/demos/apps.test.ts` fails a registry row without its catalogue and app row.

Its chat follows the reader with nothing to wire: `MerchantChatProvider` mounts the library's `ReaderFocusProvider`, so ticked rows and highlights are where Rift AI looks first, and so is the open record once its panel names it with `useReaderRecord`. Fernwork Studio sends its ticked rows in its own context, so it turns the library's off (`tickedRows={false}`). A demo whose records are not orders passes `follow`, one function that says which of its records each thing pointed at is (`website/src/components/demos/riftFocus.ts` is the example). Never listen for a selection or a tick in a page.

## Where the engine stands

The seams are closed (`plans/studio-demo.md`, rounds A1 to A3): a demo holds records of several linked entities, with created ids (`website/src/lib/demos/engine/records.ts`), and its actions take closed params (`website/src/lib/demos/engine/params.ts`). Fernwork Studio (`website/src/lib/demos/studio/`) is the reference for a demo beyond orders. Round A4 (the checks for both demos) is half done: what is open is step 1 of the master plan's sequence.

## Then the rows

1. The registry row: `id` (permanent: it is in every store code), `label`, `codePrefix`, `pitch`, `features` (the major features permissions are given over, `sensitive` for one an assistant asks before reading), `roles` (who can use it, each with a level for every feature; one role means everyone sees every feature), `parts`, `pages`, `controls`, `instructions`, `workflows`, `starters`, `listed`.
2. Its action rows in `website/src/lib/demos/action-rows.ts`, its activity lines in `website/src/lib/demos/log.ts`, its catalogue row in `website/src/lib/demos/catalogues.ts`, its app row in `website/src/lib/demos/apps.ts`, `new-demo-action` for each action, and its ledger of fictional records.
3. Its pages, with `new-demo-page` for each. Its Activity and Permissions pages are `DemoActivity` and `DemoPermissions` under the demo's own header (`website/src/components/demos/agentPages.tsx`), inside its `DemoAppProvider`: agents, permissions and the log come from the app framework with nothing else to write.

## Check

Everything `new-demo-page` and `new-demo-action` check, for every demo in `website/src/data/demos/registry.json`, and two people on two different demos at once never see each other's changes.
