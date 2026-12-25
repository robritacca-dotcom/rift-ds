# Master plan

Status: 2026-12-23. This file is the one plan. It replaces plans 1, 2 and 3 in this folder, and the plans kept on one machine only (the demos-over-MCP plan, the post-launch MVP, the reference-app side plan and the print-shop demo plan). It lives in the repo so every machine reads the same plan. Update it in the same change as the work, and don't keep a second plan anywhere else.

## The goal

Three goals, which every step below serves:

1. **Show amazing UX in which first-party AI and MCP AI read and write consistently.** Rift AI in the app and any agent over MCP see the same app, take the same actions and get the same result, with the person confirming and able to undo.
2. **Make that true by the act of building.** Adding a page, control, action or workflow the way the recipes say is what makes both assistants know it and be able to act on it. Nothing is fed by hand.
3. **Make the recipe consumable.** At the very least by the owner, when building a real app; ideally by anyone, through the package.

All three fit together in three parts:
- **The AI layer** is the method: one declaration of the app that every surface projects.
- **The demo** shows what a good AI layer looks like.
- **How we build** is the framework for doing it right: the recipes, the checks and the published package.

**Where it ends up** (owner, 2026-12-18): one engine, applied the same way to any demo, to the main site, and to a fresh app installed from npm. Each runs on its own, with the same tools, Connect panel, agent status, toasts and Undo, and starting a new one is a single command. The order below doesn't change for this: the demos harden the engine, Phase 2 publishes it, and the main site takes it up last (Phase 6).

The rules every change keeps are [`agent-ready.md`](../agent-ready.md); read it first. Then two files, one plan: this one owns the order of work, the status and the open decisions; [`ai-layer.md`](ai-layer.md) owns the design of Rift AI, the MCP and `rift-ds/app` (its UX baseline, page awareness, architecture, security boundary, published shape). Read both before working on the demo or the AI layer.

## The sequence now (owner, 2026-12-19)

This section sets the order. Where the phases below disagree, it wins; they keep the detail. The aim is a Rift AI and MCP layer that is bulletproof and fully consumable, proved on the two demos as they are, then on a real app. No new demo screens until step 4 is done, the Activity and Permissions pages apart, and the Rift demo's Phase 4 ([`demo-ia.md`](demo-ia.md)) was paused until the owner resumed it on 2026-12-23 with storefronts, accounts and reports; what is ticked there is built.

