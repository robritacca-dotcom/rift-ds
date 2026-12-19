# Studio demo: Fernwork Studio

Status: 2026-12-19. This is the plan for the second Rift demo. It stands beside [`master-plan.md`](master-plan.md) and [`ai-layer.md`](ai-layer.md), which it doesn't change. ai-layer.md's design holds here word for word: one declaration of the app, one capability written once and shared by Rift AI and an agent over MCP, and every change proposed on a card, confirmed, toasted and undoable. This file owns this demo's order of work, its status and its open decisions. Read all three before working on it.

## The goal

The same three goals as the master plan, proved on a harder business:
1. **First-party AI and MCP AI read and write consistently**, now over several linked record types, records that get created, and actions that take inputs.
2. **Building makes it true.** Every new page, action and workflow lands through the `new-demo-*` recipes, and any plumbing a recipe can't reach is fixed in the engine first.
3. **The recipe is consumable.** A second business with six record types is a much stronger proof of `rift-ds/app` than one ledger of orders.

It is built only from public `rift-ds` exports.

## What happens to demo #1

The owner paused the Rift demo on 2026-12-16 to focus here, until 2026-12-19, when the two moved onto `rift-ds/app` together. As it stood then:
- **Round 4 (the `new-demo` seams) carries over** as this demo's first step (Phase 1, round A1, right after the component gaps). It was always the step a second demo needed.
- **Rounds 5 and 6, and the master plan's Phase 4, are paused.** Their checks still matter: round 5's round-trip file and strict-tool limit test get written once, for both demos, in round A4.
- **The master plan's Phase 2 (publishing `rift-ds/app`) waits** until this demo's engine work is in. Everything here is written in the package's shape, so publishing stays a move. The order document (master plan decision 9) is answered by the same billing document built here.
- **The live Rift demo stays up and keeps working.** Every engine round proves it unchanged with `eval:demos` and `eval:merchant`.

## The business and its data

**Fernwork Studio** is a fictional design and development studio with three people, who bill by the hour and by fixed-fee projects. All of its data is fictional, seeded the same way every time, and shared read-only like the Rift ledger:
- **Clients**: about 14 fictional companies, each with a contact, an address and payment terms (net 15, 30 or 45).
- **Projects**: about 20, each with a client, a budget, a rate and a status.
- **Services**: a closed catalogue (design, development, research, workshops, hosting) with a default rate and unit (an hour or a fixed fee). Every line item comes from here.
- **Estimates**: about 30, drafted, sent, accepted or declined.
- **Invoices**: about 140 over 18 months, in every lifecycle state, with line items, tax, discounts and part payments.
- **Payments**: each one linked to an invoice, with an amount, a date and a method (bank transfer, card or cheque, as a label only).
- **Time entries**: about 12 weeks of them, each with a project, a service, a date and minutes, marked unbilled or billed.
- **Expenses**: about 100, each with a vendor, a category and a receipt from the sample set (`website/src/lib/attachment-demo.ts`).

Dates are seeded relative to today, so aging stays live (decision 3). There is one currency and one tax rate (decision 2). All money is a decimal string through `rift-ds/format`.

**Words are closed lists (owner, 2026-12-16).** A store keeps ids, action names, enum values, numbers and dates, never typed words, so ai-layer.md's security boundary is unchanged. Concretely:
- A line item is a service from the catalogue, plus a quantity and a rate.
- A reminder or send message is a template picked by id (friendly, firm, final), filled in with the invoice's own figures.
- Notes are picked from a short list.
- Nothing is ever sent: "send" changes state and logs it, and the dialog says so.

## Screens and flows

Each screen is listed with what draws it, and the Phase 0 or engine round it waits on.

