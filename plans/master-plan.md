# Master plan

Status: 2026-12-26. This file is the one plan, and it holds only what is left before the demo is posted. Everything set aside for after the post was taken out, and is in this file's history (commit `5872a55a3`). Update it in the same change as the work.

**What to read:** the rules every change keeps are [`agent-ready.md`](../agent-ready.md); read it first. What Rift AI must do is [`spec.md`](../spec.md). [`ai-layer.md`](ai-layer.md) owns the design.


## Demos are first-class consumers (owner, 2026-12-26)

Found on the live Family demo: its Rift AI could not open most pages, set a control, name the page in its composer or make a report, while the Shop's could. The cause: the Shop's assistant was built first as its own route, and only the record half (find, propose, permission, undo, log) moved into `rift-ds/app`. Everything else stayed in Shop-only code, and every check and dogfood round ran against the Shop's route, so nothing showed what a consumer of the framework was missing.

The rule from here, written into `agent-ready.md`, CLAUDE.md and the `new-demo` skill: a demo owns only what is about its own business. Anything generic comes from the framework, and a gap is closed in the framework, its scaffold and the recipe in the same change. Each demo that gets better makes the recipe better, until a demo finds nothing left to add.

Proved 2026-12-26 by a mock dogfood: a fresh Next app from the packed package, `init app --ai` and `init feature`, fictional clinic records and five actions, a stand-in for the model API, and 70 checks through the app's real routes (every assistant tool, every agent tool over MCP, permissions, undo), then the browser round trip. It found one framework bug, fixed: a control given a value it would refuse was reported as set.

Done 2026-12-26, in the framework: an outside agent opens a page and sets a control on the person's own screen (`open_page` and `use_control` over MCP, with `AppLive` reporting the screen while an agent is connected and doing what is asked, once, with a notice). Also: every declared page and record place opens (`defineApp` `pages`, `defineEntity` `page`), any registered control is set (`use_control`), the composer names the page (`useAppChatContext`), and firmer rules against claiming a change no tool made.

Done 2026-12-27, one engine for every chat (owner: improvements cascade like a Button change, and the site is a consumer too): the page and control tools live once in `src/chat/screen.ts`, the app framework reads them, and `createChatHandler({ screen })` gives them to a chat with no records. The site chat is on it: it opens any published page and sets the header's theme, colour mode and background, with the engine's cards and no permissions. A page opened is one row in every chat (`PageOpenedCard`: Navigated to the page, linked, and Return). The parity file now also lists every chat route off the rails and every card the Shop still draws itself, and its test fails when either grows.

Still off the rails, in the order to take them (each is additive: the old kind keeps drawing until its replacement is proven):

- a. [x] Done 2026-12-27. The engine's Return and Undo act first and then say so (`did` on the message: checked by the handler, told to the model, the reply opens with its receipt, and no screen tool runs twice), and the Shop's `open_page` and `use_control` are the engine's (`screen` on its handler; its router and its toast stay, through the engine's `pageActions`). Found on the way and folded into the framework: a change missing an answer now asks for the whole form as one set, as the Shop does, with a usual answer shown as the suggested pick and never filled in unseen.
  The same day, at the owner's word and outside the freeze (he reviewed each card in the chat map lab, `/labs/chat-map`, then asked for every Family and Shop action to be run through its chat): every chat card shares one header, one title weight and an inset rule under it; the answers lead with icons only where the card has room, so the dock rests at 420px; a chart is one of the chat's cards (`AppChartCard`), and the Shop draws it too; the Shop's receipt is MessageCard. Found by running the Family demo's 31 actions through its chat, and fixed in the framework: a vague change asks for the record and what no record could answer together, on a card, offering only the records the action takes; a bound worked out from a record no longer throws before the record is named; an action words its own card lines (`wording`); a name that matches nothing changes nothing. The Shop's replies held; its one slip (words for what is behind a reply) is rule W3 of spec.md.
- b. The Shop's table, undo and chart cards onto the engine's, which first need a Show rows action, a link to Activity and table facts.
- c. One focus layer: the Shop's own `chatFocus` and the site's own highlight wording folded into the engine's reader focus (`ReaderFocusProvider`), keeping what each does better, and both sending the engine's `focus` and `controls` fields.
- d. One set of rules: the general lines of `RIFT_AI_RULES` (Shop) and `ASSISTANT_RULES` (framework) in one place, re-run through the evals.
- e. The Shop's records, permissions and log onto `createChatHandler({ app })`: step 5 below.

### Every demo, and the site, fully on the framework (owner, 2026-12-28)

