# Master plan

Status: 2026-12-25, rewritten to what is left after checking every open line against the code at 1.65.0. This file is the one plan. It lives in the repo so every machine reads the same one. Update it in the same change as the work, and don't keep a second plan anywhere else. The longer record of what was built, round by round, is this file at commit `8510f6d4f`.

## The goal

Three goals, which every step below serves:

1. **Show amazing UX in which first-party AI and MCP AI read and write consistently.** Rift AI in the app and any agent over MCP see the same app, take the same actions and get the same result, with the person confirming and able to undo.
2. **Make that true by the act of building.** Adding a page, control, action or workflow the way the recipes say is what makes both assistants know it and be able to act on it. Nothing is fed by hand.
3. **Make the recipe consumable.** At the very least by the owner, when building a real app; ideally by anyone, through the package.

All three fit together in three parts:
- **The AI layer** is the method: one declaration of the app that every surface projects.
- **The demo** shows what a good AI layer looks like.
- **How we build** is the framework for doing it right: the recipes, the checks and the published package.

**Where it ends up** (owner, 2026-12-18): one engine, applied the same way to any demo, to the main site, and to a fresh app installed from npm. Each runs on its own, with the same tools, Connect panel, agent status, toasts and Undo, and starting a new one is a single command.

**What to read:** the rules every change keeps are [`agent-ready.md`](../agent-ready.md); read it first. What Rift AI must do is [`spec.md`](../spec.md). This file owns the order of work, the status and the open decisions, and [`ai-layer.md`](ai-layer.md) owns the design.

## Now

**The current phase is Phase 1.** Demo and AI layer work may reach `main` through `send`, on the owner's word.

**Frozen:**
- **The Merchant Sales template and Fernwork Studio** (owner, 2026-12-22): no more edits to either. Shared code may change under them; how both look and behave stays the same. Studio stays, unlisted, until the owner says to delete it, and no evals run on it.
- **New pages, actions and tables on the Rift demo** wait for the owner to pick them (Phase 1, step 5).

## What is left

### Phase 1: finish the Rift demo and post it (now)

The Rift demo is the one we stick with (owner, 2026-12-22). The goal is a social post with a highly complete demo behind it. In order:

1. [ ] **A round trip for every table**: filter, sort, group, columns and reset give the same view through Rift AI's `set_table` and an agent's `demo_show`, and a bad request is refused the same way by both. Every action has its round trip; tables have only their reset and column checks (`website/src/lib/demos/table-capabilities.test.ts`).
2. [ ] **A test that the strict tools stay under the model API's limits** (nullable parameters, grammar size). Today only a live call finds a breach, and one took Rift AI down on 2026-12-15.
3. [ ] **One full `eval:demos` run, green**, on the code as it stands. The last saved runs were partial, and came before the last two Rift AI fixes of 2026-12-25. Two cases failed in them: a half-said account and a half-said report (`evals/demos/scale-cases.mjs`). Check in the same run that, after a change confirmed on Orders, Rift AI doesn't tell the reader the orders are "on the Orders page".
4. [ ] **The owner tests the live site**: Rift AI, charts, changes with permission and Undo, and a real agent over MCP. Fix what that finds, and nothing else.
5. [ ] **The owner picks** what the demo still needs before the post, if anything (Phase 4 is the list).
6. [ ] **The film and the post**: a change made in Rift AI, one made from Claude's side panel, then "what just changed?".

### Phase 2: the framework, `rift-ds/app`

Published in 1.57.0 (2026-12-19), to the owner's rule: the builder thinks only about the feature, and its page, chat, MCP, permissions and activity are the automatic build. A gap most apps hit is filled in the framework; a rarer one gets a way to plug in. What follows was deferred, in this order:

