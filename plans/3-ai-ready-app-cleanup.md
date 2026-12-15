# Plan 3: clean up the demo's AI layer, then make it the package's

Status: in progress, 2026-12-15. Follows plans 1 and 2, and changes their order (below).

## Why

The Rift demo (`/demo`) proves Rift's claim, and it went past plan 2: Rift AI on every page, an agent over MCP on the same orders, one action catalogue, the app manifest, the agent's live state. It was built one request at a time, so it carries duplication and seams that only know orders. The demo is the proof, so it has to be bulletproof first, and only then does its method go to the package, where a consumer's `npx rift-ds init app --ai` gets it already wired.

## The method, in one paragraph

An app declares once, as plain data, what exists (its records, the views over them, its pages and the parts on them) and what can be done (its actions). Each surface is a thin adapter that projects that one declaration: the page, the app's own chat, an agent over MCP, the eval. Every adapter runs the same check, so the surfaces agree by construction, not by a test someone remembers. The core has no React, no model provider, no MCP SDK and no storage; the formats are open (JSON Schema, MCP); the consumer brings their data, storage, model and auth, and may take the core alone and write their own adapters.

## Where things stand (audit, 2026-12-15)

Sound and in the package: the components, tokens, `rift-ds/chat` (widget, `createChatHandler`), `rift-ds/chat/actions` (`defineAction`, `planAction`, the confirmation mark), `defineContext` (flat context shapes), `init chat --actions`.

In the website only, under `website/src/lib/demos/` and the merchant-chat and MCP routes (about 2,000 lines):

| Piece | Generic? | Problem |
|---|---|---|
| `engine/manifest.ts`, `engine/context.tsx`, `engine/actions.ts` | Yes, written in the package's shape | Not in the package |
| A table change (`LedgerViewChange`, `nextView`, its JSON schema, `viewProblems`) | Yes: any DataTable | Lives in `order-ledger-*`, named for the ledger; `nextView` defaults to the ledger's columns |
| `tables.ts`, `table-capabilities.ts`, `DemoTableView` | Yes | Orders is a special case beside them, not one row among them |
| `merchant-chat-context.ts` | Partly | The table setup is sanitised twice in one file (orders, the other tables); the focus, the change log and the undo are app-specific and stay |
| `mcp.ts`, `rift.ts`, `store.ts` | Partly | Act on the orders catalogue and ledger by name (the `new-demo` skill's seams) |
| The parity test | No | Holds only this repo; a consumer gets nothing |

## Steps

Each ships on its own through `send`, with no visible change unless it says so, proved by the site tests, `eval:demos` and `eval:merchant`.

1. **Fix the bugs the audit found.** `nextView` hides columns by the ledger's keys for every table: it takes the table's own keys. A test per table for set, reset and visible columns, through the same code the page runs.
2. **One table change, for any table.** Move the table change (its type, `nextView`, the JSON schema built from columns, the check) out of `order-ledger-*` into one module keyed by columns, with the ledger as one caller. Orders becomes a row of `tables.ts` like Customers and Products, so `set_table` and `demo_show` have no orders branch.
3. **One context sanitiser for a table setup.** The orders table and the others go through the same function, keyed by the table's columns.
4. **The `new-demo` seams.** The chat route, its context and the MCP tools take the demo's catalogue, ledger and manifest from the demo, not by name.
5. **Bulletproof checks.** A round trip per table and per action through each surface (page, Rift AI's tool, MCP) in one test file; the generated eval covers every table and action; a live run of `eval:demos` with a key, with its failures fixed.
6. **Then the package** (its own plan section once 1 to 5 land): the core to a subpath (`rift-ds/app`), the chat and MCP adapters, a collection component, `init app --ai`, a consumer-side `rift-ds check`, docs and the size and API gates.

## What this changes in plans 1 and 2

- Plan 1 gap 5's `collection` block becomes the package's AI-ready collection (step 6), so gap 3 folds into it.
- Plan 1 gaps 2, 4, 6 and 7 are unchanged and wait.
- Plan 2's remaining pages (Inbox, Returns, Reports, Settings, the record pages, the shopper's view) wait for step 6, so each is built once, on the package.

## Not in this plan

New demo features. The demo gets no new page, action or table until step 5 is green.
