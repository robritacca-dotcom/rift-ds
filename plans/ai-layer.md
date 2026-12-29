# The AI layer: Rift AI, the MCP and `rift-ds/app`

Status: 2026-12-19. This is the design behind the master plan (`master-plan.md`): what the AI layer is, the rules it keeps, and the shape it publishes in. The master plan owns the order of work and the open decisions; this file owns how it works. It consolidates the demos-over-MCP plan that was kept on one machine, with its finished build logs dropped. When a rule here changes, change it here in the same change as the code.

Much of this is built. Where it is, the code's doc blocks, `CLAUDE.md` and `design.md` describe the details; this file keeps the intent, so the rest of the framework and later work don't lose it.

## The aim

The owner's three goals (the master plan opens with them):
1. **Show amazing UX in which first-party AI and MCP AI read and write consistently.**
2. **Make that true by the act of building.**
3. **Make the recipe consumable**, at the very least by the owner when building a real app, ideally by anyone.

There are three parts, and they fit together:

| Part | What it is | Serves |
|---|---|---|
| **The AI layer** | The method: an app declares once, as data, what exists and what can be done. The page, the app's own assistant, an agent over MCP and the eval are thin adapters over that one declaration, running the same checks, so they agree by construction. | Goal 1 |
| **The demo** (`/demo`) | The manifestation of a good AI layer: the place the UX is shown and judged, and the first app built on the method. | Goal 1 |
| **How we build** | The framework for doing it right: the recipes, the type, the round-trip test, the generated evals, and the published package and scaffold. | Goals 2 and 3 |

A change to any part is checked against all three goals. For example, a demo feature that only one assistant can use, or that needed a hand-written prompt, misses goal 1 or 2 even if it looks good.

The detailed goals behind those three:
1. Rift AI knows everything about the demo.
2. It knows every control.
3. It knows the design system when asked, and how the app is built.
4. New pages and content reach it with no prompt work.
5. New controls and workflows are actionable by it and by agents the day they land.
6. The act of building ensures 1 to 5, the way `new-component` brings a page, a story and a registry row.
7. The framework is consumable: an app built outside the repo gets 1 to 6.

**The film it exists for:** the same page, one change made in Rift's own chat (card, Confirm, the table updates), then one made from Claude's side panel (preview, Claude's permission prompt, the page updates live with Claude's mark), then Rift AI asked "what just changed?" answers correctly.

## Principles

The rules are in [`agent-ready.md`](../agent-ready.md) at the repo root, the one home for them: how the demos are built, and what a project built on Rift is given. This file keeps the design those rules are carried out with. Settled wording and dates behind them are in HISTORY.md.

## The UX baseline

The demo's chat over its orders is the baseline. It can change, but only on purpose: a change to any line below is a decision, named in the change and seen in `eval:demos`'s order cases, never a side effect of the plumbing.

