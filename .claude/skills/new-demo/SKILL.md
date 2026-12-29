---
name: new-demo
description: Start another demo beside the Rift demo (another business over fictional data that a person, its assistant and an agent over MCP can change). Use when asked to start a new demo. Follows the engine the Rift demo runs on: a registry row, a catalogue row, an app row and pages.
icon: add_box
displayDescription: "Starts another demo as an app of the framework: its features, records, actions and pages are declared once, and its assistant, permissions, activity and MCP follow with no tool written by hand."
invoke: ["start a new demo for [X]","add a second demo","new demo"]
category: build
metadata:
  internal: true
---

# new-demo

**Read `agent-ready.md` first, every time.** It holds the rules every part of a demo keeps, and its last section, In this repository, says which plan to read next and what checks each rule. If the master plan freezes this kind of change, stop and say so before writing anything.

**Its chat is on the engine's rails.** The route is `createChatHandler({ app })` and nothing else generic: no tool, card, card button or context of its own for something the engine does (`open_page`, `use_control`, a change's card, the page receipt, a chart, a question). If the demo needs the engine to do something new or better, change the engine (`src/chat/`, `src/app/`) and its test first, so the site chat and every other demo get it in the same change.

**A demo is a first-class consumer, never a quick one-off.** Build it on `rift-ds/app` the way a project outside this repo would (the Family demo is the reference). The only code a demo owns is what is about its own business. If its assistant, its pages or its agents need something generic the framework does not give (a tool, a card, a chart, a control), stop and add it to the framework (`src/app/`, with a test in `src/app/app.test.ts`), its scaffold (`src/cli/templates/framework/` and `src/cli/templates/feature/`), `agent-ready.md` and `/docs/agents` (`website/src/app/docs/agents/page.tsx`) first, in one change; never write it in the demo's route. Dogfood the result as a consumer would have it: through the framework alone.

## The framework shape

What the Family demo has, each of which a new demo needs (the Hospital demo is a second reference, with no `tables.ts` and no `table-command` route):

1. `website/src/lib/demos/<demo>/features.ts`: its records (`defineEntity`, with `page` for a kind that has a place of its own), its features (`defineFeature`, each action an `entity.action({…})`), and `defineApp` with `pages`, a row for every page that is not a feature's own. Beside it `server.ts`, `store.ts`, `visitor.ts` and `tables.ts`.
2. Routes under `website/src/app/api/demos/<demo>/`: `app` (`createAppHandler`), `chat` (`createChatHandler({ app })`, with no `tools` of its own), `mcp` (`createAppMcpHandler`), `code` and `table-command`, each behind the demo guardrails.
3. `bridge.ts` and the demo's listing in `website/src/lib/demos/mcp.ts`, so the site's `demo_*` tools reach it by a code.
4. Pages under `website/src/app/demo/<demo>/` and components under `website/src/components/demos/<demo>/`, inside one `AppControlsProvider`, with `AppLive` mounted and the chat's `context` from `useAppChatContext`. Every press carries a reach mark (`scripts/validate-demo-reach.mjs`).
5. A no-model test like `website/src/lib/demos/family-ai.test.ts`: a case per action, every record kind found, every route a declared page.
6. The demo's chat route in `website/src/data/demos/assistant-parity.json` with `"tools": {}`. `website/src/lib/demos/assistant-parity.test.ts` fails on a demo chat route that is not listed and on a tool written in one.
7. A probe in `scripts/smoke-assistants.mjs`, a paragraph on /privacy for what it keeps, and rows in `scripts/route-budget.json`.

## The Shop's older shape (do not start a demo this way)

The Shop was built before the framework, on an engine of its own. Since 2026-12-28 it is served on the framework (`website/src/lib/demos/shop/`: its features, server, bridge and chat), and its chat route is `createChatHandler({ app })` with six tools of its own business. What follows is the part of its older engine that its pages and its rows are still written in, kept for work on the Shop (`website/src/data/demos/assistant-parity.json` lists what is still owed to the framework).

A demo is a registry row (`website/src/data/demos/registry.json`), its catalogue and record types (`website/src/lib/demos/catalogues.ts`), its reads (`website/src/lib/demos/apps.ts`) and its pages. The chat route (`website/src/app/api/merchant-chat/route.ts`), its context (`website/src/lib/merchant-chat-context.ts`), the manifest (`website/src/lib/demos/manifest.ts`) and the MCP demo tools (`website/src/lib/demos/mcp.ts`) take all of it from the demo a request names (the code an agent joined by, or the context's `demo`), and `scripts/validate-template-density.mjs` reads the demos' page folders from the registry. `website/src/lib/demos/apps.test.ts` fails a registry row without its catalogue and app row.

Its chat follows the reader with nothing to wire: `MerchantChatProvider` mounts the library's `ReaderFocusProvider`, so ticked rows and highlights are where Rift AI looks first, and so is any docked panel, by its title, with the record's id once the panel names it with `useReaderRecord`. A demo whose records are not orders passes `follow`, one function that says which of its records each thing pointed at is (`website/src/components/demos/riftFocus.ts` is the example). Never listen for a selection or a tick in a page.

## Where the engine stands

The engine takes a demo that is not about orders: it holds records of several linked entities, with created ids (`website/src/lib/demos/engine/records.ts`), and its actions take closed params (`website/src/lib/demos/engine/params.ts`). The chat route, its context and the manifest have only the Rift demo to serve today, so where one of them names its tables or actions, a second demo's app row is where that moves to first.

## Then the rows

1. The registry row: `id` (permanent: links and the guardrails' pause name the demo by it), `label`, `codePrefix` (the prefix of the codes an agent joins by), `pitch`, `features` (the major features permissions are given over, `sensitive` for one an assistant asks before reading), `roles` (who can use it, each with a level for every feature; one role means everyone sees every feature; `account` is the person's name in the rail, optional), `parts`, `pages`, `controls`, `instructions`, `workflows`, `starters`, `listed`.
2. Its action rows in `website/src/lib/demos/action-rows.ts`, its activity lines in `website/src/lib/demos/log.ts`, its catalogue row in `website/src/lib/demos/catalogues.ts`, its app row in `website/src/lib/demos/apps.ts`, `new-demo-action` for each action, and its ledger of fictional records.
3. Its pages, with `new-demo-page` for each. Its Activity and Permissions pages are `DemoActivity` and `DemoPermissions` under the demo's own header (`website/src/components/demos/agentPages.tsx`), inside its `DemoAppProvider`: agents, permissions and the log come from the app framework with nothing else to write.

## Check

Everything `new-demo-page` and `new-demo-action` check, for every demo in `website/src/data/demos/registry.json`, and two people on two different demos at once never see each other's changes.