1. [ ] **A test kit** (`rift-ds/app/testing`). It runs a consumer's own catalogue in their test runner: every action through preview, refuse, ask, confirm, retry and undo over memory; inputs that are valid but odd (a number sent as text, a name for an id, an empty optional); that each undo returns the records to what they were; and the provider's limits. Start from `src/app/app.test.ts`. *Done when* a deliberately broken action fails it with the action's name and the step.
2. [ ] **What was tried, not only what was done.** `ExchangeLog` (`src/chat/server.ts`) keeps the question and the answer. Add each tool call (name, how it ended, how long), and for a change its action, its preview id and how it ended. No record values, and no typed words beyond those kept today; /privacy says so in the same change. *Done when* "what did the assistant fail to do this week" is one query.
3. [ ] **A conversation that survives a reload.** A `ThreadStore` (list, read, append, rename, remove) with browser, memory and Redis adapters. Messages keep their cards by kind and data, and an app card reads its change afresh by id. *Done when* reloading mid-permission loses nothing. *To settle:* whether it is on by default in the scaffold, and how long a thread is kept.
4. [ ] **Any model.** A `ChatModelAdapter` of one method, with Anthropic's as the default and today's options kept; the wire protocol written up as a spec; a "Use another model" guide. *Done when* a second provider passes one conformance test: text, a tool round, a question, a refusal, a cut-off, an abort.
5. [ ] **Hosted agents.** claude.ai and ChatGPT ask for OAuth, where a desktop client takes a key. `createAppMcpHandler` already takes `authenticate`; add the discovery documents and a guide for one provider, or a small authorisation server over the same store. Also a rate limit shared through the store (today's is per process), and the host's mark on the activity log.
6. [ ] **The Rift demo on the framework.** The framework already holds its agents, permissions, Permissions page and Activity page. The demo still plans, keeps and undoes its own changes (`website/src/lib/demos/engine/`) and draws its own proposal cards. Two things the framework needs first: **a change over very many records** (one press can touch 20,000 orders, and a preview and a log line hold every field of each) and **several actions as one change**. What has to come loose:
   - the chat route and its context (`website/src/app/api/merchant-chat/route.ts`), the largest piece, written for orders with branches for Studio;
   - `client.tsx` (the order ledger, Studio's records), `agent.tsx` (its control toast and table handle come from the merchant template), and the store operations in `rift.ts`;
   - `readoutFor` in `website/src/lib/order-actions.ts`, whose order facts are a fixed list, where they should come from comparing the rows before and after;
   - the chat's receipts, which live in the site (`ChatReceipt`).

   *Done when* `engine/` is gone and `eval:demos` is as green as before. Deleting Studio first would make this smaller.
7. [ ] **What an app still can't declare:** table views and controls, records and actions as optional parts (an app of pages and controls alone, which Phase 6 needs), and which records of a feature a person may see (`agent-ready.md` rule 4's second check).
8. [ ] **The pieces of the published shape not built** (`ai-layer.md`): the connect control as a component (the toolbar button and its panel), the agent's connection state as a hook, the chart engine with a public guide, and a query tool that pages.

### Phase 3: library gaps

None blocks the demo. Each is fixed when an app needs it, and they can run beside other work.

- [ ] `DataTable`'s `currency` editor takes neither the column's `fractionDigits` nor a negative, so editing a four-decimal rate would round it.
- [ ] `DataTable`'s `combobox` editor can't keep text outside its list. `Combobox` can, with `allowCustomValue`.
- [ ] `TimePicker` shows nothing for a time off its step (9:07).
- [ ] `DateInput` follows the browser's date order, not the app's locale.
- [ ] An editable `DescriptionList`, on `DataTable`'s editor kinds.
- [ ] `CommandPalette` scopes and recents.
- [ ] The AI-ready collection: one set of rows as a table, board, calendar or gallery, with the same filters in each, saved views, and a `collection` block. `Board` itself is built.
- [ ] A `record` block. The demo's record pages and panels are the reference.
- [ ] A rich text editor, a piece of work of its own.
- **Not rechecked since 2026-12-07**, so check each before starting it: the Wizard stepper at 375px, AppSidebar's rail captions, the toast covering Save, the layout width tokens, the sticky toolbar's scroll padding, SegmentedControl on phones.
- **Release notes:** Toast's `holdWhileAway` shipped in 1.52.0 and the release log never mentions it. Add it to the next release's notes as a late entry.

### Phase 4: grow the demo

Nothing here is promised. The owner picks, and each pick is a one-line ask through the recipes; a gap in the engine is fixed in the engine first. [`demo-ia.md`](demo-ia.md) is the wider idea bank.

- Orders as a board or by date; returns as a filter or a board.
- Inventory, with restock.
- An order's document, read-only first (decision 9).
- "Preview as customer": the order status page under a `Banner`.
- New actions: approve or decline a return, store credit.
- Named workflows (decision 5). The engine and the recipe take them; the Rift demo declares none.
- Pin a report to the Dashboard.
- Fernwork Studio's Timesheet page, which the owner wants kept, when they are ready for it.
- **Set aside until the owner has thought it through** (2026-12-23): the cards on each account, and a team roster.

**The quality bar for any page:** no console errors; both core themes and every preset, light and dark, and forced colours; a real phone layout; axe, the hydration smoke and the gesture check; a focus walk; built only from public `rift-ds` imports.

**The parking demo** (owner, 2026-12-20) is a third demo, for the head of parking at a made-up hospital, with a 3D dashboard model. Its plan and throwaway mock are on the branch `wip/parking-demo`. Nothing after the mock starts until the owner calls the mock good. Whether it still comes next is decision 13.

### Phase 5: polish and later

- **One AI engine:** every assistant becomes one `createChatHandler` configured by a manifest, with routes kept separate. Start with the docs tools, which are wrapped twice.
- **Dogfooding moves onto the app:** the sweep, axe, gestures, the route budgets and the audit skills aim at the demo. CI does not grow.
- **WebMCP** in a real host, once clients support it. Widgets (MCP Apps) stay parked.

### Phase 6: the main site on the same engine

Held until the phases above are done (owner, 2026-12-18). The site becomes one more app on the published engine, with no copy of its own.

- **What it has:** pages to open and controls to set (theme, colour mode, layout, background, search, the chat), the docs tools, and no records or actions.
- **Both assistants, not one:** Rift AI on the site can't open a page or set a control today. It gains both from the same definition an outside agent uses, under the site chat's own guardrails and corpus boundary.
- **Then:** scrolling to a section of a page, the tables on component pages, a phone form, a short guide, and the /privacy paragraph before it goes live.
- **What a proof of concept taught** (2026-12-18):
  - An agent that hasn't joined must read as "waiting", never "connected".
  - A hosted agent can reach neither a local server nor a Vercel preview, so the real test is on the live site.
  - The agent needs telling which server to use when it also has the live connector.

## What is built

- **The package:** rift-ds 1.65.0, released 2026-12-25. `website/src/data/release-log.json` says what each version holds.
- **The Rift demo** (`/demo`), live: Dashboard, Orders, Customers, Products, Storefronts, Calendar, Accounts (with Payouts), Reports and Activity, with a record page and a docked panel for each record; Settings (Appearance, AI permissions, Reset); Get started and How it works. `website/src/data/demos.ts` is the list.
- **Every record can be changed** by the page, Rift AI and an agent: orders are fulfilled, cancelled and refunded, and the rest are added, edited and deleted. Several changes can go as one, with one Undo.
- **The assistant** follows the reader, draws charts from any table, takes @ mentions, and asks as much as a request is unsure (`spec.md` Q1). It asks which record when several fit a removal (Q4).
- **The figures add up** across pages, before and after a change (`website/src/lib/demos/ledger-truth.test.ts`).
- **An agent's connection:** limits keyed on the store, two stores kept apart, a pause that leaves the page working, and safe retries, all tested.
- **The framework:** the declaration, the server, the chat, MCP, permissions and keys for each agent, and the scaffolds `init app --ai` and `init feature`. Its guide is `/docs/ai-actions`.
- **The build rules** are public (`agent-ready.md`), installed by `init`, and held by `scripts/validate-demo-reach.mjs`.
- **Blocks replaced the templates** ([`blocks-plan.md`](blocks-plan.md)), and every surface draws the one `AppLayout` shell.
- Detail for finished parts: [`reports.md`](reports.md) and [`studio-demo.md`](studio-demo.md).

## Settled by the owner, and still in force

- **One permission for each action:** Blocked, Ask first or Always allow. There is no second setting for confirming, and only the Permissions page lifts a block (2026-12-23).
- **Permissions are per connection.** There is no Sync (2026-12-19).
- **The demo keeps few typed words**, each listed in `website/src/lib/demos/typed-text.ts`. Adding one is the owner's call and a change to /privacy.
- **Forms a real shop owner would recognise:** fewer fields rather than made-up ones; a service is connected, never invented (2026-12-24).
- **A question can be skipped,** and what is skipped stays blank. A usual value is a visible suggestion, never a silent default (2026-12-24).
- **An agent uses the same app the person does:** the same screens, words, inputs and goals (2026-12-24).
- **An agent's request always reaches the page,** and expires after 30 minutes. Undo is offered for a day, while nothing newer touched the record (2026-12-24).
- **A record opens beside the page,** and a panel has no previous and next (`design.md`, Drawer).
- **The Dashboard's look:** a first visit opens on Smoke with the prism, at Compact density; Rift AI's greeting stands in place of its header, on trial since 2026-12-21.

## Decisions waiting on the owner

The numbers are kept from earlier versions, since other files name them.

2. **Manifest budget:** how much of the manifest rides every request, and how much loads on demand.
5. **Named workflows:** which ones the demo offers, if any.
7. **The Dashboard's cards:** fixed or editable. Recommended: fixed.
9. **The order document:** read-only or editable. Recommended: read-only first.
11. **What an agent may do on the live site:** whether it may send messages to Rift AI, which spends the chat's budget. Needed before Phase 6.
13. **The parking demo:** still next after the post, or dropped now that the Rift demo is the one we stick with. Recommended: hold it until after the post, then decide.
14. **When to delete Fernwork Studio.** Recommended: before Phase 2's step 6, once its Timesheet is safe.

**Settled:**
- 1, the package's names: published as built.
- 3, an agent allowlist: a permission for each agent and action instead.
- 4, one chat route or two: folded into Phase 2, step 6.
- 6, the business: the current generic sales business.
- 8, host logos: shipped in the package (`src/app/agentLogos.ts`).
- 10, the MCP tools' names: the framework's say what they do (`app_overview`, `find_records`, `preview_change`); `demo_*` stays the demos' own.
- 12, blocks in place of templates: built.

## Rules that hold throughout

- **One shell, one engine:** the same components and the same `AppLayout` everywhere. A gap is fixed in the library, never worked around in the site.
- **Public API only:** the demo is built only on public `rift-ds` exports. When it needs more, publish a deliberate slice.
- **Lean and real:** every control on the demo does something real, and there are no dead links or placeholder nav.
- **Page and context awareness:** Rift AI knows the page and what is on it. When unsure, it asks on a question card and never guesses.
- **The action cycle on every write:** a proposal on a card, the reader's answer where its permission asks for one, the readout, and Undo. A typed "yes" never applies a change.
- **Brand-neutral at the consumer end:** Claude is first-class and the default, and the contracts are neutral.
- **CI stays lean:** new guards go outside rift's CI and `verify`.
- **Proved before it ships:** a change an assistant can feel runs the assistant probe and the evals its change needs, through `send`.
