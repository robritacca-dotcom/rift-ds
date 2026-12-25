---
name: new-demo
description: Start another demo beside the Rift demo (another business over fictional data that a person, its assistant and an agent over MCP can change). Use when asked to start a new demo. Follows the engine the Rift demo runs on: a registry row, a catalogue row, an app row and pages.
icon: add_box
displayDescription: "Starts another demo from a registry row and its own catalogue. The engine takes everything from the demo a request names, so a new demo is rows, not plumbing."
invoke: ["start a new demo for [X]","add a second demo","new demo"]
category: build
metadata:
  internal: true
---

# new-demo

**Read `agent-ready.md` first, every time.** It holds the rules every part of a demo keeps, and its last section, In this repository, says which plan to read next and what checks each rule. If the master plan freezes this kind of change, stop and say so before writing anything.

A demo is a registry row (`website/src/data/demos/registry.json`), its catalogue and record types (`website/src/lib/demos/catalogues.ts`), its working parts (`website/src/lib/demos/apps.ts`: its reads and its store's operations) and its pages. The chat route (`website/src/app/api/merchant-chat/route.ts`), its context (`website/src/lib/merchant-chat-context.ts`), the manifest (`website/src/lib/demos/manifest.ts`) and the MCP demo tools (`website/src/lib/demos/mcp.ts`) take all of it from the demo a request names (the store code's prefix, or the context's `demo`), and `scripts/validate-template-density.mjs` reads the demos' page folders from the registry. `website/src/lib/demos/apps.test.ts` fails a registry row without its catalogue and app row.

Its chat follows the reader with nothing to wire: `MerchantChatProvider` mounts the library's `ReaderFocusProvider`, so ticked rows and highlights are where Rift AI looks first, and so is any docked panel, by its title, with the record's id once the panel names it with `useReaderRecord`. A demo whose records are not orders passes `follow`, one function that says which of its records each thing pointed at is (`website/src/components/demos/riftFocus.ts` is the example). Never listen for a selection or a tick in a page.

## Where the engine stands

The engine takes a demo that is not about orders: it holds records of several linked entities, with created ids (`website/src/lib/demos/engine/records.ts`), and its actions take closed params (`website/src/lib/demos/engine/params.ts`). The chat route, its context and the manifest have only the Rift demo to serve today, so where one of them names its tables or actions, a second demo's app row is where that moves to first.

## Then the rows

1. The registry row: `id` (permanent: it is in every store code), `label`, `codePrefix`, `pitch`, `features` (the major features permissions are given over, `sensitive` for one an assistant asks before reading), `roles` (who can use it, each with a level for every feature; one role means everyone sees every feature; `account` is the person's name in the rail, optional), `parts`, `pages`, `controls`, `instructions`, `workflows`, `starters`, `listed`.
2. Its action rows in `website/src/lib/demos/action-rows.ts`, its activity lines in `website/src/lib/demos/log.ts`, its catalogue row in `website/src/lib/demos/catalogues.ts`, its app row in `website/src/lib/demos/apps.ts`, `new-demo-action` for each action, and its ledger of fictional records.
3. Its pages, with `new-demo-page` for each. Its Activity and Permissions pages are `DemoActivity` and `DemoPermissions` under the demo's own header (`website/src/components/demos/agentPages.tsx`), inside its `DemoAppProvider`: agents, permissions and the log come from the app framework with nothing else to write.

## Check

Everything `new-demo-page` and `new-demo-action` check, for every demo in `website/src/data/demos/registry.json`, and two people on two different demos at once never see each other's changes.