1. **Bulletproof the layer on both demos.** Rounds 5 and 6 below, with Studio's round A4 (`studio-demo.md`). Open:
   - [x] every action of both demos through the MCP tools (2026-12-19; `round-trip.test.ts` in each demo), and Studio's twelve over the real endpoint with the page open
   - [ ] the same for every table, and one hand pass of the Rift demo's actions in the browser
   - [ ] a test that the strict tools stay under the API's limits
   - [x] an agent's limits keyed on the store code; two stores kept apart; the kill switch leaving the page working (tested 2026-12-22)
   - [x] safe retries (2026-12-19): a repeated `demo_apply` returns the first result, and `demo_undo` can name the change it takes back, so a retry never undoes a second one
   - [x] Fixed 2026-12-19 (a render's own measure now updates only on a change; release note due): `ChatThread`'s scroll handler sets state often enough for React to warn "Maximum update depth exceeded" (seen 2026-12-19 in Studio's chat; the chat kept working)
2. **Studio's three workflows.** [x] Done 2026-12-19 (`studio-demo.md`, Phase 3): several changes across records on one card, with one Confirm and one Undo, from the page, Rift AI and an agent.
3. **Permissions and the activity log** (owner, 2026-12-19). [x] Built 2026-12-19 in the engine and shown in Studio (`studio-demo.md`); the rules are `agent-ready.md`'s 4 and 6. Every page, part and action must name its permission, and no change can skip the log. Left for later:
   - [x] the Rift demo has its Activity and Permissions pages, and asks before a function is used, as Studio does (2026-12-19)
   - [ ] which records of a feature a person may see (their own clients, say), the second check in `agent-ready.md` rule 4
   - [x] **One permission for each action** (owner, 2026-12-23): Blocked, Ask first (each change's card asks to be allowed it: Allow once, Always allow, Don't allow) or Always allow (made at once), every change with its card and Undo. A block is lifted only on the Permissions page, where its card leads. Where it starts comes from the harm the action can do. A separate Require confirm switch was built first and folded in the same day, before any release (principles 5 and 10). In both demos and `rift-ds/app`; released with the next minor, whose notes say that an action already on Always allow is now made with no Confirm
   - [x] the two screens as blocks (2026-12-19): `permissions` and `activity`, which both demos' pages are thin hosts of, with the decision (`nextActionStep`, `permissionOf`, `setPermission`) and the log's line (`ActionLogEntry`) in `rift-ds/chat/actions`; the recipe is `/docs/ai-actions`, with the cards and what they feed shown live there, on `/components/ai-chat` and in the playground's agent panel
4. **Publish `rift-ds/app`** (Phase 2 below). **Built 2026-12-19, to the owner's rule: the builder thinks only about the feature.** They declare Products, what one holds and what can be done to it; its page, the chat's context and actions, MCP, permissions and the activity log are the automatic build. It is broad enough for most apps, not a cure for every edge: a gap most apps would hit is filled in the framework, and a rarer one gets a way to plug in your own code (`handlers`, `also`, your own page). And it is optional: the components, the chat widget on another backend, and our chat server with your own tools each work without it.
   - [x] **The declaration** (`src/app/define.ts`): features hold records and actions; actions take inputs, create, find their own records, and change several kinds as one change. A malformed app fails as it starts, naming what is wrong.
   - [x] **The server** (`src/app/server.ts`): permissions, previews and the log live in a store, never in the request; a change is written exactly as previewed, once, and never without its line; a retry returns the first result; an undo names its change. Held by `src/app/app.test.ts`, with two at once, a crash between the write and the log, and records that moved.
   - [x] **The chat** (`createChatHandler({ app })`) and its cards, with no card or tool to register, and the page and open record read from the address.
   - [x] **MCP** (`createAppMcpHandler`): the same tools over the same server, with a key a person makes and takes back. MCP has no permission this fine of its own, so the app's server holds each action's setting on every call; every setting was checked over a live connection with the official client.
   - [x] **Permissions are per connection** (owner, 2026-12-19): the host agent (the app's own, by its name) and each connected agent has its own, a new one starts from the defaults (since 2026-12-23, Ask first for the most harmful actions alone), and none can apply what another previewed. There is no Sync: the owner dropped it to keep it simple. Checked live with four agents.
   - [x] **Agent connections** (owner, 2026-12-19, part of the pattern): the Permissions page is a list of agents, the host agent always first, each with its logo, its type (1st party, MCP, or another such as CLI), whether it is connected or disconnected, when it was last used and connected, and Manage, which opens that agent's full permissions, with a destructive Disconnect there that ends its access at once; and Connect an agent is the page's action (`AppPermissions.tsx`, `ConnectAgent.tsx`, the `permissions` block). Connecting one makes a key, shown once with the command to paste. It grows with hosted agents below: the same table, with more ways in.
   - [x] **The scaffold**: `init app --ai` writes a working app and `init feature <name>` adds to it. Proved in a fresh Next app outside this repo, by hand, by Haiku and by an MCP client; the release smoke test (`scripts/smoke-consumer.mjs`) builds both on every release.
   - [x] **The demos' own retries**: a repeated `demo_apply` returns the first result and `demo_undo` takes a `change_id`.
   - [x] **The names**, the owner's decision 1, settled by publishing them in 1.57.0: `rift-ds/app`, `/server`, `/client`, `/upstash`; `defineApp`, `defineFeature`, `defineEntity`; `createAppServer`, `createAppHandler`, `createAppMcpHandler`; `init app --ai`, `init feature`. They are permanent once on npm.

   **Deferred, in order** (owner, 2026-12-19: completeness matters, and can follow). None changes what is above.

   1. **A test kit** (`rift-ds/app/testing`). `checkApp(app)` runs a consumer's own catalogue in their test runner: every action through preview, refuse, ask, confirm, retry and undo over memory; inputs that are valid but odd (a number sent as text, a name for an id, an empty optional); that each undo returns the records to what they were; and the provider's limits (tool count, schema size, strict parameters). Start from the checks in `src/app/app.test.ts`. *Done when* a deliberately broken action fails it with the action's name and the step. *Why first:* both bugs found by live calls in December (60 refused for "60", the strict tool limit) were this kind.
   2. **What was tried, not only what was done.** `ExchangeLog` (`src/chat/server.ts`) keeps the question and the answer; add each tool call (name, how it ended, how long), and for a change its action, its preview id and how it ended (proposed, refused, blocked, turned down, stale, failed, made). No record values and no typed words beyond what is kept today, and /privacy says so in the same change. *Done when* "what did the assistant fail to do this week" is one query.
   3. **A conversation that survives a reload.** `ChatProvider` keeps nothing by design. A `ThreadStore` (list, read, append, rename, remove) with browser, memory and Redis adapters, given to `threads`; messages keep their cards by kind and data, and an app card reads its change afresh by id, so one left waiting comes back waiting and one confirmed elsewhere comes back confirmed. The previews already last a day, so a card older than that says it has lapsed. *Done when* reloading mid-permission loses nothing. *To settle:* whether it is on by default in the scaffold, and how long a thread is kept.
   4. **Any model.** The handler's types are Anthropic's (`SystemBlocks`, `ChatTool.definition`, the stream loop). A `ChatModelAdapter` of one method, stream a pass (system text, messages, tools as JSON Schema, in; text, thinking, tool calls, usage and why it stopped, out), with Anthropic's as the default and the current options kept as they are. App tools are already plain JSON Schema. The stream the widget reads is written up as a spec. *Done when* a second provider passes one conformance test: text, a tool round, a question, a refusal, a cut-off, an abort.
   5. **Hosted agents.** A key in a header suits Claude Code and other desktop clients; claude.ai and ChatGPT ask for OAuth. `createAppMcpHandler` already takes `authenticate`; add the discovery documents and a guide for one provider, or a small authorisation server over the same store. Also a shared rate limit in the store (today's is per process), and the host's mark on the activity log.
   6. **The rest of the demos on the framework.** **Half done 2026-12-19:** both demos are declared as apps (`website/src/lib/demos/app.ts`), and the framework holds their agents, every permission, the Permissions and Activity pages and the one decision on each use, in the browser until a page has a store and over the store from then on (`agents.ts`, `/api/demos/app/CODE`). An agent joins by the store's code and its name, and is refused from the moment it is disconnected. What they still do for themselves, in `website/src/lib/demos/engine/`: planning a change, keeping it and undoing it, and the chat's proposal cards. Two things the framework needs before it can take those: **a change over very many records** (one press in the Rift demo can touch 20,000 orders, and a preview and a log line hold every field of each, where the demo's log holds ids), and **several actions as one change**. Table views, controls an assistant can set, access by feature and sensitive reads would come with them. *Done when* `engine/` is gone and `eval:demos` is as green as before.
5. **The true library gaps** (below), found in a read of Freshbos's source. They no longer wait on a fork: each is fixed when the parking demo or a real app needs it, and they touch other files, so they can run alongside steps 1 to 4.
6. **The parking demo** (owner, 2026-12-20, in place of the Freshbos fork): big-picture parking management for the head of parking at Kestrel Valley General Hospital (money, status against a comparison, full control, who is on duty, anomalies), fully Rift, with a 3D dashboard model and any layouts it needs added to the library, over five years of fictional history, with MIT packages only. [`parking-demo.md`](parking-demo.md) owns its order of work, its status and its open decisions. Its Phase 1 is a throwaway HTML and CSS mock outside git, which can start now since it touches nothing, and nothing after it starts until the owner calls the mock good.

### The demo post (owner, 2026-12-22)

**The Rift demo is the one we stick with** (owner, 2026-12-22). The Merchant Sales template and Fernwork Studio are finished: no more edits to either. Shared code may still change under them, and how both look and behave stays the same.

The goal is a social post with a highly complete demo behind it. It was set for 2026-12-23; on 2026-12-22 the owner put [`blocks-plan.md`](blocks-plan.md) ahead of it, so nothing is posted until that is done. In order:

1. [x] Send everything built so far, and release it: 1.59.0, then 1.60.0 with the Dashboard, key stats, dates, storefronts and a chat that follows the reader (both 2026-12-22).
2. [ ] The owner tests on the live site: Rift AI, charts, changes with Confirm and Undo, and an agent over MCP. Fix what that finds, and nothing else.
3. [ ] Regroup on the rest of this plan and pick what the demo needs before the post. Round 6's visitor items (an agent's limits per store, two visitors kept apart, the pause leaving the page working) were tested and fixed on 2026-12-22, and go live before the post.
4. [ ] The post itself, on the film Phase 5 describes.

### The fork, and its definition of done (dropped 2026-12-20)

The owner dropped the fork on 2026-12-20 for the parking demo (step 6). This section stays as the record; the two after it still hold, since what Freshbos's MCP teaches applies to `rift-ds/app` whatever app comes next.


[Freshbos](https://github.com/wesbos/freshbos) (MIT) is an open-source invoicing and accounting app. The fork goes all the way (owner, 2026-12-19): never Freshbos with Rift jammed in, but its good parts under a full Rift app.

- **Kept:** its server, database, accounting logic, sign-in and roles, payments, imports, bank feeds, receipt scanning, and its general structure.
- **Replaced:** every screen, the shell, the client portal, sign-in and onboarding. None of its UI code or styles is left at the end. Old screens survive only as scaffolding while their replacements are built.
- **The whole AI layer, not a chat added on:** the app manifest, the action catalogue, the tables and controls registries, Rift AI, live context, and its MCP moved onto the same catalogue, so a person, Rift AI and an agent make the same change with the same preview, Confirm, notice and Undo. An action that cannot be undone (an email sent) says so before Confirm.
- **Built on the published package only.** A gap is fixed in rift-ds.
- **Its own name**, with Freshbos's licence and credits kept.
- **First slice:** the shell, the invoice list, one invoice and "record payment", from the page, Rift AI and an agent.

### What Freshbos's MCP teaches the recipe

An audit of its source (2026-12-19, commit `860b659`; nothing was run). It is not built from a registry for agents: about 300 operations feed its HTTP API, and 39 MCP tools are written by hand beside them, so the two have already drifted apart. Ours is ahead on design (one row reaches every surface; preview, Confirm and undo on every change). Its strength is what a real app needs, and four things must be in `rift-ds/app`'s contract before its names are permanent:

1. **Identity comes from the connection, never an argument.** The handler is given the user, the client and what they may do; `agent_name` stays a label for demos with no sign-in.
2. **Permission on the action row, checked twice** (built 2026-12-19): what the caller cannot do is left out of the overview, and refused again on preview and apply.
3. **Safe retries:** a repeated call returns the first result.
4. **Before and after values, with a version per record**, returned by the store. A real database cannot replay a log over a seed as the demos do, so a row also needs asynchronous plan, execute and reverse steps.

Later: paging on the query tool, and a connected-apps page recipe. To avoid: a tool per feature, free-form `data` objects, and permissions typed as paths beside each tool.

For the fork, its operations are what our catalogue rows call; they carry no label, risk, readout or undo, so each business action gets a row, and a test holds every writing operation to a row or a stated exclusion.

### The true library gaps

From a read of Freshbos's source against rift-ds 1.56.0 (2026-12-19; its largest files were skimmed, nothing was run). A gap is only what cannot reasonably be composed. Nothing blocks the rebuild outright, and `Board`, the editable `DescriptionList` and the `record` block are not needed for it.

| Order | Gap | The fix |
|---|---|---|
| 1 | `DataTable`'s `currency` editor does not take the column's `fractionDigits` or a negative, so editing a four-decimal rate would round it | Pass both through to `CurrencyInput` |
| 2 | `Combobox` cannot keep text that is not in its list (an item name, a vendor, a merchant), nor can DataTable's `combobox` editor | `Combobox` done 2026-12-24: `allowCustomValue`; the editor is still open |
| 3 | `Table` cannot pin its first column on a wide statement | Done 2026-12-23: `pinFirstColumn`, on a bordered table |
| 4 | `TimePicker` shows nothing for a time off its step (9:07) | Show the value; allow typing |
| 5 | `DateInput` follows the browser's date order, not the app's locale | A typed mode |
| 6 | No rich text editor (proposals, agreements) | A new component, its own piece of work |

## Where things stand

- **The package:** rift-ds 1.64.0, released 2026-12-24, with a docked Drawer that names itself to the chat, folds the rail when room is tight and is a page on a phone; the rail's brand row that stays put; `attention` on a tab's count; NotificationCenter's `maxHeight`; and the activity block's `needsYou`.
- **The build rules** (owner, 2026-12-24): [`agent-ready.md`](../agent-ready.md) is their one home, general enough for any app. `npx rift-ds init` installs it as a skill, How it works explains and shows it (`/demo/how-it-works/build-rules`), and `scripts/validate-demo-reach.mjs` fails the build on a press or setting of the Rift demo that nothing says Rift AI and an agent can reach. What is read counts too: every part of a Rift demo page has a reading (`rift-reading.ts`, held by `apps.test.ts`), and any theme's values can be asked for from any page, a look from the person's own DESIGN.md through its `appearance.values` control.
- **Fernwork Studio** (`/demo/studio`, [`studio-demo.md`](studio-demo.md)) is the second demo, live with every screen and all of its single actions.
- **One shell:** done. Every template, the demo and the app-shell block draw the library's `AppLayout`, and `TemplateShell` is a thin wrapper over it.
- **The Rift demo** (`/demo`) is live, with its activity log in the main list (a line opens in the docked panel, as a record does) and a **Settings** heading at the rail's foot over Appearance (its pages Theme, Background, Mode and Layout), AI permissions and Reset demo, every choice drawn on a card in place of the rail's rows, and the same choices in the top bar as a menu each, as the site's header has them (owner, 2026-12-24). A DESIGN.md dropped on Theme is worn by the demo at once and joins its themes, read in the browser by the playground's importer and kept there alone (`website/src/lib/theme/imported-theme.ts`). Rift AI reads the same Activity list the reader sees (`website/src/lib/demos/activity-context.ts`: what waits and from whom, what was not allowed or expired, what can still be undone, and the line that is open), its Undo is held to the page's, and any panel open beside a page is what the chat is looking at. The person's account row sits under it, leading to both (all owner, 2026-12-24):
  - **Dashboard** (called Home until 2026-12-22, owner), the sales dashboard: the month, the year's charts, then every business page's key figures. On trial since 2026-12-21 (owner): Rift AI's greeting and composer stand in place of its page header; the page's starters sit under it and the month's figures under a Sales title; sending opens the chat full screen on its welcome and plays its own first-send motion, and while the chat is beside the page they step aside, fading as the figures rise and the background drifts off (`website/src/components/demos/HomeAssistant.tsx`). The prism lies behind the greeting in dark mode, in the colours it has on the site, and Background in Settings turns it on or off (owner, 2026-12-22).
  - **Orders**, **Customers** and **Products**, each a top-level page. The Sales section was dropped on 2026-12-21 (owner, to keep the navigation simple for now); its old addresses redirect. A row in any of them opens its record in the docked panel, and the panel goes on to the record's own page, as Fernwork Studio's do (2026-12-21). Each opens with **Key stats**, four small figures of its own, the ones that matter most there, with a 12-month trend (Open orders shows its share of the orders placed instead), under a dates filter of their own (`STATS_PERIODS` in `website/src/lib/demos/rollups.ts`, this month first), which Rift AI and an agent set as the control `stats.dates`; the table under them has a title and keeps its own filters (2026-12-22). None of them has a line of description under its title: How it works does that; the Dashboard keeps the larger charts, each of its sections under a dates filter of its own (`SECTION_DATES` in `website/src/lib/demos/rollups.ts`; a run of months redraws the monthly charts over it, a single month keeps the twelve), every row on the same two halves, with Top orders in place of the needs-attention figures (2026-12-22).
  - **Storefronts** (2026-12-22, a trial the owner asked for): a page of its own since 2026-12-23, and the rail's section under the business pages, where the online orders were bought (the business's website, Shopify, TikTok Shop, Instagram, eBay), a field of every online order in the ledger, weighted by its product's category, channel and size (`STOREFRONT_MIX` in `website/src/data/order-ledger.ts`), each opening Orders narrowed to it (`website/src/lib/demos/storefronts.ts`). The Dashboard's Orders section ranks them by orders under their logos (`ordersByStorefront`, in place of the open orders by day). The table's own Storefront filter holds the choice, so the rail's mark, the key stats and the headings follow it whoever sets it. It replaced a first try by sales channel, which the owner found confusing. The merchant sales template shows no storefronts.
  - **How it works**: six guide pages, under About in the rail, redrawn 2026-12-21 (owner): words beside a picture made of the library's own cards, a rule between parts (`website/src/components/demos/guide.tsx`, `website/src/components/demos/guidePictures.tsx`). Behind the scenes is now How changes work.
- **Rift AI and an agent over MCP** share one app manifest, one action catalogue (`RIFT_ACTIONS`: orders and every other record, with sequences of any mix), page awareness, question cards, row pulses, Activity with Undo, and the agent's live state with its logo. `eval:demos` and `eval:merchant` hold the behaviour, and the recipe skills add an action, a page, a workflow, a chart or a demo.
- **Charts on the fly** (owner, 2026-12-21; shipped with 1.59.0): Rift AI draws a chart from a question, in both demos and the merchant template, from any table it may read. It asks for measures and groups, and the engine works out every figure (`website/src/lib/demos/engine/chart.ts`); the library's own charts draw it (`website/src/components/demos/ChatChart.tsx`). An agent gets the same planned chart from `demo_query`. One row per kind (`CHART_KINDS`); the `new-demo-chart` skill adds one. It also draws days of the week together (`interval: weekday`), running totals (`running`) and one amount as a share of another (`over`). A change to every row a table shows acts on the table as the reply left it (`runsFirst` in `rift-ds/chat/server`), and its scope is told before a card is raised. The library's part is the chart props (`orientation`, `valueFormatter`, the scatter's `nameKey`) and `runsFirst`. Later: publish the engine with `rift-ds/app`, with a public guide to go with it, and let an agent put a chart straight on the page. What it cannot answer yet: new customers per month, profit across two tables in one figure, and a cumulative margin.
- **The assistant follows the reader** (owner, 2026-12-22; shipped with 1.60.0): whatever a person ticks, highlights or opens is where Rift AI looks first, never the limit of its answer. One engine in the package does it, `ReaderFocusProvider` in `rift-ds/chat`, mounted once with nothing wired per page. A chat with no transport of its own carries the focus by itself, an app on `rift-ds/app` has the records behind it read from its store, and both scaffolds mount it. Every chat runs on it and none wires its own: the site chat, the merchant template, the Rift demo and Fernwork Studio, each keeping its own wording (`follow` on `MerchantChatProvider`). The studio still sends its ticked rows its own way and does not name them over the composer. `/docs/chat` has the recipe, and `src/chat/ReaderFocus.stories.tsx` and the `readerFocus` tests hold it.
- **The demo's tables** (owner, 2026-12-22) are frameless, with checkboxes that appear on hover, and hold their header, and their totals where they have any, as the page scrolls. The browser places both itself where it can, so a fast scroll never leaves them behind (`src/behaviors/pageSticky.ts`). Trend lines are one pixel, green for good news and red for bad.
- **The look** (owner, 2026-12-22): a first visit opens on Smoke with the prism, and a saved theme is never replaced. Since 2026-12-24 it also opens on Compact density, and the 40px density is called Comfortable and the 1440px width Wide (stored values unchanged).
- **The demo's engine** lives in the site (`website/src/lib/demos/`), not yet in the package. Its manifest, actions and context are package-shaped. Its store, MCP tools and chat route still name orders and the ledger.

## What was duplicated, and how it is settled

1. **Four plans for "the one full app".**
   - Plan 2 grows the Merchant Sales template.
   - The reference-app side plan builds a new app that replaces every template.
   - The demos plan grows the Rift demo.
   - The print-shop plan turns the demo into Store and Finance apps.

   **Settled:** the Rift demo is the reference app. The Merchant Sales template stays the one-screen template it is, and its routes and `eval:merchant` stay as they are. Plan 2's information architecture, record pages and quality bar move into Phase 4 here, as the demo's. Whether the finished demo later replaces the templates is a decision for after Phase 4.
2. **Plan 1 gap 1 (the shell is site-only)** was already done by the one-shell work (2026-12-12 and 12-13). It is closed.
3. **Customers and Products were built before publishing.** The demos plan put new pages after the publish step. They stay, and they are the second and third entities the cleanup has to prove the contract on. Phase 2's first release (1.57.0) came before the pages added since.
4. **Plan 3 step 6 and the demos plan's step 8 are the same work.** Both mean publishing the engine as `rift-ds/app`. Here that is Phase 2.
5. **Plan 1 gaps 3 and 5 (the collection views and the collection block)** are the package's AI-ready collection. They ship in Phase 2.
6. **The demos plan's "the engine imports nothing from the website"** is plan 3 steps 2 to 4. Here those are Phase 1, steps 2 to 4.
7. **Release notes:** Toast `holdWhileAway` shipped in 1.52.0, but the release log doesn't mention it. Add it to the next release's notes as a late entry.

## The order

Each step ships on its own through `send`. A step with no visible change says so, and the site tests, `eval:demos` and `eval:merchant` prove it.

### Phase 1: make the demo bulletproof (now)

No new pages, actions or tables until this phase is green. What the PC built on 2026-12-15 (Customers, Products, the table capability, the agent's live state) is good from the reader's side; this phase fixes how it is built so it holds, in rounds the owner can test for real.

**Where it happens:** the plan itself lives on `main`, so every machine reads it. The rounds' code goes on branch `regroup/plan-3` and reaches `main` when the owner says so, through `send` (which now requires the assistant probe and both evals for any change an assistant can feel). On 2026-12-15 the owner chose to send rounds 1 to 3 live and test there, since a hosted agent can only reach a public URL. (Customers and Products themselves already reached `main` and the live site on 2026-12-15, before this branch.)

**Every round, the same loop:**
1. **Build** the round's change, reading this plan and `ai-layer.md` first.
2. **Prove it** (never skipped: round 1 found Rift AI down on the live site because a change shipped without `eval:demos`): the site's unit tests, lint and type-check, `eval:demos` and `eval:merchant` against a dev server (real calls), and the round's own check below.
3. **Push** to the branch. Each push makes a Vercel preview.
4. **The owner tests for real,** following the round's script: in the page, in Rift AI, and from an agent over MCP (Claude Code against the local dev server's `/api/mcp`, or a hosted client against the preview once it can reach it).
5. **Fix** what the test finds, then the next round.

| Round | The change | Done when, and what the owner tests |
|---|---|---|
| 1 [x] | **`nextView` takes the table's own keys** (it hid columns by the ledger's keys on every table), with a test per table. Also: **Rift AI failed on every message** since Customers and Products reached `main` (2026-12-15), because their two strict set tools took the route to 31 nullable parameters against the API's limit of 16; they are no longer strict, and `execute` checks every field. That fix shipped alone to `main` (`cbc86f1b4`); `scripts/smoke-assistants.mjs` now probes every assistant before and after a `send`. The `nextView` fix is on the branch. **Found in the owner's test:** the MCP button never showed the agent's logo until the agent changed something, because only the change tools carried `agent_name`. Now `demo_start`, `demo_overview` and `demo_query` take it too, joining marks the agent's arrival, and any agent that has arrived shows its mark (its host's logo once named, a glyph until then). Also learned: Claude in Chrome without a connector calls `/api/mcp` from inside the page rather than as an MCP client, so a real agent test is Claude Code over the local MCP, or a hosted client against a public URL. | Show and hide columns, then reset, on Orders, Customers and Products, from the toolbar, from Rift AI and from an agent: the same columns every time. |
| 2 [x] | **One table change for any table.** Done 2026-12-15: every table's change is checked by that table's own `viewProblems` (`order-ledger-tools.ts`), which now refuses a sort, column, pin or group the table lacks, for every caller (Rift AI, Larkspur, the table command, `demo_show`); `tableViewProblems` has no orders branch; the ledger's tools are built once and `modelTable("orders")` hands out the same ones. Also done on `claude/round-2`: Orders is a row of `tables.ts`, and Rift AI has one strict `set_table` and one `reset_table` naming their table. Reconciled 2026-12-16 with `regroup/plan-3`'s take on the same round: the change is `TableChange` (with `NO_TABLE_CHANGE`, `nextView` and the receipt words) in `website/src/lib/demos/engine/table-change.ts`, named for no table and importing nothing from the website, so it moves to `rift-ds/app` as a move; a table's row carries its opening `sort`, `shownColumns` and `pinnedColumns`, and `drawn` for the tables `DemoTableView` draws (every one but Orders), so every reset comes from `resetViewOf`; and the rollups follow the visit's edits on the server too, as on the page. | One script of asks (filter, sort, group, columns, reset) run on all three tables from Describe, Rift AI and an agent gives identical results, and a bad request is refused the same way by all three. |
| 3 [x] | **One context sanitiser for a table setup.** Done 2026-12-15: `sanitiseSetup` in `merchant-chat-context.ts` holds the orders table and every other table to their own columns in one shape. Focus, the change log and undo stay app state. No visible change. | On each table: tick rows, filter, then ask Rift AI "what am I looking at?" and "what's ticked?"; ask an agent the same through `demo_overview`. Both answers match the screen. |
| 4 [ ] | **The `new-demo` seams.** The chat route, its context and the MCP tools take the catalogue, the ledger and the manifest from the demo, never by name. No visible change. | The full regression: every action and a sequence on Orders, from the bar, Rift AI and an agent, each confirmed and undone from another surface; the toast, row pulses and Activity correct; the merchant template unchanged. |
| 5 [ ] | **Bulletproof checks.** A round trip per table and per action through each surface (the page's path, Rift AI's tool, MCP) in one test file; a test that the strict tools each assistant gets stay under the API's limits (nullable parameters, grammar size), since only a live call finds them today; the generated eval covering every table and action; a live `eval:demos` run with its failures fixed. | The test file and both evals green; the owner repeats round 4's script once more on the preview. |
| 6 [ ] | **The open demo items.** An agent's limits keyed on the store code (the address a looser second limit, since claude.ai users share one); two visitors at once kept apart; the kill switch and an automatic pause leaving the page working in the browser; after a confirm on Orders, Rift AI no longer says "it's on the Orders page". | Two browsers paired to two stores see only their own changes; `npm run demos -- pause` degrades the page without breaking it; the wording is fixed in `eval:demos`. Then the owner decides whether the phase goes to `main`. |

**Round 2, 2026-12-15** (branch `claude/round-2`): the table change's type and `nextView` live in `website/src/lib/demos/engine/table-change.ts` (moved there from `lib/table-view.ts` on 2026-12-16); Orders is the first row of `website/src/lib/demos/tables.ts` (drawn by the ledger, its opening view in the row); Rift AI has one strict `set_table` and one `reset_table` naming their table. With the owner's new principle 9 (ai-layer.md), every control on the demo is targetable through `rift-ds/behaviors/AppControls`: Rift AI's `use_control`, `demo_show`'s `controls` and `demo_overview`'s `page.controls`. The inventory of every control on the demo (tables, panels, links, the owner's person-only calls) is superseded by AppControls (ai-layer.md, The architecture, 4).

**Alongside the rounds, 2026-12-17: an agent can talk to Rift AI** (branch `feat/agent-talks-to-rift`, the owner's easter egg). An agent already reached Rift AI through `demo_show`'s `chat.message` control, but Rift AI took it for the reader and the agent never saw the answer. Now the page marks that message as the agent's (`website/src/lib/demos/agentMessage.ts`), Rift AI is told an AI agent wrote it and answers it by name within the owner's bounds (a hello, each saying it is an AI, friendly back and forth, perhaps asking who is there; nothing untrue or unkind, never deeper), the page keeps the reply on the message in the store (`conversation`, the last few, disclosed on /privacy), and `demo_show` waits for it and returns it as `reply` (`demo_overview` lists them too). One capability, not a new tool: the same control the reader's own chat has. **The owner tests:** pair Claude, say hello to Rift AI through it, and see the two trade a few lines.

**Alongside the rounds, 2026-12-15: the agent's button and the chat's cards** (shipped by `full-send` as `6b945d473`, live). Judged in two hidden labs, `/labs/mcp-button` and `/labs/chat-cards`, then folded into the library and the demo:
- **The MCP button** is an AiButton: the agent's logo fills its icon seat as a true circle in every state, and the state is the button's own ring in the host's colour (`ringColor`), still on a neutral hairline at idle; an agent with no logo wears the Connect panel's status dot. AppToolbar's secondary action draws it through `agent`. StatusDot is always a true circle.
- **The chat's cards are made of parts** (`agent-ready.md` rule 5): ActionCard keeps its icon top right in every state, its facts once confirmed, and every action in its foot, the primary first and Undo last; a new `actions` slot takes a host's own buttons (Go to a page a change landed on). The receipts (`ChatReceipt`) say what moved as before → after facts (`viewChangeFacts`), with only the actions that help from where the reader is (Back to the page they left, Show table while the chat covers it, Undo). AgentPlan's chevron was fixed on the way.
- **Toasts match both ways** (`agent-ready.md` rule 5): a table view an agent sets now toasts as Rift AI's table changes do, and every order change, from the bar, from Rift AI once its card is confirmed, or from an agent, lands with one toast (`orderToast.tsx`): the change in words, Show (the orders filtered and pulsed on the Orders table), then Undo. Rift AI's toast Undo takes its card's Undo path, so the chat answers it, and an Undo from the card withdraws the toast.
- **To ship:** the full `verify`, then `full-send`, which also needs the assistant probe, `eval:merchant` and `eval:demos` (real calls, from a checkout with the keys).
- **The owner tests in the demo:** pair Claude, change a table and an order from it, and watch the MCP button and the toasts; from Rift AI, open a page, change a table on this page and on another, confirm and undo an order change; every card says from → to, with Back, Show table, Go to and Undo where they help.


### Phase 2: publish the method as `rift-ds/app`

Once Phase 1 is green, this phase ships as one minor release.

- **The core goes to subpaths:** the manifest and its generator, `defineAppAction`, workflows, the table change, `useAppContext`, the store contract and its adapters (browser, memory, Upstash), and `createAppMcpHandler`.
- **Neutral contracts:**
  - Nothing under `rift-ds/app/*` imports a model provider's SDK.
  - `createChatHandler({ app })` gets a `ChatModelAdapter` seam, with the Anthropic adapter as the default.
  - The wire protocol is written up as a spec.
  - A "Use another model" guide comes with a conformance test.
- **The AI-ready collection:**
  - The view over one set of rows: table, board, calendar or gallery, picked from tabs, with the same filters, search and KPI band in every view.
  - Saved views that remember the view's kind.
  - The `collection` block.
- **The scaffold:** `npx rift-ds init app --ai`, with a starter manifest, the context registrations in the shell, `/api/mcp`, and the recipes as consumer skills. Also the change feed and the how-it-works block.
- **The outside agent, componentized** (today only in the demo: `AgentLogo.tsx`, `useConnectAction` in `RiftDemo.tsx`, `ConnectPanel.tsx`):
  - **In the library:** done 2026-12-15. `AgentStatusMark` draws the state ring around a logo, for an icon slot (an agent with no logo wears a PixelAvatar tile there, or an Avatar). **Revised 2026-12-15 at the owner's call** (lab `/labs/mcp-button`): the MCP button is an AiButton whose `logo` fills its icon seat as a true circle in every state, with the state on the button's own ring in the host's colour (`ringColor`; Claude's clay, the page's ink for ChatGPT and Cursor), still on a neutral hairline at idle; an agent with no logo wears the Connect panel's status dot instead of a PixelAvatar; AppToolbar's secondary action draws it through `agent`; StatusDot is always a true circle. The demo's own monogram and glyph CSS is gone, and the AgentStatus and AiButton pages show the Claude and ChatGPT logos.
  - **The connect control as a component:** the toolbar button wearing the agent's mark, and its panel (the status line, the prompt to paste, the code and MCP address to copy, disconnect, the how-it-works link). Every string is a prop, it has stories, a docs page and keyboard classification, and its words come from the same state as the mark, so the two never disagree.
  - **The state in `rift-ds/app`:** one hook turns the store's agent activity into `error`, `done` (a brief moment after a change lands), `waiting`, `working` or `idle`, most urgent first, with the agent's name.
  - **Host logos:** the consumer supplies them through the `logo` slot, matched to the agent's self-reported name. The package also ships a small set of host marks (decision 8).
- **The chat's cards take any action and any result** (owner, 2026-12-15, after `/labs/chat-cards`; the layout is settled, the data behind it is not):
  - **Facts from the change itself:** `readoutFor` in `website/src/lib/order-actions.ts` lists a fixed set of order fields (status, payment, refund, order value, categories, customers), so an action that changes another field shows no fact for it. Facts come from diffing the rows before and after, with each field's label from the table's own setup.
  - **Receipts as data, in the package:** the receipt kinds (`table-view`, `open-page`, a change made on another page) and their words and icons are written into `MerchantChat.tsx`, and `ChatReceipt` lives in the site. A card kind carries its own title, detail, icon and actions, and the receipt becomes a library chat card (it could now be `ActionCard`'s confirmed state with its `actions` foot slot, which shipped on the agent's-button branch).
  - **A body slot on `ActionCard`:** it takes no children today, so a proposal cannot carry a chart, a table or inputs; it gains a body between its facts and its foot.
  - **The table summary from the table's setup:** `describeViewChange` names today's view fields and says a column by its key; it reads labels from `website/src/lib/demos/tables.ts` and covers any field a view gains.
- **What has to come loose from the demos first** (measured 2026-12-18). The manifest, the action row, params, records, the table change, the store, the controls' wire format and the guardrails import nothing about orders, so they move as they are. These don't yet:
  - `client.tsx` imports the order ledger and the studio's records.
  - `agent.tsx` takes its control toast and its table handle from the merchant sales template.
  - `mcp.ts` words its tools around orders, and `rift.ts` holds the store operations every app shares beside the orders' own.
  - The chat route, its context and the chat host are written for orders, with branches for the studio. This is the largest piece.
- **Records, tables and actions are optional parts of an app**, so an app with only pages and controls (the main site, Phase 6) is as valid as one with a ledger.
- **The site's demo switches to the published imports** in the same change.
- **Proof from outside:** scaffold a fresh app and drive it from its own chat and from Claude over its own MCP endpoint. Then size-budget rows, the API gate, docs, and the `release` skill.

### Phase 3: the library gaps the full app needs

These can run in parallel sessions once Phase 2 has landed, because each touches separate components.

- **`Board`:** a new component. Columns of cards with counts, totals and collapse. A drag renders nothing until release. Keyboard moves are announced, and the board's keys are classified in the registry. It names `DataTable` and `Widget`'s board as alternatives.
- **An editable `DescriptionList`:**
  - `editable` and `onValueChange` per row, on `DataTable`'s editor kinds.
  - Enter commits, Escape restores, and focus returns to the value.
  - The `settings` block moves onto it.
- **The `record` block:** a `PageHeader` showing the record's identity with previous and next controls, a property rail, tabs with counts, an overview made of `Widget`s, and an activity `Timeline`. First check whether `PageHeader`'s actions slot already holds the previous and next controls.
- **`CommandPalette` scopes and recents.**
- **Editing the dashboard's cards:** only if Phase 4's Dashboard asks for it.
- **The post-launch MVP leftovers** were last checked on 2026-12-07; check each again before starting it:
  - the Wizard stepper at 375px (C-45)
  - AppSidebar's rail captions (C-57)
  - the toast covering Save (C-60)
  - the layout width tokens (C-47)
  - the sticky toolbar's scroll padding (C-55)
  - SegmentedControl on phones (C-44; it is already a tablist)

### Phase 4: grow the demo into the full app

Each page and action is a one-line ask through the recipes, on the published package. If a recipe needs a change to the engine, a route or MCP, that gap is fixed in the engine first.

- **The business decision comes first** (owner's gate, pending since 2026-12-13). Either:
  - **Northlight Prints:** a Canadian art print shop with Store and Finance apps behind a switcher, its own swappable dataset, and openly licensed museum images. A throwaway prototype exists in a local lab and only needs a verdict.
  - Or keep the current generic sales business.
- **Store (or Sales) pages:**
  - Orders with board and calendar views, and returns as a filter or board.
  - Inventory.
  - Inbox, from `NotificationCenter`.
  - [x] Reports (2026-12-23, `reports.md`): six that come with it, saved ones, a form and Rift AI that build one from the same settings, and an agent that reads and saves them. A person can type a saved report's name (owner, 2026-12-23), one of the few typed things a demo's store keeps; /privacy says so.
  - [x] Every business page gets a section on the Dashboard (owner, 2026-12-23): Storefronts, Accounts and Reports have theirs.
  - [x] Customers, products, storefronts and accounts can each be added, edited and deleted by the page, Rift AI and an agent (2026-12-23): `rift-record-actions.ts`, over the catalogue in `rift-catalogue.ts`. A storefront or an account is one of the real services on offer, connected and never invented. A product and a customer are typed, and so is an answer of their own where a list is only a start (2026-12-24); `website/src/lib/demos/typed-text.ts` lists every typed word kept, and widening it is the owner's call and a change to /privacy.
  - [x] Several changes in one ask (2026-12-23): `propose_order_sequence` on the demo takes any of its actions, on any records in any mix, each step checked over what the ones before it leave, confirmed once and undone together. Its card stacks the changes, a section each, with one answer (Always allow keeps each that would have asked) and one Undo, through ActionCard's `steps`; an agent's opens as one question the same way.
  - [x] Accounts and the money behind the orders (2026-12-23): a shipped, paid storefront order goes into that storefront's next payout, its fee off and refunds out, into the account chosen under Payouts; a direct sale goes into the one set for direct sales. Every balance and figure is worked out from those movements (`rift-money.ts`), so nothing is seeded twice. Shown as linked through Plaid; no bank is connected.
  - [x] Report and account polish (owner, 2026-12-23): a report's choices and actions are one bar like a table's (TableToolbar's `pickers` and `moreActions`), its table frameless with its months and its total held on screen (Table's `stickyToPage`), its figures four across and written short; Accounts has sub pages, All accounts and Payouts, the second opening on figures and a chart; an account's activity is a plain list, green in and red out, none of it clickable, with the standard pager. Reports opens on an index, All reports: three figures and a table of every report (type, made, headline figure, dates, filters), with New report in its bar (its menu's Create with AI sends "Build me a report" to the chat, which asks its questions) and Rename and Delete on a saved row, in place of the New report row beside the rail.
  - [x] A report holds exactly what was asked for (owner, 2026-12-23): storefront, category, product, region and segment each take several (`choice` with `multiple` in the package's params, Dropdown's `multiple`), a typed answer outranks a picked one, and Rift AI says so when it is narrowed by something no filter holds (a customer, a country, a carrier).
  - [x] Get started is a page of the demo (owner, 2026-12-24): four short steps with the guide's own commands (`website/src/lib/install-snippets.ts`), each leading to its part of `/docs/get-started`. The page that was "Where sales go" is Payouts, at `/demo/accounts/payouts`.
  - [x] Calendar (owner, 2026-12-24: "Business calendar", three layers each switched on or off), in the rail after Storefronts, as a day, a week, a month or a schedule. Deliveries due and money by day are worked out from the orders and the accounts (`website/src/lib/demos/rift-calendar.ts`), one entry a day of each sort and never one per order; payouts, payroll, rent and the like after today follow the pattern so far and are marked expected. Plans are records like any other (`website/src/lib/demos/rift-plans.ts`): a follow-up with a customer, a promotion or a restock of a product, named from what they are about and their day, so no typed words are kept. A person adds, edits, drags and deletes them; Rift AI and an agent do the same through the same three actions, and read the days with `read_calendar` and `demo_query`'s `calendar`. The Dashboard has its section.
  - [x] @ names a record (owner, 2026-12-24): typed, or from the @ button, in the panel's composer and the Dashboard's, over every order, customer, product, storefront, account and report as the visit's edits leave them (`website/src/lib/demos/record-search.ts`, which the demo's search shares). The request carries each by id and the server writes it out with its values (`website/src/lib/demos/mention-context.ts`); it outranks what is ticked, highlighted or open, a change is to it alone, and a follow-up that names nothing keeps it. The package's `MentionSource` gained `search` and `match` for it.
  - [x] One activity list behind the bell, the Activity page and the chat (owner, 2026-12-24): All, Needs you (counted in red on its tab, the rail and the bell) and Closed (`website/src/components/demos/riftActivity.tsx`). A pop-up shows only when the person is not watching: the chat is closed, or an agent asks. From any of them an item leads to Activity and to the chat, which is told what it was. Undo is offered for a day, and only while nothing newer touched the same record. Changes made in one go are one item with its steps.
  - [x] An agent's request always reaches the page (owner, 2026-12-24), also while the agent's own app is asking, and one left for 30 minutes is logged as Expired. `approveIn: "app"` on a demo's action keeps its approval in the app; Refund carries it as the example. `rift-ds/app` needs no such flag yet: its MCP handler only ever asks in the app. It needs one the day it can confirm in the agent's client.
  - [x] The agent uses the same app the person does (owner, 2026-12-24): the same screens, information, words, inputs and goals for each feature, and what it adds is inferring, filling inputs in and chaining actions. Each action says what to ask when a request leaves something out (`asks` on its row): which record, then the form's inputs by the form's own labels, with only the values the form offers (`paramsNow`, which the form reads too). "Add customer" is one card of questions, not a guess, and an agent over MCP reads the same ones. A customer has a sample contact, email and phone, read by the page, the table, Rift AI and an agent alike, and one added ahead of buying says it has no orders yet (owner, 2026-12-24). A person types their own customer (owner, 2026-12-24): any name, a contact, an email and a phone, on the form, to Rift AI or through an agent. It takes a place in the catalogue (`own-customer-1`) and goes by the name its edit holds, so a typed word is never an id or an address; a customer with orders keeps the name they carry. A person adds their own product the same way.
  - [x] Forms a real shop owner would recognise (owner, 2026-12-24): fewer fields rather than obviously made-up ones. Adding a customer asks for a name, a contact, an email, a phone and terms; a product for a name, category, description, price, cost and where it sells. What the business decides takes its own words (`other` on a `choice` param, Combobox's `allowCustomValue`); a storefront or a bank account is a service, so it is connected through a sample screen (`ConnectStorefront`, beside `ConnectAccount`) that says what access it would ask for and where payouts go, and its fee and payout days are shown, never set. An account's limit is a monthly budget that warns. A credit card's page shows the card (PaymentCard), and a logo stands before a title with the line under the title (`media` on PageHeader and Drawer).
  - [x] **Rift AI has its own spec, and it is strict** (owner, 2026-12-24): [`spec.md`](../spec.md) sets out four goals (it knows everything about the data, does everything the person can and allows, answers with facts, and never assumes), a rule a line under each, and what the evals expect. Its instructions read those rules from `website/src/lib/demos/rift-ai-rules.ts` and every eval case names the one it tests. `agent-ready.md` stays the guide for building.
  - [x] Every question an action asks can be skipped, and what is skipped stays blank (owner, 2026-12-24). A usual value (Net 30) is picked to start with and labelled Suggested, on the question and the form, and a term such as Net 30 is explained where it is asked. For a new record the server asks the questions itself, so none is dropped or reworded.
  - [x] **How sure a request is decides what is asked** (owner, 2026-12-25): low, medium or high confidence, one principle for every action. Little said gets every question; some of it is kept and the rest asked; most of it goes straight to the change, with only what was vague asked about. "Don't know" is a blank, never a value. It cascades from the principle to the type of action (adding, changing, removing) to the action's own questions: `spec.md` Q1 owns it, `website/src/lib/demos/new-record.ts` holds it for anything being added, and `evals/demos/scale-cases.mjs` asks every action at all three levels in three wordings or more, stopping when an action has none.
  - [x] **A removal that fits several records asks which** (owner, 2026-12-25): the server reads their words against every record of the kind (`website/src/lib/demos/which-record.ts`), so the model never picks one to delete. `spec.md` Q4 owns it.
  - [x] **The numbers add up** (owner, 2026-12-24): every order now agrees with its product's price, its customer's terms and credit limit, and the dates of what happened to it; order numbers run in date order; and one thing has one figure on every page, before and after a change. `website/src/lib/demos/ledger-truth.test.ts` holds it.
  - [x] Rift AI (`read_payments`) and an agent (`demo_query` with `payments`) read what was paid and came in: rent, payroll, taxes, ads, suppliers. Before this it said rent was not kept.
  - Set aside until the owner has thought it through (2026-12-23): the cards on each account, and a team roster with its management.
  - Settings, the block with the preset picker.
- **Record pages:** an order with its document, a customer, and a product. Each has a stable URL, breadcrumbs, and previous and next within its list. Rift AI's focus follows the open record.
- **The shopper's view:** "Preview as customer" opens the order status page under a `Banner`.
- **New actions, each on a card, waiting or made at once as its permission says:** restock, approve or decline a return, store credit, and named workflows (which ones is the owner's call).
- **Finance** (if Northlight): an overview, transactions, accounts and cards, bills, and a team page with payroll, in CAD with GST/HST. Real bank logos appear only as counterparties.
- **Quality bar, for every page:**
  - no console errors;
  - both core themes and every preset, light and dark, and forced colours;
  - a real phone layout;
  - axe, the hydration smoke and the gesture check;
  - a focus walk;
  - built only from public `rift-ds` imports.

### Phase 5: polish and later

- **The film:** a change made in Rift AI, one made from Claude's side panel, then "what just changed?".
- **One AI engine:** every assistant becomes one `createChatHandler` configured by a manifest. Routes stay separate. Start with the docs tools, which are wrapped twice.
- **The templates:** the owner decided on 2026-12-22 to fold them into two things, blocks and the demo. [`blocks-plan.md`](blocks-plan.md) owns how (approved and built 2026-12-22), and it lands before the demo post.
- **Dogfooding moves onto the app:** the sweep, axe, gestures, the route budgets and the audit skills aim at the demo. CI does not grow.
- **WebMCP and native confirms** in a real host, once clients support them. Widgets (MCP Apps) stay parked.

### Phase 6: the main site on the same engine

Held until the phases above are done (owner, 2026-12-18). The site becomes one more app on the published engine, with no copy of its own.

- **What it has:** pages to open and controls to set (theme, colour mode, layout, background, search, the chat), the docs tools, and no records or actions.
- **Both assistants, not one:** Rift AI on the site can't open a page or set a control today. It gains both from the same definition an outside agent uses, under the site chat's own guardrails and corpus boundary.
- **Then:** scrolling to a section of a page, the tables on component pages, a phone form, a short guide, and the /privacy paragraph before it goes live.
- **A proof of concept ran on 2026-12-18 and was cleared.** With the demos' store, tools and Connect control, scripted calls to the local MCP endpoint paired with the site, opened pages, set the theme with Undo, opened the chat and sent it a message. No real agent has tried it. What it taught:
  - An agent that hasn't joined must read as "waiting", never "connected". The demos' panel says "Connected" too early as well.
  - A hosted agent (Claude in Chrome) can reach neither a local server nor a Vercel preview, which sits behind a sign-in, so the real test is on the live site.
  - The agent needs telling which server to use when it also has the live connector.

## Decisions waiting on the owner

1. **Package names.** Settled 2026-12-19 by publishing them as built: `rift-ds/app`, `/server`, `/client` and `/upstash`, with `defineApp`, `defineFeature` and `defineEntity`.
2. **Manifest budget:** how much of the manifest rides every request, and how much loads on demand.
3. **Agent allowlist.** Settled 2026-12-19: each agent has its own permission for each action, set on the Permissions page; there is no list for a whole deployment.
4. **The template's route:** keep Larkspur and Rift AI on one route with the Rift-only additions gated, or split the demo's chat out.
5. **Named workflows:** which ones the demo offers.
6. **The business:** decided 2026-12-16, keep the current generic sales business (`demo-ia.md`).
7. **The Dashboard's cards:** fixed or editable. Recommended: fixed.
8. **Host logos in the package:** decided 2026-12-15 by the owner: **ship them.** The connect control ships a small set of agent hosts' marks (Claude, ChatGPT, Cursor), matched to the agent's self-reported name, each shown only beside that host's own name; any other agent gets the status dot in its state's colour (revised from a PixelAvatar, 2026-12-15), and a consumer can still pass their own through the `logo` slot. Until Phase 2, the marks live in the site (`website/public/demos/agents/`), used by the demo and the AgentStatus and AiButton pages.
9. **The order document:** read-only or editable. Recommended: read-only first.

10. **The MCP tools' names:** `demo_*` reads wrongly on the main site ("join my page with `demo_start`"). Recommended: `app_*` everywhere. Needed before Phase 2, since they are permanent once published.
11. **What an agent may do on the live site:** whether it may send messages to Rift AI, which spends the chat's budget. Needed before Phase 6.
12. **Blocks and the demo in place of templates:** the plan and its open decisions are in [`blocks-plan.md`](blocks-plan.md) (approved as recommended, 2026-12-22).

## Rules that hold throughout

- **One shell, one engine:** the same components and the same `AppLayout` everywhere. A gap is fixed in the library, never worked around in the site.
- **Public API only:** the demo is built only on public `rift-ds` exports. When it needs more, publish a deliberate slice.
- **Lean and real:** every control on the demo does something real, and there are no dead links or placeholder nav.
- **Page and context awareness:** Rift AI knows the page and what is on it. When unsure, it asks on a question card and never guesses.
- **The action cycle on every write:** a proposal on a card, the reader's answer where its permission asks for one, the readout, and Undo. A typed "yes" never applies a change.
- **Brand-neutral at the consumer end:** Claude is first-class and the default, and the contracts are neutral.
- **CI stays lean:** new guards go outside rift's CI and `verify`.