- **The action cycle** (design.md's ChatWidget spec). A change is proposed on a card showing what it does and what it leaves alone; on Ask first only the reader's yes on it applies it, and on Always allow it is made at once; the readout follows, from → to; every change, from anyone, has Undo; Undo starts the cycle again.
- **One exchange shape, always:** the reader's utterance, then a reply of the live status line, a card and/or text, and buttons. A card's button is the reader speaking: it sends an utterance and gets a real reply under its own status line, never an injected assistant line. (Silent widget actions, as in some other chat kits, are not adopted.)
- **Chips vs question cards.** Suggestion chips follow an answer and are only suggestions. A question card (`ask_user`) appears whenever two or more choices decide the next reply, and such a question is never asked in words alone.
- **Focus.** Ticked rows, a highlighted figure or cell, or the open record, shown as the chip above the composer; "this" and "these" mean it. It is where to look first, never a limit, and the last thing pointed at wins (`ReaderFocusProvider`, `rift-ds/chat`).
- **The answer's shape.** One sentence for one fact; for several, a lead line, bold-label bullets and a closing line.
- **Starters and follow-ups** per page, held to `SUGGESTION_MAX_CHARS`.

## Page and context awareness

Rules 7 and 8 of `agent-ready.md` own what the assistant knows and when it asks. How it is built:

- **Where the reader is** and **what is on that page** come from live context, reported by the parts that registered there.
- **Where everything lives** comes from the manifest (`pages[].shows`).
- **Navigation is a tool:** `open_page`, generated from the manifest's pages, the same move `demo_show` makes for agents.
- **Agents too:** `demo_overview` reports the page the person is on and what it shows; an agent's change off the person's screen lands in Activity and in a toast with its Show link.

## The architecture

Three layers, each with one home, each read by three audiences: the app's own assistant, outside agents over MCP, and people (How it works).

### 1. The app manifest: what the app is (static, generated)

One manifest per app, generated from registries the recipes write, never hand-assembled. Its parts:

| Part | Source of truth |
|---|---|
| `summary` and `pitch` | the demo registry |
| `pages`: id, title, path, and `shows` (the entities, views and controls each holds) | the demo registry |
| `controls`: label, where, what it does, the actions it performs | `controls` in the demo registry |
| `actions`: the catalogue, with risk, skips and undo | the action rows |
| `workflows`: named sequences over actions | the catalogue (none offered yet: the owner's call) |
| `entities` and tables: columns, operators, choices | the table capability (`tables.ts`) |
| `instructions`: the app's own rules for an assistant | a short file beside the registry |

It feeds Rift AI's context block, `demo_overview` and the MCP tool descriptions, and later an MCP server card. It is size-budgeted: the summary always rides, the rest by section on demand (how much is an open decision).

### 2. Live context: what is on screen now (dynamic, self-registering)

Parts register their context as they mount (`useAppContext`): a table its filters, sort and selection; a KPI band its figures; a page its title; the store its connection and change log. A new page or part is in the assistant's view the moment it mounts. One snapshot, two readers: the assistant's request and the page report agents read through `demo_overview`. The snapshot comes from the browser, so it is structured values only, rebuilt, length-capped and sanitised on the server, and quoted to the model as data, never instructions.

### 3. Tools: doing, never knowing

No tool per feature. Three generic groups:
- **Read:** query, values and find over the data, and the design system's docs tools (`search_docs`, `get_component`), the same deterministic lookups the public MCP serves.
- **Change the view:** set and reset a table, `open_page`; `demo_show` for agents.
- **Change data:** generated from the catalogue. Rift AI proposes on a card; an agent calls `demo_preview`, then `demo_apply`. A new action or workflow row is a new capability for both, with no route, tool or prompt change.

### 4. Controls: AI-ready by construction (owner's call 2026-12-15: the library registers; built on `claude/round-2`)

The owner's direction: a new action, button, control, table or flow (adding a product, say) is AI-ready the moment it is built, never catalogued afterwards. Live context already works this way for what is on screen; controls get the same shape.
- **A control registers itself as it mounts** (`useAppControl`): its id, label, what it does, its values (a closed list, or a checked shape such as a page number or an order id list), its current value, a setter, and whether the person confirms it first. It joins the live snapshot, so both readers see every control on screen now, with no prompt, manifest row or tool written for it.
- **One way to use any of them.** Rift AI's one strict `use_control` (control, value) and an agent's `demo_show` `controls` reach every registered control by id; the page checks the value against the registration and applies it through the control's own setter. The receipt, the toast and Undo come from the registration (from its value before to the value set), so rule 5 holds by construction. A control marked to confirm opens its own confirm, which the person presses.
- **The library's own controls register themselves** inside an app provider, and do nothing outside one: DataTable (page, rows per page, pins, groups, totals, widths, selection), AppToolbar's panels, ChatLauncher (open, model, placement, view, and a message to send), AppSidebar (collapsed, the phone drawer), the Appearance rows. An app built from the library is AI-ready with no code of its own, which is the recipe's point (goal 3).
- **Changing data stays the catalogue's.** A flow that creates something (add a product) is an action row with an input schema; its form is drawn from that schema, so the form, Rift AI's card and an agent's preview share one definition. New: actions that take input, not only ids.
- **The check** (2026-12-24): `scripts/validate-demo-reach.mjs` fails the build when something on the Rift demo takes a press or a change and nothing names the control, action or tool that does the same, or the reason it is the person's alone. It reads source, so it runs with the other checks and adds no CI step.
- Built: `rift-ds/behaviors/AppControls` and `appControlValues` (published); DataTable, AppToolbar, the chat and AppSidebar register themselves; the demo registers the Appearance rows, the bell's count, mark all as read, what needs the reader, the Activity tab, the agent's connection and code, search and the page to open. Rift AI's one strict `use_control` reads the controls from its context; an agent sets them through `demo_show` `controls` and reads them in `demo_overview` `page.controls`; both land through `controlChange.tsx` with the same toast and Undo. Round 2's `set_appearance` one-off is gone. The owner's rule on change: nothing lists a control, so adding columns, choices or controls updates both assistants on the next render (the Foundations, App controls story holds it).
- Actions that take input are built: a row's `params` draw its form (`website/src/components/demos/ParamForm.tsx`), and check Rift AI's card and an agent's preview.

## The engine

`website/src/lib/demos/engine/` while it incubates, written in the package's shape: it imports only public `rift-ds` exports and its names are the package's names, so publishing is a move, not a rewrite. A later step removes the last places that name orders and the ledger.

### The action row

Every field is required by the type, so an action can't exist without what an agent needs:

| Field | Why |
|---|---|
| `id`, `label`, `entity` | What it is and what it applies to |
| `description` | When to use it, written for a model |
| `params` | Typed inputs beyond the targets, validated the same way for every caller |
| `skip` | Why it leaves some targets out, so a preview can say so |
| `needs` | The permission it takes: `write` on every feature it changes, `read` on any other it shows (`agent-ready.md` rule 4) |
| `impact` | `none`, `low`, `medium` or `high`: the most harm it can do, which sets where its permission starts: Ask first for `high`, Always allow for the rest |
| `uses`, `also` | Other actions it does the work of: `uses` always, `also` when its values say so (a price set in an edit). Blocking one blocks this, and `also` asks where that one asks |
| `apply` | The edit, structured values only |
| `readout` | The before → after in the preview and the result |
| `undo` | How to reverse it, or `irreversible` plus a reason the preview states |
| `risk` | `safe` or `destructive`: drives MCP hints, the card's tone and the confirm's wording |

It builds on `defineAction` from `rift-ds/chat/actions`. Sequences (several actions, one card, one yes, one Undo) and named workflows sit on the same rows.

### The store, and many people at once

- **The seed is shared and read-only**, generated the same way every time, so it costs nothing per visitor.
- **Kept from the first change or the first message.** A visitor who only looks keeps nothing. From their first change, or their first message to Rift AI, the server keeps a Shop for them under a cookie that lasts 30 days, and an agent joins it by a code. A first message from a visitor the server has not met carries what their page held (its edits and what they let Rift AI do), taken up into the Shop once (`website/src/lib/demos/shop/adopt.ts`).
- **Paired: one Shop per visitor**, joined by a code (`SHOP-…`) the framework's pairing hands out. The page, Rift AI and the agent all read and write it. Joining by code is also how two people share one on purpose.
- **Structured values only:** ids, action ids, numbers, enum values, never free text, so a store can't carry prompt injection to the next reader. The exceptions: a saved report's name (owner, 2026-12-23), and a customer's name, contact, email and phone (owner, 2026-12-24), a product's name and description, and a person's own answer where a list is only a start (owner, 2026-12-24), each one short line held to a shape (`website/src/lib/demos/typed-text.ts`) and on /privacy; and (owner, 2026-12-17) an agent's message to the page's assistant and that assistant's reply, the last few, length-capped, kept so the agent that sent it can read the answer, and handed back as data, never instructions. Size-capped, expiring a day after its last change.
- **Reads go through edits:** the seed with the store's edits applied.
- **Plans:** a preview stores its plan under a short-lived id, and an apply runs the stored plan, never fresh arguments, so what was confirmed is what runs. A stale or spent plan is refused.
- **Versions:** every write bumps the store's version. A plan whose targets changed since its preview is refused and previewed again; unrelated changes don't block it. Undo reverses the change it names, or the latest, whoever made it, and says whose it was. A record changed again since is put back field by field where its fields stand alone (`takenBack` in `website/src/lib/demos/engine/records.ts`), and otherwise left to the later change.
- **The change feed** records each change's source (page, chat, agent) and the agent's name where given. The page polls the version while visible and fetches only when it moved.

### Guardrails, pauses and the kill switch

Modelled on the site chat's, under their own Redis prefix so they never spend the chat's budget. Outermost last:
1. **Stateless caps** on every demo tool: argument sizes, ids per action, filters per query, rows returned.
2. **Per visitor** (a salted, hashed address): calls per minute and per day, stores opened. An agent's calls count on the store code, with the address a looser ceiling over them, because every claude.ai user arrives from one address; a store an agent opens has a looser limit than one the page opens, for the same reason.
3. **Per store:** writes per minute, the size cap, the version check, expiry.
4. **A site-wide daily breaker:** past a lower mark store creation stops; past the cap the demos pause until midnight UTC.
5. **A spike pause:** an abnormal burst of stores or writes pauses creation for an hour.
6. **The provider's own budget cap**, the one layer that stands if this code has a bug.

**The kill switch:** `DEMOS_ENABLED`; a runtime pause through `npm run demos` (whole group or one demo); dropping one store. **Paused, it degrades, never breaks:** the tools say so plainly, the page says so once and drops to browser-only mode with the person's changes and their Undo kept, an agent's open question goes, and Rift AI keeps working. **It fails closed:** if Redis is unreachable, no store is created or written.

## MCP

### The demo tools

| Tool | Does | Hint |
|---|---|---|
| `demo_list` | Every listed demo | read-only |
| `demo_start` | Opens a store or joins one; returns the code and the page link | read-only |
| `demo_overview` | The manifest, plus the page the person is on and what they've selected | read-only |
| `demo_query` | Reads records through the edits: figures, the rows themselves, or a planned chart with every point worked out | read-only |
| `demo_show` | Moves the person's page and sets its view | changes the view only |
| `demo_preview` | Plan, skips, "will" readout, plan id | read-only |
| `demo_apply` | Applies the stored plan, returns the "did" readout | write; destructive from the action's risk |
| `demo_undo` | Reverses the change named by `change_id`, or the latest | write |

Two ways to pair: **agent first** ("show me the Rift demo" → list → start → a link the person opens) or **page first** (the connect panel shows the code, a prompt to copy and the MCP URL).

### Conform to the standards

- **MCP 2026-07-28:** a stateless core (every tool takes the store code), `outputSchema` and `structuredContent` on every tool, full annotations from each action's risk, and a native confirm (`input_required`) for hosts with elicitation, keeping preview then apply for the rest.
- **Bound previews:** approvals forged on the client never apply.
- **Show what changed:** an agent's change highlights the rows it touched, not only a toast.
- **A permission for each agent and action**, which the person sets; there is no list for a whole deployment.
- **No widgets for now.** An agent acts through tools while the person watches the real page. If widgets return, conform to MCP Apps: the real view as a `ui://` resource on Rift's tokens, Confirm and Undo as app-only tools, live context through `ui/update-model-context`, never a host-specific bridge.
- **Watch, not build:** WebMCP (the same catalogue would register on the open page once it leaves origin trial); A2UI (the component schemas are already a trusted catalogue); AG-UI (only if the framework should accept other people's agent backends). Skipped: agent builders being wound down, NLWeb, llms.txt as a channel.

## The security and privacy boundary

- **The docs tools** keep their rule word for word: they read only generated, published data, call no model and are unmetered. Their search reads the consumer-only index, never the maintainer sources.
- **The demo tools** read only seeded, fictional data, write only to a store that expires, store structured values only (with the name a person gives a saved report, one short checked line handed to a model as data, and an agent's messages to the page's assistant with its replies, as data), never read the corpus, maintainer sources, feedback or any other store, call no model, and sit behind the guardrails. A demo action changes state inside the demo only: never a message, an email, or money outside it.
- **Rift AI's docs tools** read only what the MCP's docs tools read.
- **Live context** is structured values, rebuilt and capped on the server, quoted as data.
- **The manifest** is generated from the owner's registries, so it is published data like the rest. Off-site links in a reply stay plain text.
- `CLAUDE.md`'s AI layer paragraph and /privacy carry this; a change to the boundary changes both in the same change.

## How it works: learning as well as trying

Each demo has one How it works page beside its working pages (since 2026-12-29, the owner's call: the Shop's six pages read as verbose): what the demo is, the three ways to change it, what each permission setting does, connecting an agent in three steps (one tab per client, from `MCP_CLIENTS`), and one line on what it is built with. It is written once, `website/src/components/demos/HowItWorks.tsx`, and drawn by the Shop, Family and Hospital from each one's own facts. **It can't drift:** the assistant's name, the Permissions and Activity paths, which changes start on Ask first and which cannot be undone are read from the demo's app, and an action the page names that the app does not have stops the build. The build rules are the file itself, at `/agent-ready.md`, linked from `/docs/agents`.

## Building makes it true

The recipes carry every layer, so nothing is fed by hand:
- `new-demo-action`: the action row, the control's `controls` row, `eval:demos` cases.
- `new-demo-page`: the registry row, its parts registering context, page summary and starters.
- `new-demo-workflow`: a named sequence over existing actions, with its eval case.
- `new-demo-chart`: a kind of chart, a row and a drawing; a table is chartable with no work.
- `new-demo`: a whole demo, with the seams to generalise first.

**What a recipe never touches is the measure of the plumbing:** if adding a feature needs an engine, route, MCP or guardrail change, the plumbing has a gap, and that gap is fixed in the engine first.

**Held by:** the type (required fields); `shop-ai.test.ts` (every action proposed, made, logged and undone on the framework, for Rift AI and for an agent through the demo tools); the manifest generator, which fails on a control naming a missing action, a page with no route or a section over budget; an extension of an existing validator, never a new CI step; and `eval:demos`, generated from the manifest (what each control does, an act case per action and workflow, page and asking cases, a design-system case, a refusal case) plus the order cases (`evals/demos/order-cases.json`), which runs before and after every change to the layer.

## Brand-neutral at the consumer end

Claude is supported first and best, and is the shipped default. Nothing at the consumer end depends on it.

- **Already neutral:** the widget and server talk over the package's own stream protocol (delta, card, question, trace); `rift-ds/chat/actions` has no dependencies; MCP works with any client.
- **Tied to Claude today:** `createChatHandler` is built on the Anthropic SDK. It stays the default.
- **What comes after the demo post:**
  - Neutral contracts: the manifest, tools and context are plain data with JSON Schema inputs. Nothing under `rift-ds/app/*` imports a provider SDK. The handler converts to Anthropic's shape at its own edge.
  - The wire protocol written up as a spec: every event, its fields and its order.
  - A `ChatModelAdapter` seam: given the system text, messages and neutral tools, it streams text and tool calls. The tool loop, `ask_user`, cards, context, guardrails and budget stay the same for every model. `anthropicAdapter` is the default; switching is one option. The current `client`, `apiKey` and `models` options keep working.
  - "Use another model": a docs page and consumer skill with a worked example adapter (in the docs, not shipped) and a conformance test a consumer runs against their adapter.
  - Copy says "your agent" and "any MCP client", with Claude as the worked example.

## The published shape

Built 2026-12-19, smaller than first planned: four subpaths, where the table below had seven. `rift-ds/app` is the declaration, `rift-ds/app/server` the one path every change takes with the chat's tools, the page's route and MCP over it, `rift-ds/app/client` the hooks, the action button and the notices, and `rift-ds/app/upstash` the store over Redis. The rows below not yet in it (a whole table view in one call, access by feature, the connection state; controls came 2026-12-26 as `use_control`) come with the demo's move onto it, after the demo post.

| Piece | Home (working names, permanent once published) |
|---|---|
| The action row, workflows, the manifest type and generator, the table change | `rift-ds/app/actions` (no dependencies) |
| `useAppContext` and the table, KPI and selection registrations; the store contract and client; `useAppAction`, the only way a page changes data | `rift-ds/app` |
| Permissions, the part about functions: Blocked, Ask first or Always allow, and the one decision the card, the server and an agent read (`agent-ready.md` rule 4) | in the tree: `rift-ds/chat/actions` (`src/chat/permissions.ts`), with the `permissions` block |
| Permissions, the part about access: the features and their levels | `rift-ds/app` |
| The activity log: written by the engine, read through the store, with its page (`agent-ready.md` rule 6) | its line (`ActionLogEntry`) in `rift-ds/chat/actions` and its page as the `activity` block, both in the tree; the writing and reading in `rift-ds/app` |
| Store adapters | `rift-ds/app/stores` (browser, memory), `rift-ds/app/upstash` (paired stores, guardrails, pauses) |
| `createAppMcpHandler(server)`: an overview, finding records, preview, apply, recent changes and undo, opening a page and setting a control on the person's screen | `rift-ds/app/server`, built |
| `createChatHandler({ app })` and `ChatModelAdapter` | `rift-ds/chat/server` |
| The change feed; the connect control (the toolbar button wearing the agent's mark, and its panel) | components, each with a page, stories and the keyboard contract |
| The agent's mark: the host logo in AiButton's seat with the state on the button's ring in the host's colour, the shipped host marks (Claude, ChatGPT, Cursor) and their ring colours, the status dot fallback | AiButton's `logo` and `ringColor`, through AppToolbar's `agent` (the ring, the seat and the still idle state are in the library; the host marks and colours move into the package with the connect control) |
| The agent connection state: `error`, `done`, `waiting`, `working`, `idle` from the store's activity, with the agent's self-reported name | a hook in `rift-ds/app` |
| How it works | a block |
| The scaffold: a starter manifest (its second entity proves the contract), context registrations in the shell, `/api/mcp`, the recipes as consumer skills | `npx rift-ds init app --ai` |

A real app keeps auth apart: the demo pairs by store code because its data is fictional; the store contract carries an identity the adapter supplies, so a real app keys stores by its signed-in user and puts its MCP endpoint behind its own auth. The package documents that boundary and ships no auth.

**Proved from outside first:** scaffold a fresh app outside this repo and drive it from its own chat and from Claude over its own MCP endpoint, before the release.

## Tuning

- What Rift AI must do and never do is [`spec.md`](../spec.md). A rule it can't keep by being told is moved into the server or the tool.
- Every prompt or shape change is measured before it is kept. Test a rule over six or more direct calls per question with controls, never once.
- State only the wanted shape in a prompt rule; quoting the unwanted phrasing makes the model copy it. Keep examples generic.
- The dials are the answer's shape, the knowledge each layer carries and the size budget; the layers stay fixed.

## Later

- **One AI engine:** every assistant (the site chat, Rift AI, a consumer's) becomes the one `createChatHandler` configured by a manifest. Routes stay separate for their budgets, guardrails and /privacy paragraphs; duplicated wrappers go, starting with the docs tools wrapped twice. The site chat could take a manifest of its own pages. The owner's call, after the demo post.
- **Widgets (MCP Apps):** parked, see "Conform to the standards".
- **WebMCP:** once it leaves origin trial.