His words: "my goal is to have shop, and all future rift ds demos (and the site itself) fully on the framework, not partially." Partly on it counts as not done. For the Shop, done is: its chat is `createChatHandler({ app })` with no record tools, permission flow, log or cards of its own; its pages read and change records through `rift-ds/app/client`; an agent reaches it through the framework's MCP; and what stays the Shop's is only its business (its records, its actions, its reports, calendar and payouts). The site has no records, so it is on `screen` already.

**Records are apart from the engine** (his words the same day: "endless databases with mock data, and they dont pollute"). The framework knows a data adapter and nothing of what is behind it. Each demo's sample records are a module of their own, a visitor's changes are kept per demo and per visitor as a patch over that seed, and nothing a visitor does reaches the seed, another visitor or another demo. Swapping a demo's records for another set is one adapter, with no change in `src/app/`.

What the mapping found (2026-12-28): the Shop and the framework differ in structure, not only in tool names. The Shop makes a change in the browser and sends its edits with every chat request; the framework makes it on the server from a store. The Shop's log line is ids and params, replayed; the framework's is every record's before and after. The Shop adds and deletes by flipping `listed` on a fixed pool; the framework creates and removes. And the framework reads whole tables where the Shop has 20,000 orders. The Shop has 17 tools of its own, not 15: two are written beside the route and went uncounted.

The stages, each leaving the Shop working. A framework fix first reaches the Shop's chat at stage 6: no smaller cut gets there, since the handler refuses a host tool that shares a name with the framework's, and the Shop's `undo_change` and `draw_chart` do.