| Screen | Built from | Gap |
|---|---|---|
| **Home**: what's owed, what's overdue, what was paid this month, unbilled time; an aging bar (current, 1–30, 31–60, 61–90, 90+); profit and loss by month; the overdue list; recent activity | `Stat` band (`DemoStatBand`), `Widget`, `Deadline`, `Timeline` | none (charts assembled from BarChart and ComboChart) |
| **Clients** list and a client's record page (contact, terms, tabs for its invoices, estimates, projects and payments, with what it owes) | `DemoTableView`, `DescriptionList`, `ContactCard`, `Tabs` | none (record page assembled in the demo) |
| **Invoices** list (status, due, balance) and an invoice's record page (the document, a state banner, the history, and the actions for its state) | `DemoTableView`, `Badge`, `Deadline`, `Banner`, `Timeline` | P3, the document; A2, the lifecycle |
| **Invoice editor** for a draft: pick a client, add, remove and edit line items, discount, tax, terms, live totals | `Combobox`, `DatePicker`, `CurrencyInput` | P2, P4, A3 |
| **Estimates** list and record page; accepting one makes an invoice | as Invoices | P3, A2 |
| **Payments** list; the record-payment dialog (amount up to the balance, date, method) | `DemoTableView`, `Dialog`, `CurrencyInput` | A3 |
| **Expenses** list and record page: the receipt, its category, its project | `AttachmentDropZone`, `FileRow`, `DocumentViewer`, `Dropdown` | none (a dropped file stays in the browser; the store keeps a sample receipt's id) |
| **Projects** list and record page: budget used, time, invoices | `DemoTableView`, `Meter` | none (record page assembled) |
| **Timesheet**: a week of projects × days, each cell a duration, totals, add a row; a running timer; Generate invoice from the unbilled time | `DataTable` | P4 (duration editor, add a row); the timer is assembled |
| **Client's view** of an invoice, under a "Preview as client" `Banner`: the document, then Pay, which records a payment (source "client") and marks the invoice viewed on open | `Banner`, billing document, `Dialog` | P3, A3 |
| **Send / remind dialog**: the recipient from the seed, a template picker, the rendered message, and a line saying nothing is sent | `Dialog`, `SegmentedControl`, `Prose` | P1 (the card carries the message), A3 |
| **How it works**: the guide pages, as the Rift demo's, rendered from this demo's registries | existing guide parts | none |

**The client's pay step never asks for card details.** It offers the full balance or a part, shows a fictional card face (`PaymentCard`), and Pay records the payment. No card number, expiry or code fields exist anywhere in the demo.

## Actions and workflows

Each one is a catalogue row through `new-demo-action` or `new-demo-workflow`, on every surface (the page's buttons, Rift AI's card, an agent's preview and apply), with the same toast and Undo.

| Action | Entity | Inputs (closed) | Risk |
|---|---|---|---|
| Create invoice (draft) | invoices | client, line items (service, quantity, rate), due date | safe |
| Edit draft line items | invoices | line items | safe |
| Send invoice | invoices | template id | safe |
| Send reminder | invoices | template id | safe |
| Record payment | payments → invoices | amount (≤ balance), date, method | safe |
| Void invoice | invoices | reason from a list | destructive |
| Create estimate | estimates | as invoice | safe |
| Accept estimate into an invoice | estimates → invoices | none | safe |
| Decline estimate | estimates | none | safe |
| Log time | time entries | project, service, date, minutes | safe |
| Categorise expense | expenses | category | safe |
| Add expense | expenses | vendor (list), amount, date, category, sample receipt id | safe |

Workflows (decision 6 confirms the list):
- **Chase everything 30+ days overdue**: a reminder with the firm template on every invoice the query finds, on one card, with one Undo.
- **Bill this week's unbilled time for a client**: create an invoice from the week's unbilled entries (one line per service), mark the entries billed, and send it.
- **Accept and invoice the deposit**: accept an estimate, invoice 50% of it, and send.

The two workflows that take their targets from a query, or carry a new record's id into the next step, need engine work first (A2).

## Where AI does the work

Every flow works by hand through its forms, and AI is the fastest way through each one, with the person always confirming:

| Flow | By hand (forms) | Here (form, Rift AI or an agent, one capability) | Needs |
|---|---|---|---|
| **Fill in an invoice** | Pick a client, type each line | "Bill Harbour & Pine for 12 hours of design and the workshop, net 30." Rift AI opens the editor and **fills it on screen**, field by field, through the editor's registered controls (`use_control`; an agent through `demo_show`). The person checks the draft, then presses Save, which is the create action. Or it proposes the draft on a card with the document in its body. | P1, P3, P4, A2, A3, and the editor registering its fields and line items as app controls |
| **Bill time** | Generate Invoice from a week | "Bill this week's unbilled time for Harbour & Pine." One card shows the draft built from the entries, and one Confirm creates it, marks the entries billed and can send it. One Undo takes it all back. | A2 (cross-entity workflow) |
| **Log time** | Type into the week grid | "Log 2.5h of dev on the Atlas site yesterday" fills the cell on screen. The running timer's Stop proposes the entry. | P4, A3 |
| **Chase what's owed** | Open each invoice, send a reminder | "Who should I chase?" gets a ranked answer from aging and each client's payment history. "Chase everything 30+ overdue" puts every reminder, with its template and figures, on one card. | A2 (query targets), P1 |
| **Record a payment** | A form | "Harbour paid 4,000 on INV-0142" puts the amount, a part payment and the remaining balance on a card. An over-balance amount is refused the same way on every surface. | A3 |
| **An expense from a receipt** | Type the receipt in | "Read this receipt" gives the vendor, amount, date and category from the image, filled on screen to confirm. | **Not possible today**: the chat sends an attachment's name and size, never its content (`src/chat/types.ts`). That needs a seam in `createChatHandler`, a model call on an image, and a /privacy paragraph. Decision 8. |
| **Ask anything** | Reports pages | "What did we bill Atlas this year?", "Which projects are over budget?", "When will we be paid?" (from terms and each client's history). Read tools over every ledger, with the answer linking to the page that shows it. | A2 |
| **Agent over MCP** | Not applicable | The same catalogue, the same preview, the person's page updating live with the agent's mark, the same toast and Undo. | A1 |

**Does it really work?** Inside the demo, yes. Every action changes the shared store, so the page, Rift AI and an agent all see the same invoices, totals, aging and history, and everything undoes. It feels real because the maths is real (P2), the document prints to a real PDF from the browser, and the lifecycle moves on its own as due dates pass (dates seeded relative to today). Two things stay fictional on purpose, because they leave the demo: **sending** (the dialog shows the rendered message and says nothing is sent) and **taking money** (Pay records a payment, and no card details are ever asked for).

## The order

Each round ships through `send` and runs the master plan's loop: build, prove (unit tests, lint and type-check, `eval:demos` and `eval:merchant` for real, plus the round's own check), push to the branch, the owner tests for real, fix. Package rounds also follow the `new-component` contract (CLAUDE.md) and reach npm as minors through `release` when a group lands.

### Phase 0: the critical component gaps, first (owner, 2026-12-16)

**Only what the demo can't be drawn without** (owner, 2026-12-16: treat it like a real product: not everything is a component, and plenty is assembled; critical gaps only, be selective). Each gap is first checked against extending or assembling what exists, and only what cannot be is built in the library, through the `new-component` contract where a component changes, with public exports only. Built 2026-12-16 on `claude/plan-studio-demo-52ee3b`:

| Round | The change | Assembled from | Done when, and what the owner tests |
|---|---|---|---|
| P1 [x] | **A body slot on `ActionCard`**: `children`, between its facts and its foot (ai-layer principle 7 already names it), held to `chat-card.css`. A proposal can then carry a draft invoice or a reminder's rendered message. | ActionCard as it is; the body takes any library content | `/labs/chat-cards` shows the body in every state; the props contract and focus contract pass. |
| P2 [x] | **Document totals as pure maths** in `rift-ds/format` (`documentTotals`, `parseDuration`, `formatDuration`): line amounts, a percent or fixed discount, tax per line rate, total, paid and balance, as decimal strings with one rounding rule. Also duration parse and format ("1:30", "1.5h" and "90m" are all 90 minutes). | `addDecimal`, `multiplyDecimal`, `sumDecimal`, `compareDecimal` | Unit tests cover rounding, zero-rated lines, a discount ahead of tax, part payments, and each duration form. |
| P3 [x] | **The billing document is assembled, not a component** (owner, 2026-12-16). A `BillingDocument` component was built and removed: the demo puts the invoice, estimate and order together from `Heading`, `DescriptionList`, `Table` (its `total` rows for the totals) and P2's `documentTotals`. Nothing new in the package. | the demo's own composition | The demo's invoice page and Rift AI's draft card draw it; the order document (master plan decision 9) can follow the same assembly. |
| P4 [x] | **Line items and time in `DataTable`**: `currency` editor (CurrencyInput, now the default for a `currency` column, which also holds decimal strings, drawn as money and sorted by amount), a `duration` column type and editor (whole minutes, typed `1:30`, `1.5h` or `90m`, written and totalled as `1:30`), and `onRowAdd` with an Add row button that moves focus to the new row. Removing a row is a host `rowActions` entry: nothing new. | `CurrencyInput`, `Input`, P2's duration parser, the existing row actions | `LineItems` and `Timesheet` stories, by keyboard; the full story suite passes. |

**Assembled in the demo, with no new library piece** (each one is pulled into the library later, only if a second user needs it):
- **The record page**: `PageHeader` (previous and next in its `actions` slot), a state `Banner`, the body, and a `Timeline` of the change log.
- **The send/remind dialog**: `Dialog`, `SegmentedControl` for the template, and `Prose` for the rendered message.
- **The client's view and its pay step**: `Banner`, the assembled invoice, and a `Dialog` with `CurrencyInput` and `PaymentCard` (no card fields).
- **The expense receipt**: `AttachmentDropZone`, `FileRow`, `DocumentViewer`.
- **The weekly timesheet**: a `DataTable` configured with P4's editors.
- **The running timer**: a `Button` and the elapsed time from one clock, through the demo's own control registration.
- **The invoice editor's fields** (client, dates, terms, discount) register through `useAppControl` in the demo, beside DataTable's own registration, so Rift AI and an agent can fill the form on screen.
- **The dashboard's charts** use what exists. Aging is a `BarChart` by bucket. Profit and loss is a `ComboChart` with income as the bars and profit as the line, with expenses in its summary items.

**Deferred, not critical**: a horizontal `StackedBarChart` for a one-bar aging strip; `ComboChart` with several bar series and negative bars; a `Stopwatch` component; a timesheet block; the `record` block (master plan Phase 3). Each is raised only if the assembled version falls short.

### Phase 1: the engine (site, in the package's shape; no visible change to the Rift demo)

| Round | The change | Done when, and what the owner tests |
|---|---|---|
| A1 [x] | **The `new-demo` seams** (master plan round 4, carried over). The chat route, its context and the MCP tools take the catalogue, the ledger and the manifest from the demo named in the request, never by name. `DEMO_FOLDERS` in `validate-template-density.mjs` is read from the registry. | Round 4's full regression on the Rift demo (every action and a sequence, from the bar, Rift AI and an agent, confirmed and undone across surfaces), plus a stub second demo row that `demo_list` lists and `demo_start` opens. |
| A2 [x] | **Several linked record types, and records that are created.** A demo holds one ledger per entity, with typed links. A create event carries a server-assigned id and structured fields only, and replay rebuilds every ledger. Actions can target any entity. Workflow steps may span entities, take their targets from a named query, and carry a created id forward. Undoing a create removes the record and whatever it linked. The lifecycle (draft, sent, viewed, partly paid, paid, overdue, void) is data on the entity, and the actions' skips read it. | A unit round trip creates, links, applies and undoes across two entities through the page, Rift AI's tool and MCP. The Rift demo is unchanged in both evals. |
| A3 [x] | **Actions with inputs.** A `params` field on the action row, with closed kinds only: an amount bounded by the record, a date, an enum or template id, whole minutes, or line items made of those. One validator serves every caller. The confirm form, Rift AI's tool schema and the MCP input schema are all generated from it, and the plan stores the validated params. | An agent and Rift AI each record a part payment, and both refuse an over-balance amount with the same words. Strict tools stay under the API's limits. |
| A4 [ ] | **Bulletproof checks for both demos** (master plan round 5's file, written once): a round trip per action, per table and per surface for each demo; the strict-tool limit test; `eval:demos` generated per demo; a test that two demos stay apart. | The test file and evals are green, and two browsers on two demos see only their own changes. |

**Round A1, 2026-12-16** (branch `claude/plan-studio-demo-52ee3b`): a demo is now its registry row plus a catalogue row (`website/src/lib/demos/catalogues.ts`: its actions, record types and record words) and a working-parts row (`website/src/lib/demos/apps.ts`: its reads and its store's operations). The manifest builds from the catalogue; the MCP tools take the app from the store code's prefix; the chat context names its demo from the registry (Rift AI still means `rift`, so the page sends nothing new); the chat route takes the manifest, pages, open_page, handler and change wording from the demo. `apps.test.ts` holds every registry row to its two rows. Still orders-only until A2: `rift.ts` (the store's operations) and the chat's proposal tools.

**Round A2, 2026-12-16, the engine core** (same branch): `website/src/lib/demos/engine/records.ts` holds records of several entities with typed links, in a log of `change`, `create` (a new record's id from `nextId`, and its structured values) and `undo` events replayed over the seed; undoing a create is refused while a standing record links to it; `planRecordSequence` plans steps across entities, each over the records as the steps before leave them, with targets named, from an earlier step (a created invoice's id carries into "send it") or from a query (everything 30+ days overdue), as one group one undo reverses. The Rift demo's `replayChanges` runs on it unchanged (a change naming no entity is the first entity's, so stores already in Redis replay as before); `records.test.ts` proves it on a fictional invoices, payments and time fixture. **Left for Phase 2, with the studio's data to prove it on:** the store's operations, the MCP tools and the chat taking an entity (demo_query and demo_preview naming one, created records listed), and the lifecycle as data on an entity; until then they act on the Rift orders through `rift.ts`.

**Round A3, 2026-12-16, the engine core** (same branch): an action row takes `params` (`website/src/lib/demos/engine/params.ts`), a spec of closed kinds: `amount` (a plain decimal string, bounded by the record it changes, such as up to the balance), `date`, `choice` (an id from a list: a template, a method), `minutes`, and `lines` of those. There is no free-text kind, so a store's log still holds only structured values. `validateParams` is the one check for every caller and refuses any field the spec lacks; `paramsSchema` writes the same spec as JSON Schema for the chat's proposal tool and the MCP input; `defineAppAction` refuses a malformed spec; a change event carries its validated params and replay hands them to `apply`. `params.test.ts` proves it on a fictional part payment and a draft's line items. **Left for Phase 2:** the confirm form drawn from a spec, and the proposal tool and `demo_preview` taking params, wired with the studio's first action that has any.

### Phase 2: the demo, read-only

The registry row (`studio`, its code prefix, pitch, parts, pages, controls, instructions and starters), the seeded ledgers, and every screen above drawn through `new-demo-page` with its tables in `tables.ts`. There are no writes yet, but Rift AI and an agent can read, filter and navigate everything.
**Done when:** `eval:demos` passes its page, screen and table cases for the studio. **The owner tests:** ask Rift AI "who owes us the most?" and "what's overdue?" on Home, then do the same from Claude over MCP; the answers match the screen.

**Phase 2, slice 1, 2026-12-16** (owner's decisions that day: `/demo/studio`, CAD with 13% HST, dates relative to today, data and Invoices first, then review). Built on `claude/plan-studio-demo-52ee3b`:
- **The data:** `website/src/data/studio-ledger.ts` seeds 14 fictional clients, their projects, five services and 140 invoices over eighteen months (lines, totals through `documentTotals`) with their payments, the same on every call, dated from the today it is given; overdue is worked out from the due date. `lib/demos/studio/ledger.test.ts` holds it.
- **The rows:** a `studio` registry row (`listed: false` until an agent can pair with it), a catalogue row (its invoices, no actions yet) and an app row whose reads work and whose store operations refuse plainly; the studio's tables live in `lib/demos/studio/tables.ts`, and `lib/model-tables.ts` now holds every demo's tables (ids unique across demos), so Describe drives the studio's Invoices table through the same route.
- **The pages:** Home (the money band, the aging chart, the overdue list), Invoices (band, then the DataTable with Describe) and an invoice's page at `/demo/studio/invoices/[id]` (previous and next, a state banner, the document assembled from Heading, Badge, DescriptionList and Table's total rows, and its history as a Timeline). They render per request, with the server's today handed to the browser.
- **Seams fixed on the way:** the Rift demo's pages moved into the `app/demo/(rift)` route group (URLs unchanged) so the studio has its own layout; `scripts/site-routes.mjs` reads route groups and knows each route's folder; every route under `/demo/` is chromeless and out of the corpus; `TemplateToolbar` draws no AI button for a screen with no assistant; the stat band's view is shared (`StatBandView`).
- **Not yet:** Rift AI in the studio (the chat route reads orders), pairing an agent, the client, estimate, payment, expense, project and timesheet screens, How it works, and the studio's own search.

**Phase 2, slice 2, 2026-12-17** (same branch): estimates, twelve weeks of time for the studio's three people and a year of expenses join the ledger; each list screen is a row of `lib/demos/studio/tables.ts` drawn by one `StudioTableView` with Describe, under its band of four figures: Clients, Projects, Timesheet (this week, a duration per weekday), Estimates, Invoices, Payments and Expenses. Clients and projects have record pages (previous and next, their figures, their invoices, their details or time by person), assembled as the invoice's is. **Receipts:** the sample set gained one receipt (`RECEIPT`, 2026-12-17, the owner's pick), which an expense's page shows labelled as an example, since one fixed picture cannot match each expense's figures or its moving date. **Open:** drawing each receipt from its expense's figures (sanctioned in `scripts/validate-demo-images.mjs`), so every one matches. **Still to come in Phase 2:** Rift AI and pairing for the studio, the client's view of an invoice, How it works, and the studio's own search.

**Phase 2, slice 3, 2026-12-17, the AI layer (read-only)** (owner: "figure out the best time to put it in"; now, before Phase 3's actions and before any more screens, so every later screen arrives AI-ready): Rift AI sits in the studio's frame through the same chat host as the Rift demo (`MerchantChatProvider`, now told its `demo`). The route gives the studio its own prompt (its tables, its rules, no orders), and its own tools: `query_table` and `table_values` over any studio table (each table's own tools, the ones Describe drives), `set_table` and `reset_table` built over the studio's tables (`setTableSchemaFor`), `open_page`, `use_control` and the docs tools. Today rides in the per-request context, since the prompt is cached and the studio's today moves. The context holds each demo's table setups to that demo's tables. Each table hands its handle to the chat (`StudioTableSeat`), so a change asked for off a table's page takes the reader there and lands, with the same from-to card, Back and Undo. `eval:demos` gains the studio's cases from its registry row (every page and control, what is on each page, open_page, each table sorted in place and from Home and reset, a record change declined, a refusal); /privacy and CLAUDE.md name the studio. **Still to come:** pairing an agent over MCP (the studio's store on the records engine), then Phase 3.

**Phase 2, slice 4, 2026-12-17, an agent over MCP (read-only):** Fernwork Studio is listed and pairs like the Rift demo. Its store reads for real (its record, no changes) and takes the views an agent asks for; `demo_preview`, `demo_apply` and `demo_undo` refuse in the studio's own words until Phase 3. `demo_query` names a table (`table`; the demo's main one when none, the orders in the Rift demo, invoices here) and returns `matching` and `rows` for any table but the orders; `demo_show` takes any demo's table, checked by that demo's own list; `demo_overview`'s `how` is the demo's own (`agentGuide` on its app row). The page's half of an agent is one shared module for both demos (`components/demos/agent.tsx`: views and controls an agent asks for, the page's report, the MCP button and its Connect panel, whose How it works link and intro are now optional), and the pairing key is per demo, following only that demo's codes. The registry adds the studio's MCP and Agent controls; /privacy and CLAUDE.md say what its store holds. **Phase 2 is done** but for How it works and the studio's own search; **Phase 3 (the actions) is next.**

**Phase 3, slice 1, 2026-12-17, the first actions on every surface:** send invoice, send reminder and record payment are rows of `lib/demos/studio/actions.ts` (closed params: a note or tone picked from a list, a date, an amount bounded by the balance, a method), planned by one dry run for every caller (`proposeStudio`, `lib/demos/studio/records.ts`) and replayed over the seed by the records engine, so a payment is a created record and the invoice's paid, balance and status follow from it. **The page:** an invoice offers the actions it can take as buttons, each a dialog drawn from the action's params (`components/demos/ParamForm.tsx`, assembled from Dropdown, CurrencyInput and DateInput) with a live readout, landing with a toast (Show, Undo); every table, figure and record page reads the ledger through the visit's log (`components/demos/studio/records.tsx`). **Rift AI:** one tool, `propose_change`, generated from the catalogue, its card confirmed only by Confirm, the reply opening with the record, Undo the same way back; the chat host gained two seams for it (a page's own context and cards). **An agent:** `demo_preview` takes `record_ids` and `params`, and `demo_apply` and `demo_undo` run the studio's store operations (`lib/demos/studio/store.ts`); an agent's change lands on the page with the same toast. The store's log is the records engine's events for both demos now, and the page's store client and route dispatch through each demo's app row. Proved by `records.test.ts` and `store.test.ts` and in the browser from the page and from Rift AI. `eval:demos` has act cases per action (and the refusals): 391 of 399 passed, the 8 others an upstream error that passed on a rerun, and `eval:merchant` 30 of 30. **Found in the owner's test:** a question card's pick that reads as words ("Thanks") was taken for typed thanks, because the library sent a single answer alone; `serializeReply` now always sends the question with its answer (the bubble still shows the pick), the scripted demo transport reads the answer after its question, and an eval case replays the exchange. **Next** (done in slice 2: void and the estimate actions): log time and the expense actions, then the three workflows (sequences are refused until then).

**Phase 3, slice 2, 2026-12-17, void and the estimate actions:** void invoice (destructive, a reason from a list, skipping an invoice with a payment on it), accept estimate and decline estimate are rows of `lib/demos/studio/actions.ts`. The engine now plans over invoices or estimates, as each row's entity says, and one action may make several events: accepting an estimate marks it accepted and drafts an invoice from its lines, both under one group (the first event's id) that undoes whole, and not while a payment stands on the drafted invoice (`undoStudioChange`, refused in words on every surface). A drafted invoice lives only in the visit's records, so an invoice page renders any id shaped like one and says when this visit has none. **The page:** a new estimate page (its document, its history with the drafted invoice's link, its own Accept and Decline), and one actions component for either kind of record, which offers only that record's own kind of action. **Owner's call, same day:** every studio table is frameless, and the record pages' and Home's tables sit on the page with their heading rather than inside a panel (the invoice and estimate documents keep their card, which is the paper). Rift AI's proposal takes `record_ids` of either kind, and an agent's `demo_preview` names them the same way. Held by the records tests (void, accept and its whole undo, the refused undo, decline, a grouped log rebuilt) and `eval:demos` cases for each.

**Phase 3, the tables, 2026-12-17 (owner's calls):** the Invoices and Estimates tables tick rows (the checkbox hangs at a row's start on hover, DataTable's `outerControl`) and offer their record's actions as a bulk bar (TableToolbar's `bulkActions`), each unavailable when no ticked row would change or when it takes one record and several are ticked, and each opening the same dialog the record page does; ticked rows reach Rift AI ("these") and an agent (`selected`). Every column is sized by what it holds (`sized` in `lib/demos/studio/tables.ts`: a count narrow, a name wide, never narrower than its header needs, so a name does not wrap and a small number does not take a name's room). Each client has a fictional mark (`lib/demos/studio/logos.ts`, sanctioned as a company's mark), in an organisation's Avatar beside its name. The bar has Reset demo, confirmed first. **Library, same day:** DataTable's `stickyHeader` is on by default and, with no frame of its own, holds against the page's scroll under the host's `--ds-sticky-top` (AppLayout sets it); a new `stickyFooter` does the same for the totals row (`pageSticky.ts`); and a totals row of one calculation shows its values alone, emphasised, rather than repeating the calculation's name. Later the same day, from the owner's review: the hold is scroll-driven where the browser can (`animation-timeline` on the page scroller's own timeline, measured on layout changes, so it never trails the scroll), with the per-frame shift as the fallback; held, the header paints its surface up under a glass bar and both cast the pinned columns' shadow, squared; the totals row is as tall as the body's rows, its values in the title weight, led by one "Total" at its start, with "Calculate" only on the hovered cell; and a narrower table's filler goes before its end-pinned columns. In the studio each table pins its key money column to the end and hides its secondary columns by default (an estimate's dates, an invoice's issue date, a client's city and project count), rows that lead to a page are links end to end (a payment's to its invoice), and a row's own actions are a menu at its end. These reach npm with the next minor and need a release note.

**Phase 3, slice 3, 2026-12-17, the invoice editor:** create invoice, create estimate and edit a draft's lines are rows of `lib/demos/studio/actions.ts`. A new document acts on its client (the engine's clients target, `create` events from a `CL-` id) and edits nothing there; its lines are the `lines` param (a service from the catalogue, a quantity, a rate only when it differs), the description written from the service and project (`studioLine`, shared with the seed), the total from `studioTotal`, and a check across the params keeps the project the client's own. Editing a draft replaces its lines, or with `mode` add joins the given ones to its own. **The page:** one plain editor (`StudioDocumentEditor`) at `/invoices/new`, `/estimates/new` (`?client=` picks one) and `/invoices/<id>/edit`: client, project and date (the project and date through ParamForm), a DataTable of lines, and the document beside it, the same sheet the record pages now share (`DocumentSheet`); Save is the action, with the toast and Undo. The ways in: New invoice and New estimate on the lists, a client's page and the Clients table's row menus, and Edit lines on a draft. Kept lightweight on purpose: the owner will rework the screens, and the behaviour carries over. **Rift AI:** the same `propose_change`, its card linking to the drafted document; the context names the lines, client and project of the document whose page the reader is on (`studioRecordText`) and a client's projects, and a client may be named by its exact name, for every caller. **An agent:** the same catalogue rows, `record_ids` naming the client. Undoing a drafted document is refused while a later change stands on it (sent since, say), so no edit outlives its record. Proved by `records.test.ts`, in the browser (drafted, saved as INV-0141, undone) and by `eval:demos` act cases (invoice this client, an estimate by name, add a line, ask when no lines are named, refuse a sent invoice's lines): 51 of 51 action cases. **Next:** log time and the expense actions, then the three workflows.

**Phase 3, slice 4, 2026-12-17, time and expenses:** log time (on an active project: a person, an hourly service, a day and whole minutes, unbilled), add expense (a vendor from the list, which sets its category, an amount, a day, an optional project, and whether the sample receipt is on file) and categorise expense are rows of `lib/demos/studio/actions.ts`. Add expense is the first action on no record (`standalone`): it makes one from its params alone, and every caller takes empty `record_ids`. A skip that reads the params (`skipWith`) leaves alone an expense already in the category asked for. Expenses are now drawn before the time entries in the seed, so an expense is the same on any day. **The page:** Log time at the head of a project's page, the Timesheet's head (its dialog picks the project first) and the Projects rows; Add expense at the head of Expenses; Categorise on an expense's page and in the Expenses rows and bulk bar; all the one action dialog. Two changes there for every action: a field shows its problem only once touched, and a minutes field reads "1:30", "1.5h" or "90m" as DataTable's duration editor does. **Rift AI and an agent:** the same rows; a project may be named by its exact name, and a record page's context names a project's unbilled time or an expense's vendor, category and amount. Proved by `records.test.ts` and in the browser (an expense added as EXP-0101; 2:30 logged from the Timesheet). The eval's act cases for these were written; their run was stopped by the API's usage limit, so they wait on it. **Next:** the three workflows.

**Round A4, first pass, 2026-12-19** (branch `demo/ai-layer-bulletproof`): `lib/demos/studio/round-trip.test.ts` takes all twelve actions through the MCP tools (preview, confirm question, apply, a spent plan, undo), and its cases are typed by the catalogue, so a new action needs a row. Its arguments also pass the endpoint's own input shapes, now in `lib/demos/mcp-input.ts`. Found and fixed:
- **An agent could not draft an invoice or an estimate, or edit a draft's lines:** the endpoint refused any param that was a list. In-process tests never saw it, because they skip the endpoint's schema.
- **An apply could write over a person's edit made after the preview**, in both demos, when the action still fitted the record. A held plan now keeps how long the log was, and is refused if any record it changes reads differently.
- **Changes were worded as invoices whatever they were** (an estimate, an expense, time), to an agent and to Rift AI. Both now read each change's own readout, and Rift AI is told which changes still stand.
- The chat's welcome asked about "your orders".

Proved by 470 unit tests; `eval:demos`' 25 action cases, once on Haiku (time and expenses had never run); all twelve actions over HTTP with the page open; and Rift AI's Confirm on the page beside an agent's change. The full `eval:demos` and `eval:merchant` still run before it ships.

**Phase 3, the workflows, 2026-12-19** (same branch): chase overdue, bill time, and accept and invoice a deposit are rows of `lib/demos/studio/actions.ts` like any other, so the form, Rift AI's `propose_change`, an agent's `demo_preview`, the toast and Undo took them with no new tool or card. A row gained `find` (the records it finds when none are named) and `then` (its follow-on steps over what it made), and its events share one group. A held plan of a workflow is refused if its readout has changed, since it reads more than the records it names (a client's time). Bill time makes one line per service for this week or everything unbilled, and sends the invoice or leaves a draft; the deposit is 25% or 50% on one line. **The page:** Chase overdue at the head of Invoices, Bill time on a client with unbilled time, and the deposit on a sent estimate. **Fixed on the way:** an agent was told a record's old state after an undo, because the ledger's cache missed a log that had grown in place. Proved by 335 site tests, 30 live eval cases (the workflows and every action), and by hand from the page, Rift AI and the real endpoint. Decision 6 is settled as these three. An agent's own run of steps is still taken one at a time.

**Permissions and activity, 2026-12-19** (same branch; the owner's design). Seven features. The engine holds a person's own access too, and its tests run as an owner, a bookkeeper and a designer (registry `roles`), but the page is always the owner's: the owner dropped the "Viewing as" switch as more than this demo needs.
- **Access is taken out where records are read** (`lib/demos/studio/access.ts`), so a blocked feature leaves every page, column, total, search, answer and log line at once. Held by a test of every feature at every level, and one that looks for a blocked client's name in everything an agent can read.
- **Asking:** the first time, Rift AI asks for the function on an InterruptCard of its own, then shows the from → to card to confirm; once always allowed it goes straight to that card. An agent's ask opens on the page and its call waits up to 20 seconds (`lib/demos/approvals.ts`).
- **The Permissions page** is the framework's (`rift-ds/app`, since 2026-12-19; both demos): a list of agents, Rift AI first, each opening its own permissions, with Disconnect, or Reconnect agent and Remove. It is the `permissions` block over the demo declared as an app from its registry row and its action rows (`website/src/lib/demos/app.ts`), so a new demo gets it with no list to write.
- **The Activity page** (after Mercury's) is the `activity` block: a year on a graph, filters, each day a stem on a timeline, each opening with who made it (the person's initials, Rift AI's mark or the agent's own app logo), and each entry's facts as its chat card lists them, read only. It holds only what was really done to the demo: empty to start with, filled as the person, Rift AI and agents make changes, and empty again after a reset (owner, 2026-12-19). Rift AI and an agent read the same log as the `activity` table.
- **The limit of a demo:** it has no sign-in, and its records are in the page's script, so a person's role shows how permissions work rather than guarding anything. An agent's limits are held by the server.
- **Library:** FilterBar's checkbox rows sit 8px from their label, as Checkbox's do (was 4px); needs a release note.

### Phase 3: the actions, then the workflows

Each action is one `new-demo-action` row, in the table's order. Then the three workflows through `new-demo-workflow`.
**Done when:** every action and workflow is in the round-trip test and in `eval:demos`. **The owner tests:** bill a week's time, send it, open the client's view, pay half, chase the overdue ones, and undo each step from a different surface than the one that made it.

### Phase 4: the quality bar and the film

The master plan's Phase 4 quality bar on every page (no console errors, every theme in light, dark and forced colours, a real phone layout, axe, hydration smoke, gestures, a focus walk, public imports only), its How it works pages, its route budgets, and its /privacy paragraph if the boundary text needs the second demo named. Then the film, on this demo.

## Decisions waiting on the owner

1. **Names** of the new package pieces (the `currency` and `duration` editor kinds, the `duration` column type, `onRowAdd` and `addRowLabel`, `documentTotals`, `parseDuration`, `formatDuration`, ActionCard's `children`; later `params`), permanent once published. Built under these working names; they become permanent at the next release.
2. **Currency and tax**: decided 2026-12-16, one currency (CAD) and one tax (13% HST).
3. **Dates**: decided 2026-12-16, seeded relative to today, so aging stays live; the pages render per request.
4. **The route**: decided 2026-12-16, `/demo/studio`, with Rift AI as the assistant in both demos.
5. **Editing the invoice**: decided 2026-12-17, a line-items table beside a read-only document (the recommendation, taken when the owner chose the editor next).
6. **Workflows**: decided 2026-12-19, the three above, built.
7. **Publishing.** Settled: `rift-ds/app` was built after Phase 3 and published on 2026-12-19, with both demos on it.
8. **Reading receipts**: leave it out (recommended for now), allow it on the sample receipts only, or allow a visitor's own upload (a model call on the image, a /privacy paragraph, and the extracted values held to closed kinds before they reach the store).

## Rules that hold throughout

- The rules at the end of the master plan hold here: one shell, one engine; public API only; lean and real; page and context awareness; the action cycle on every write; brand-neutral; CI stays lean.
- **Closed lists for words.** A store never holds anything a visitor typed.
- **Nothing leaves the demo.** No message, email or payment is ever sent, and no card details are ever asked for.
- **Fictional through and through.** No real companies or people.
- **Every new component** goes through the `new-component` contract: its registry row with keys and alternatives, its page, its stories, design.md, size budget. Every control registers through `AppControls`.
- **A gap is fixed in the library or the engine**, never worked around in the demo.
- **The Rift demo keeps working.** Each engine round runs both evals on it.