0. [x] The parity list tells the truth: 17 tools. Done 2026-12-28.
1. **The framework carries 20,000 records, behind an adapter.** Done so far (2026-12-28): `createOverlayData` (sample records apart from the engine, a person's changes a patch; Family is on it); a change's records packed by field wherever the store keeps them (`src/app/pack.ts`); a log line's records kept beside the line and read only by its undo; and by-id reads (`get` on the data adapter) at confirm, undo and the card's way to a record, so a 493-order change over 20,000 is made and taken back without reading the table (`src/app/overlay.test.ts` holds the sizes and the reads). A request's context lines fetch only the records its path and the person's focus name, and a sequence no longer copies its kinds. Measured over 20,000 records: a preview reads the kind once and `find_records` answers a filter, a sort and a total in well under a tenth of a second, so neither needs a query pushed down to the data layer for speed. Still to do: grouping, the other metrics and distinct values on `find_records`; a change aimed by a filter and not only by ids; the person on a host tool's context; the params on a preview. The whole stage is: Changes packed by field at the store's edge (a 493-order cancel is tens of kilobytes three times over today); the log's public line apart from its changes; optional `get` and `find` on the data adapter, so no request reads a whole table; one read per request; the patch overlay Family wrote for itself moved into the package (`gaps.md`, gap 5); grouping, the other metrics and distinct values on `find_records`; a change aimed by a filter and not only by ids; the person on a host tool's context; the params on a preview. Large.
2. **What the Shop's actions need of an action.** A permission that depends on the params; an action's own facts and summary sentence; options that follow the records; the check that a typed value was said by the person; "so far I have" and "left blank" on the question set; undo after a later change (his call, below). Large.
3. **The Shop declared as features,** its data adapter over its own store, so the page, the old chat and the new server share one truth. Proven by a `shop-ai` test that plays the model's part over all 25 actions, as `family-ai.test.ts` does. Large.
4. **Agents:** one bridge from a pairing code to any app, in the framework. Medium.
5. **Cards:** the way to many changed records, the link to Activity, the toast on landing, a table's facts with one Undo, Show rows on a chart; one focus layer. Reviewed by him in `/labs/chat-map` before any of it ships. Medium to large.
6. **The chat cut over** to `createChatHandler({ app, tools })`, the rules merged. The route goes from about 1,600 lines to about 300, and eleven tools and all seven cards leave the parity list. Proven without a model by the `shop-ai` test, then one real `eval:demos` pass, which he is asked for first. The largest.
7. **The page** onto the framework's client, the pool replaced by real records, the Shop's own engine deleted. Large.
8. **What is left:** a report source on a record, and what an app does not keep, in the framework. Medium.

Settled by him on 2026-12-28: a Shop visitor's store opens at their first change or first message to Rift AI, so one who only looks keeps nothing on the server, and it lasts a day as Family's does (/privacy changes with stage 3); undo after a later change is field by field, the Shop's way, built into the framework for every demo; the Shop's words on its cards become the engine's defaults ("Go to Orders", "Allow Rift AI to refund ORD-1000201?", "Done", one Undo for a whole table view); and the Shop's records become real ones, made and removed, with the pool's limits kept as rules.

Still his to call, before the stage named: what the store keeps of a change (before and after values, where today it is ids alone), which /privacy must say (stage 3); and whether agents keep a confirm in their own client, roles, and reads asked for first (stage 4).

No model is called while this is built (his rule, 2026-12-26 and again 2026-12-28): each stage is proven by tests that play the model's part.

Owed, in this order (the tools among these are listed in `website/src/data/demos/assistant-parity.json`, which only shrinks; it also lists the Shop's saved report builder and its "what is not kept" answer):

1. [x] Charts drawn from the records into the framework. Done 2026-12-27: the engine is `src/app/chart.ts` (`rift-ds/app/chart`), every app's assistant and agent has `draw_chart` over any kind of record (`src/app/chartSource.ts`), and the card is the engine's: a table of the figures by default, the drawn chart when the host passes `chartRenderers` from `rift-ds/chat/charts` (recharts is an optional peer, so the engine cannot load it unasked). The Shop's table rules (`ChartRules`) and its way from a chart to its rows are not in the framework yet.
2. [x] A sequence of changes on one card, and undo in words. Done 2026-12-27: `propose_changes` (`previewSequence` in `src/app/server.ts`: each change worked out over what the ones before it leave, one answer, one log line, one undo; one blocked blocks all) and `undo_change` with its card.
3. A whole table view in one call is done (2026-12-27: `use_controls`, several settings on one card with one Undo). Still owed: grouping, and setting a table's controls from another page (a page's controls are only known once it is open, so the assistant opens the page and sets them on the next message).
4. [x] A card for a control that was set, with what moved and Undo. Done 2026-12-27, with a card for a page opened (where from, where to, the way back) and a question card when a change is missing a record or a required answer: the chat engine draws all three for any app (`AppReceiptCard`, `questionsFor` in `src/app/tools.ts`). The owner's rule the same day: every card the Shop draws is generic and belongs to the engine. The same day the chat gained a built-in kind for each of the library's other AI cards (`src/chat/ChatCards.tsx`: readout, plan, sources, tool call, usage, message, interrupt), so any tool returns one with nothing registered; `recent_changes` shows the latest as a readout when asked what changed. ActionCard's own defaults are now the Allow wording. Still the Shop's alone: its saved report builder and its table rules for charts.
5. The Shop moved onto `createChatHandler({ app })`, deleting each tool the framework now gives (and any later demo built before the framework).
6. Connecting an outside agent without a key in a header. The framework's MCP wants `Authorization: Bearer`, which Claude Code can send and the Claude app's connectors cannot; the demos work around it with a short code through the site's own MCP. A code or OAuth in the framework is owed. (The agent's reach to the person's page, `open_page` and `use_control` over MCP, was closed 2026-12-26.)
7. A dogfood round against the framework alone (the Family demo and a fresh `init app --ai`) on the published package: 1.68.0, released 2026-12-26, is the first with pages, record places, controls and the agent's reach to the screen.

## The goal

1. **Show amazing UX in which first-party AI and MCP AI read and write consistently.** Rift AI in the app and any agent over MCP see the same app, take the same actions and get the same result, with the person confirming and able to undo.
2. **Make that true by the act of building.** Adding a page, control, action or workflow by the recipes is what makes both assistants know it. Nothing is fed by hand.
3. **Make the recipe consumable**, by the owner in a real app and by anyone through the package.

The MVP is the first of these, shown: a social post with the Rift demo (`/demo`) behind it, live and complete. The other two are already public in `rift-ds/app` and the build rules.

## What is left

In order:

1. [x] **A round trip for every table.** Done 2026-12-25: search, filter, sort, group, columns, pins, density and reset give the same view and the same rows through Rift AI's `set_table` and an agent's `demo_show`, and a bad request is refused in the same words by both (`website/src/lib/demos/table-round-trip.test.ts`). It found that an agent could not set columns, pins or density, or reset a table; now it can.
2. [x] **A test that the strict tools stay under the model API's limits.** Done 2026-12-25: `website/src/lib/model-limits.test.ts` runs every route that sends the model tools or a held answer, without calling it, and holds the request to the published limits, the schema keywords the API takes and a measured ceiling on compiled size. Rift AI is at 27 parameters of 32 and 13 nullable ones of 16, so a new tool there stays not strict unless one of those gives way.
3. [x] **One full `eval:demos` run.** Done 2026-12-25: 852 of 858 on Haiku, and each of the six misses read and run again, at least six times, until it passed every time. Three were wrong cases and one was chance. The other two, and running them again, showed three faults a person could meet:
   - A press on a card reads as typed words, so more than half the replies to a confirmed change said it was "already done". The message now says it was a press (`latestMessageNote`), and 30 replies of 30 open with "Done".
   - A tool call the model wrote out as text was shown to the reader. It is held back now, and the model makes it properly.
   - Adding a customer and planning something with them in one request stopped halfway about one time in eight. It is one change of two steps now.

   The full run was made again before the ship: 853 of 858. It showed two more faults, both fixed: terms typed in answer to their question ("give him 90 days") were asked for again three times in ten, and a tool call written as text could still be shown in a new form. Two are left, neither of which changes a record: a report asked for loosely is drawn on usual settings about four times in ten rather than asked about, and "edit an account" sometimes asks in words with no card to pick from.
4. [x] **One set of install and AI docs.** Done 2026-12-25. Every install command was run as written in fresh Next.js and Vite projects against the package built from this branch, and each project builds. AI actions and Add AI chat are one page, `/docs/agents` (setup, backend and API only), linked from Get started; the old addresses redirect. Everything visual about the chat is on its component page. The page recommends `init app --ai` for a chat that changes records; `init chat --actions` still works. Found and fixed on the way: a single component copied through shadcn did not build (the shared base carried two files that needed components it did not bring), `npx shadcn init` stops in a project without Tailwind and the page did not say so, and the chat's mount had two contradicting instructions.
5. [x] **The home page: one simple recording, and the AI layer said in full.** Done 2026-12-25. The recording (`website/src/components/HomeDemoFrame/`) follows the owner's storyboard: a question on the Dashboard about what is due by Monday, the chat full screen with a chart by risk, on to those 17 orders, all ticked, then "Ship what is safe, cancel the likely fraud and hold anything unpaid". Rift AI decides which is which: 11 shipped, 2 cancelled and 4 held, on one card, with its reasons. Allow once, the rows change, then home and round again, with no Undo. The live assistant was asked the same and made the same choices. Each saved reply is kept under the exact words of the message it answers, the script waits until that reply and the table are both on screen, and `website/src/lib/demos/reel.test.ts` fails when what is said and what the demo does disagree. The hero, the first question on the page and the README describe the AI layer where they used to name a chat or "AI patterns".
6. [ ] **The owner tests the live site:** Rift AI, charts, changes with permission and Undo, and a real agent over MCP. Fix what that finds, and nothing else.
7. [x] **A consumer loop.** Done 2026-12-25. Each round built throwaway apps outside this repository from the package and the consumer skills alone, added to them the way a consumer would, and tested Rift AI and an agent over MCP on what was added. Every gap was fixed in the library. The last round's six apps all finished, with ten findings and none critical. What it changed for a consumer: one install line sets the app up, a late yes to an agent's request makes the change, the phone chat needs no rule in the host, an approval sits above an open chat, and "today" is each person's own date.
8. [ ] **The film and the post:** a change made in Rift AI, one made from Claude's side panel, then "what just changed?".

**Frozen until the post:** new pages, actions and tables on the demo, new framework pieces and library gaps, unless step 6 or 7 finds one is needed.

## Beside the plan: the Family demo

Asked for by the owner on 2026-12-26, outside the freeze above: a second demo, Family (a family's bank, Rift), beside the Rift demo's Shop, on branch `feat/family-demo`. It is built on `rift-ds/app` and lives in its own folders, so it can run beside the Shop, be deleted, or be folded in later. Its rule is that it feels real from the first line: every figure is worked out from one ledger. [`gaps.md`](../gaps.md) lists what building it found, how to remove it, and what is not built yet. It is not on the live site: its routes are off in production until gap 5 is closed.

## Settled by the owner, and still in force

- **One permission for each action:** Blocked, Ask first or Always allow. There is no second setting for confirming, and only the Permissions page lifts a block.
- **Permissions are per connection.** There is no Sync.
- **The demo keeps few typed words**, each listed in `website/src/lib/demos/typed-text.ts`. Adding one is the owner's call and a change to /privacy.
- **Forms a real shop owner would recognise:** fewer fields rather than made-up ones; a service is connected, never invented.
- **A question can be skipped,** and what is skipped stays blank. A usual value is a visible suggestion, never a silent default.
- **An agent uses the same app the person does:** the same screens, words, inputs and goals.
- **An agent's request always reaches the page,** and expires after 30 minutes. Undo is offered for a day, while nothing newer touched the record.

## Rules that hold throughout

- **One shell, one engine, public API only.** The demo is built from the same `AppLayout` and public `rift-ds` exports as anyone's app. A gap is fixed in the library, never worked around in the site.
- **Lean and real:** every control does something, with no dead links.
- **CI stays lean:** new guards go outside rift's CI and `verify`.
- **Proved before it ships:** a change an assistant can feel runs the assistant probe and the evals it needs, through `send`. Work reaches `main` on the owner's word.
