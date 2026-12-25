# The Rift demo: full information architecture

Status: an idea bank, not a plan of work. Written 2026-12-16 as the full map for Phase 4 of the master plan (`master-plan.md`), and overtaken since: that file owns the order, and the owner picks what is built from here. Kept for the pages, stories and actions still worth drawing on.

**Where it no longer holds** (2026-12-25; the master plan, `agent-ready.md` and the code win wherever they differ):
- **The rail and addresses:** Orders, Customers and Products are top-level pages, and Storefronts, Calendar, Accounts, Reports and Activity are built. The gated phases M1 to M5 were not followed.
- **The database:** the demo kept its one ledger, with a catalogue over it (`website/src/lib/demos/rift-catalogue.ts`). The tables, warehouses, carriers and planted stories below were not seeded.
- **Typed words (D3):** a person can type a customer, a product and a few other answers. `website/src/lib/demos/typed-text.ts` lists them.
- **Remove means archive (D8):** records are deleted or disconnected, each with Undo.
- **Confirming every change (D5):** each action has one permission, and one on Always allow is made at once.
- **Previous and next on a record:** a panel has neither; a trail leads back.
- **Engine gaps E1 to E5 are closed**, and `Board` is in the library.
- **Set aside by the owner:** a team roster, and the cards on each account.

Business: **the current generic sales business** (decided 2026-12-16, master plan decision 6), a B2B and consumer seller of office, technical and industrial goods, shipping from eight warehouses worldwide.

## The five rules this plan keeps

1. **Every destination is real.** A row in the rail is a page; a page shows rows of the one database; a link opens a record that exists; a badge is a count of something the reader can open. No placeholder page, no "coming soon", no dead control. A page enters the rail the day it is built.
2. **One database.** Every page, record, chart, badge, Rift AI answer and MCP reply reads the same seeded tables, through the same edits the visit holds. No page invents its own numbers.
3. **Full management of every entity.** Each entity can be created, read, edited, archived and restored, plus the actions its domain needs. Every one of them is a catalogue action, so the page's button, Rift AI's card and an agent's preview are the same move, each confirmed and undoable (ai-layer.md, principles 2, 3 and 5).
4. **Each page is drawn the way its data reads best.** A KPI band over a table is one option, used where it is the best one, not the default. Section "How each page shows its data" picks a form per page, and the variations lab tests the close calls.
5. **The demo shows Rift's breadth and depth.** A page earns its place by showing a part of the system no other page shows (a map, an org chart, a schedule, a gallery, a document, a radar), where that form is the natural way to read its content. A second table page adds nothing (added 2026-12-16).

## The look we are going for

Two reference demos, toured 2026-12-16 and left unnamed here; they set the bar.

**The work app** (a studio's work and money app, light, dense):
- **Take:** the dense rail: four top rows (Agent, Home, Inbox, Messages) with count badges, then folding sections (Work, Clients, Money) of flat rows, utilities at the foot, a "Get the code" footer button and the profile. Every list page has the same header: saved-view tabs with "+ View", Filter, Edit view and a black primary "New …" button. Quick filter chips with "13 of 145". A summary row under the table (Count, Sum, Calculate per column). **Record pages split in two:** a profile column on the left (mark, name, status, a row of quick-action buttons, then a property list) and tabs on the right whose Overview is cards, each a figure, a sparkline and **one sentence that reads it** ("$22.4k outstanding: 2 open invoices; the next is due Dec 2"). **Reports have their own sub-nav** (Profit and loss, Cash flow, Receivables aging, Utilization…), each a period control, figures and a chart.
- **Leave:** every list page being four tiles over a table. Their variety lives only in the view tabs (Board, Gallery, Aging, Calendar, Kanban); ours lives in the pages themselves.

**The bank app** (a bank, dark, calm):
- **Take:** **Home made of modules, each a different shape**: a hero balance with a chart and a graph or table toggle, a list of accounts with values, a card drawn as a card with its spend bar, paired summary modules (Bill pay, Invoicing) that end in "View", money in and out as top-five lists with a month stepper, then recent transactions with tabs. **A row of quick-action pills** under the greeting (Send, Transfer, Deposit, Request, Upload bill): for us, catalogue actions. **"Viewing as Admin"**, a persona switch that changes what the app shows. **Area tabs at the top of the rail** (Banking, Payroll, Books), which AppSidebar's `tabs` already draws. Bookmarks in the rail that carry a live value.
- **Leave:** the rail hidden behind a menu; ours stays on screen.

**Where we land:** The work app's density and record pages, the bank app's calm and its Home of modules, and a different form per page.

## The MVP

The full map below has about 28 pages: too many to build at once or to review. The MVP is the sections that show the most of Rift for the least build, picked by four tests: the content takes a form no other page shows; it reads the data the demo already has, or nearly has; it has at least one real action both assistants can take; and it needs little new engine.

### The MVP rail

```
[logo] Rift Supply
  Rift AI                ⌘J
  Home
  Inbox                  12
  Calendar

Sales ▾
  Overview
  Orders                 38

Customers ▾                         [+ Add customer]
  Customers
  Segments

Catalogue ▾                         [+ Add product]
  Products
  Categories

Operations ▾
  Warehouses
  Carriers                1

Company ▾                           [+ Add member]
  Team
  Reports

─── (foot)
  How it works ›
  Appearance ›
[Connect an agent]
[Maya Patel · Account manager]      (View as)
```

Fourteen pages and six kinds of record, every one real. Customers and Products leave Sales for sections of their own, each with a cheap second page (Segments, Categories) that is a different form over the same rows.

### What each MVP page shows of Rift

| Page | Its form | The parts of Rift it shows | Its actions |
|---|---|---|---|
| **Home** | Modules, each a different shape, as the bank app's: a hero revenue figure with an AreaChart and a graph or table toggle; a pill row of quick actions; "needs you" (from the Inbox); top customers and top products as lists with a month stepper; the warehouses' capacity as Meters; the year's orders as a ContributionGraph; the agent's recent changes | Widget, Stat, AnimatedNumber, AreaChart, SegmentedControl, ButtonGroup, Meter, ContributionGraph, LinkList | The quick actions (New order, Add customer, Add product, Hire) |
| **Inbox** | Master and detail: the list on the left, the record's preview and its action on the right | NotificationCenter, SplitPane, EmptyState | Mark read, snooze, assign, resolve |
| **Calendar** | A schedule over three real sources: orders' promised dates, promotions' runs and team leave, switchable month, week and agenda, with a lane per warehouse in the timeline view | Scheduler, ScheduleMonth, ScheduleTimeGrid, ScheduleAgenda, ScheduleTimeline, ScheduleToolbar | Drag an order to a new promised date (the change-date action), book leave |
| **Sales overview** | The dashboard: the KPI band, a FunnelChart (Placed, Picking, Shipped, Delivered), a Treemap of revenue by category and product | Grid, Stat, FunnelChart, Treemap, BarChart | |
| **Orders** | The table workhorse, the one dense list in the MVP: saved-view tabs, quick filter chips with "38 of 20,000", a summary row | DataTable, TableToolbar, Tabs, FilterBar, Chip, ActionBar | Fulfil, cancel, refund (as today), expedite, hold and release, change carrier |
| **Order record** | The order document beside a Timeline from placed to delivered, and its route on a map | DocumentViewer, Timeline, WorldMap, DescriptionList, Breadcrumb | All of the above, from the record |
| **Customers** | A quadrant: a ScatterChart of revenue against margin, bubbles by orders, quarters named Grow, Protect, Fix and Watch; picking a quarter filters the list under it | ScatterChart, SegmentedControl, DataTable | Add, edit, archive and restore, merge two, reassign owner, credit hold |
| **Customer record** | The work app's split: a profile column (mark, status, quick actions, properties) and tabs; Overview is cards that each read one figure in a sentence, with the customer's order rhythm as a ContributionGraph (where the quiet account shows) | EntityCard, ContactCard, Gauge, Sparkline, ContributionGraph, Tabs | The same, from the record |
| **Segments** | A comparison: a RadarChart over the five segments, then one card each with its share and trend | RadarChart, Card, Sparkline | Move a customer to another segment (a customer edit) |
| **Products** | A gallery: a card per product with its picture or category tile, price, stock state and a Sparkline; the table as a second view | Card, Badge, Sparkline, Grid, ToggleGroup | Add (from a supplier's catalogue), edit price and cost, discontinue, reactivate, archive |
| **Product record** | Media first: a Carousel, a price and cost LineChart, stock by warehouse | Carousel, Lightbox, LineChart, BarChart | The same, from the record |
| **Categories** | A Treemap of revenue by category, then each category's margin against its target on a Gauge | Treemap, Gauge | Edit a category's margin target |
| **Warehouses** | Map first: a WorldMap with a callout per warehouse (open orders, capacity used), cards below | WorldMap, MapCallout, MapLegend, Meter | Add (from a pool of sites), edit capacity, cutoff and manager, pause and resume shipping, retire |
| **Warehouse record** | Its place and lanes on a Globe, capacity, its team and its stock | Globe, Gauge, AvatarGroup | The same, from the record |
| **Carriers** | A scorecard: a RadarChart overlaying the six carriers, then a LineChart of weekly late rate with Meridian's incident marked | RadarChart, LineChart, Card | Add (from a pool), edit rates, suspend and resume, set the default for a region |
| **Carrier record** | Its radar against the average and its incidents on a Timeline | RadarChart, Timeline | The same, from the record |
| **Team** | An OrgChart, with a quota leaderboard (BarChart) beside it | OrgChart, BarChart, Avatar | Hire (from the candidates), edit role, manager, territory and quota, set on leave, offboard |
| **Person record** | ContactCard, a quota RadialChart, their accounts as EntityCards, their week on a schedule | ContactCard, RadialChart, EntityCard, ScheduleAgenda | The same, from the record |
| **Reports** | The work app's reports: a sub-nav of reports, each a different chart over the same data, with a period control and Prose that reads it: Revenue (ComboChart), Margin by category (StackedBarChart), Peak season against last year (LineChart), Carrier performance (ScatterChart), Customer health (the quadrant over time), Returns by reason (PieChart) | SubNavPanel or SideNav, SegmentedControl, the charts, Prose, Figure | Save a view as a report, pin to Home |

Across the MVP every chart in the library appears at least once except the GanttChart, which waits for Promotions. Every create form is a Dialog drawn from the action's params (Combobox over a pool, CurrencyInput, DatePicker, NumberInput), and every page has Rift AI's cards and question cards, so the AI family shows everywhere.

### Out of the MVP

These stay in the full map below, after the MVP: Returns, Fulfilment (it needs `Board`), Promotions, Leads, Contacts, Inventory (it needs `Heatmap`), Purchase orders, Suppliers, Invoices, Payments, Refunds, Tax, Shipments, Channels, the Activity page (Activity stays the toolbar's panel) and Settings. Their data is still seeded in MVP phase 1 where the MVP pages need it (promotions for the Calendar, returns and suppliers for the stories), so nothing is re-baselined later.

### The gated phases

Each phase ends at a gate: the owner reviews it on the preview, in about fifteen minutes, against its script, and the next phase starts only after a yes. Each ships through `send` with `eval:demos` and `eval:merchant` green.

| Phase | What lands | Engine and library it needs first | The gate: what the owner checks |
|---|---|---|---|
| **M1. The database and the rail** | The seeded tables with ids, the stories, original names, dates that move with the calendar; the MVP rail with only today's pages in it (Home, Sales overview, Orders, Customers, Products, How it works), Customers and Products moved with redirects; the badges, the footer button and "View as" | E1 (one table tool) | Names, the rail's density, that every figure on today's pages still agrees, Rift AI and an agent still answer the same |
| **M2. Home and the order record** | Home as modules with its quick actions; the order record with prev and next, and every order link opening it | E4 (records as targets); the `record` block pulled forward from Phase 3 | Home's look against the bank app's; "open order 10432" from Rift AI and an agent; Activity on the record |
| **M3. Customers and Products, fully managed** | The quadrant, Segments, the customer record; the gallery, Categories, the product record; every manage action | E2 (create and archive), E5 (forms from params), E7 (the `new-demo-entity` recipe, written here and proven on Products); the gallery view pulled forward from Phase 2 | Add, edit, archive and restore a customer and a product from the page, Rift AI and an agent; Undo from another surface |
| **M4. Operations and Team** | Warehouses and Carriers with their records; Team with the person record, hire and offboard | E3 (one change across entities), E6 (the manifest on demand, now that the actions number in the dozens) | The Meridian story end to end; offboarding someone who owns accounts asks who takes them, and one Undo restores both |
| **M5. Calendar, Reports and Inbox** | The three cross-cutting pages | none new | Drag an order's date on the Calendar and see it everywhere; each report reads true; every Inbox item opens a real record and its action works |

After M5 the MVP is done, and the owner picks what comes next from "Out of the MVP".

## The database

One deterministic seed, one module per table under `website/src/data/demo-db/`, with ids and foreign keys. Names are labels, never keys. Today the ledger keys customers, products, carriers and reps by name; this moves them to ids.

| Table | Rows (seed) | Key fields | Joins |
|---|---|---|---|
| **orders** | 20,000 (as today) | id, placedOn, status, payment, risk, units, unitPrice, discount, netRevenue, margin, promisedOn, shippedOn, deliveredOn, service, channel, tags, note | customer, product, warehouse, carrier, owner, promotion |
| **customers** | ~300 | id, name, segment, status (Active, At risk, Churned, Archived), country, city, terms, creditLimit, onHold, since | owner (team), territory, contacts, orders |
| **contacts** | ~600 | id, name, role, email (fictional domain), phone, primary | customer |
| **leads** | ~80 | id, company, segment, country, source, estValue, stage (New, Qualified, Won, Lost) | owner; Won creates a customer |
| **products** | ~60 (from 31) | sku, name, category, price, cost, status (Active, Draft, Discontinued, Archived), reorderPoint, weightKg, launchedOn | supplier, category |
| **categories** | 7 | id, name, marginTarget | products |
| **suppliers** | ~15 | id, name, country, leadTimeDays, onTimeRate, status | products, purchase orders |
| **stock** | products × warehouses | onHand, reserved, inbound, reorderPoint | product, warehouse |
| **purchaseOrders** | ~120 | id, status (Draft, Sent, In transit, Received, Cancelled), expectedOn, lines | supplier, warehouse, products |
| **warehouses** | 8 | id, name, city, country, capacity, status (Open, Paused, Retired), cutoffTime | manager (team), carriers |
| **carriers** | 6 | id, name, services, lateRate, transitDays, costPerKg, status (Active, Suspended), contractEnds | regions served, shipments |
| **shipments** | one per shipped order | tracking, events (picked, collected, in transit, out for delivery, delivered, exception) | order, carrier, warehouse |
| **returns** | ~2,400 (the Returned orders) | id, reason, condition, status (Requested, Approved, Received, Resolved, Declined), resolution (Refund, Replacement, Store credit) | order, customer, product |
| **invoices** | one per order | number, issuedOn, dueOn, amount, status (Paid, Pending, Overdue, Written off, Void), remindersSent | order, customer |
| **payments** | one per paid or failed invoice | id, method, amount, receivedOn, status (Settled, Failed, Refunded) | invoice |
| **promotions** | ~14 (from 6) | code, type (Percent, Amount, Free shipping), value, startsOn, endsOn, status (Draft, Scheduled, Live, Paused, Ended), usageCap | categories, segments, orders |
| **team** | 20 | id, name, role (Account manager, Sales rep, Warehouse lead, Support, Finance, Ops), status (Active, On leave, Left), quota, startedOn | manager (team), territory, customers, warehouses |
| **territories** | 5 (the regions) | id, name, target | owner (team), countries |
| **candidates** | ~12 | the pool "Add team member" draws from | role |
| **reports** | ~8 | id, title, kind, built from saved views | owner, pinned |
| **inbox** | derived on read | an alert per thing that needs a person: a late shipment, low stock, an overdue invoice, a return to decide, a fraud flag, an agent's change | its record |
| **activity** | the change log (exists) | every change from the page, Rift AI or an agent, with Undo | its records |
| **settings** | one row | default carrier per region, returns window, payment terms, tax display, agent permissions | |

**Dates move with the calendar.** The seed writes dates as offsets from "today", resolved to the visit's UTC day, so "this week" means this week. Evals assert relations ("Meridian is the latest carrier"), never a pinned figure (decision D2).

**Original names.** The customer names drop the borrowed brands (Stark, Wayne, Wonka, Oscorp and the rest) for an original generator, such as Fernhill Supply, Kestrel Logistics, Harrow & Vane, Bluewater Foods or Coppice Health.

**Order notes.** About one order in twelve carries an owner-written note ("Loading dock closes at 3pm", "Hold until the 2nd"). Every word is the owner's, so the corpus rule holds.

### The stories planted in the data

Each story is a real answer waiting in the tables. It shows on the pages, opens a page's starters, ends in an action or a workflow, and becomes a case in `eval:demos`.

| Story | Planted as | Shows on | A starter | Ends in |
|---|---|---|---|---|
| **Peak season** | Black Friday to Cyber Monday at about 3× a normal day, then a December backlog in Picking | Home, Sales overview, Fulfilment | "How's peak week going?" | Expedite the backlog |
| **Meridian disruption** | One November week: Meridian's late rate jumps to 60% on Europe lanes; ~40 orders Delayed | Carriers, Meridian's page, Inbox, Orders | "Why are deliveries late?" | Workflow: switch carrier, expedite, credit the customers |
| **A promo that backfired** | CLEARANCE30 lifts Electronics volume but takes its margin negative | Promotions, its page, Products | "Is CLEARANCE30 worth it?" | End the promotion early |
| **A big account going quiet** | A top-ten customer orders weekly until September, then stops | Customers (At risk), its page, the owner's My work | "Who's at risk of churning?" | Reassign the account, set a follow-up |
| **A bad batch** | One monitor SKU from Leipzig with a 40% return rate, reason Damaged | Returns, the product's page, Leipzig's page | "Why are monitor returns up?" | Pause the SKU at Leipzig, approve its returns |
| **A fraud cluster** | One channel and country, two weeks of high fraud scores and Failed payments | Orders (Review), Payments, Inbox | "Anything look suspicious?" | Hold the orders |
| **Running low** | Six products under their reorder point at peak | Inventory, Inbox, Purchase orders | "What do we need to restock?" | Workflow: raise purchase orders |
| **Overdue money** | A tail of Enterprise invoices past 60 days | Invoices, Customers, Home | "Who owes us the most?" | Workflow: chase everything past 60 days |
| **A duplicate customer** | "Northwind Logistics" and "Northwind Logistic", same contacts | Customers | "Any duplicate customers?" | Merge customers |

## The full rail (after the MVP)

Dense, flat and sectioned, drawn from props AppSidebar already has: folding section headings (`collapsibleSections`), count badges, keyboard hints (`keys`), accent tiles (`accent`), PixelAvatar rows (`pixelAvatar`), a "+" in a section heading (`action`), sections at the foot (`placement: 'end'`), a footer button (`footerButton`) and a profile that switches (`profile.actions`). Most rows have no children. A section is a heading over its pages, not a row that opens a panel, so the rail's locked side panel goes away except where a page truly has sub-pages.

```
[logo] Rift Supply
  Rift AI                      ⌘J      opens the chat (an action, not a page)
  Home
  Inbox                        12      unread alerts
  My work                       5      the signed-in member's accounts and follow-ups

Sales ▾                                                         [+ New order]
  Overview
  Orders                       38      orders that need attention
  Fulfilment
  Returns                      14      awaiting a decision
  Promotions                    2      live

Customers ▾                                                     [+ Add customer]
  Customers
  Leads                         9      new
  Contacts
  Segments

Catalogue ▾                                                     [+ Add product]
  Products
  Inventory                     6      under reorder point
  Purchase orders
  Suppliers

Money ▾
  Invoices                     27      overdue
  Payments
  Refunds
  Tax

Operations ▾
  Warehouses
  Carriers                      1      with an open incident
  Shipments

Team ▾                                                          [+ Add member]
  People
  Territories

Channels ▾                     (accent tiles, one colour each)
  ■ Web   ■ Mobile app   ■ Marketplace   ■ Field sales   ■ Partner   ■ Phone

Insights ▾
  Reports
  Activity

──────────── (placement: end)
  Settings
  How it works ›               (keeps its four pages as children)
  Appearance ›                 (as today)
[Connect an agent]             (footerButton: the agent's mark once connected)
[Maya Patel · Account manager] (profile: View as another team member)
```

How the rows earn their place:
- **Every badge is a count of a filter the page opens on.** Orders' 38 opens Orders on its Needs attention view, Invoices' 27 opens Overdue. They update as the visit's edits land, from anyone.
- **The profile is a row of the team table.** "View as" switches the signed-in member, which changes My work, the default owner filter and who a "my accounts" ask means. It is real because every page that says "mine" reads it.
- **Channels are destinations.** Each opens one channel's page: its revenue, orders and customers, the same database filtered.
- **The section "+"** is the entity's create action, so it opens the same form a Rift AI card proposes.
- **Paths:** Customers and Products move out of Sales, to `/demo/customers` and `/demo/catalogue/products`. Their page ids stay `customers` and `products` (ai-layer.md: ids never change), and the old paths redirect.
- **The phone drawer** lists every section in order, as AppSidebar already does.

## The full map: pages and records

Every list page opens records; every record has a stable URL, breadcrumbs, previous and next within the list it was opened from, and an Activity tab with every change to it from anyone, with Undo. Every reference to another record is a link, with a HoverCard preview on hover. All record pages share one frame (Phase 3's `record` block: identity header, property rail, tabs, Activity) and differ in their hero, the part that says what this record is about.

| Page | Path | Record path |
|---|---|---|
| Home | `/demo` | |
| Inbox | `/demo/inbox` | (opens the alert's record) |
| My work | `/demo/my-work` | |
| Sales overview | `/demo/sales` | |
| Orders | `/demo/sales/orders` | `/demo/sales/orders/[orderId]` |
| Fulfilment | `/demo/sales/fulfilment` | (opens orders) |
| Returns | `/demo/sales/returns` | `/demo/sales/returns/[returnId]` |
| Promotions | `/demo/sales/promotions` | `/demo/sales/promotions/[code]` |
| Customers | `/demo/customers` | `/demo/customers/[customerId]` |
| Leads | `/demo/customers/leads` | `/demo/customers/leads/[leadId]` |
| Contacts | `/demo/customers/contacts` | (opens the contact's customer, on its Contacts tab) |
| Segments | `/demo/customers/segments` | `/demo/customers/segments/[segment]` |
| Products | `/demo/catalogue/products` | `/demo/catalogue/products/[sku]` |
| Inventory | `/demo/catalogue/inventory` | (opens the product's Stock tab) |
| Purchase orders | `/demo/catalogue/purchase-orders` | `/demo/catalogue/purchase-orders/[poId]` |
| Suppliers | `/demo/catalogue/suppliers` | `/demo/catalogue/suppliers/[supplierId]` |
| Invoices | `/demo/money/invoices` | `/demo/money/invoices/[number]` |
| Payments | `/demo/money/payments` | (opens the invoice) |
| Refunds | `/demo/money/refunds` | (opens the return or the order) |
| Tax | `/demo/money/tax` | |
| Warehouses | `/demo/operations/warehouses` | `/demo/operations/warehouses/[warehouseId]` |
| Carriers | `/demo/operations/carriers` | `/demo/operations/carriers/[carrierId]` |
| Shipments | `/demo/operations/shipments` | `/demo/operations/shipments/[tracking]` |
| People | `/demo/team` | `/demo/team/[personId]` |
| Territories | `/demo/team/territories` | `/demo/team/territories/[territoryId]` |
| Channel | | `/demo/channels/[channel]` |
| Reports | `/demo/reports` | `/demo/reports/[reportId]` |
| Activity | `/demo/activity` | (opens the change's records) |
| Settings | `/demo/settings` | (tabs: Business, Shipping, Returns, Payments, Agents) |

## How each page shows its data

The forms below are the first pick for each page. Where two are close, the variations lab (build step 0) draws both on the real seed and the owner picks.

### List pages

| Page | First pick | Why | The lab also tries |
|---|---|---|---|
| **Home** | **Briefing**: a "needs you" list from the Inbox, one large pace chart (this peak against last year's), a ContributionGraph of the year's orders by day, the agent's recent changes | Home answers "what needs me today", not "what are the numbers" | A Widget board |
| **Inbox** | **Master and detail**: NotificationCenter list on the left, the record's preview on the right (SplitPane), its action on the preview | Triage is read, decide, next | |
| **My work** | **Agenda**: follow-ups by day (ScheduleAgenda), my accounts as EntityCards with health, my quota as a RadialChart | It's one person's day | |
| **Sales overview** | **Dashboard**: the KPI band and charts, plus a FunnelChart (Placed, Picking, Shipped, Delivered) and a Treemap of revenue by category and product | The one page where tiles are the right answer | |
| **Orders** | **Saved views over the table**: tabs for All, Needs attention, Review (fraud), Delayed, Overdue, plus quick filter chips, a "38 of 20,000" count and a per-column summary row (Count, Sum, Average) | The workhorse, as dense as the reference | A status strip (a StackedBarChart that filters) instead of tiles |
| **Fulfilment** | **Board** by stage: Placed, Picking, Packed, Shipped, with counts and the promised date on each card; dragging a card is the stage action | Work moving through stages reads as columns | A calendar by promised date |
| **Returns** | **Board** by status: Requested, Approved, Received, Resolved; a reasons BarChart above | Each return is a decision moving right | Table with a FunnelChart |
| **Promotions** | **Timeline**: a GanttChart of every promotion's run, coloured by status, today marked; the selected one's redemptions and margin in a side panel | Promotions are about when | Cards with a Sparkline each |
| **Customers** | **Quadrant**: a ScatterChart of revenue against margin, bubble size by orders, the four quarters named (Grow, Protect, Fix, Watch), then the table under it filtered by the quadrant picked | It answers "who do I act on", which a sorted table hides | WorldMap of customers |
| **Leads** | **Pipeline board** by stage, with the value per column | A pipeline is a board | |
| **Contacts** | **Directory**: ContactCards in a grid, grouped by customer, with search | People are found by face and name | Table |
| **Segments** | **Comparison**: one card per segment with its share, margin and trend, plus a RadarChart over the five segments | Five things compared on several measures | |
| **Products** | **Gallery**: a card per product with its picture, price, stock state and a 12-month Sparkline; table as the second view | A catalogue is browsed by sight | Treemap by category |
| **Inventory** | **Matrix**: products down, warehouses across, each cell a days-of-cover reading coloured by status (a Heatmap) | The question is which product where | Table with a Meter per row |
| **Purchase orders** | **Table** with an expected-arrival calendar view | | |
| **Suppliers** | **Scorecard cards**: lead time, on-time rate, open orders, with a ScatterChart of lead time against on-time rate | Few rows, many measures | |
| **Invoices** | **Ageing**: a StackedBarChart in buckets (Current, 1–30, 31–60, 61–90, over 90) whose bars filter the table under it | Collections thinks in age | A due-date calendar |
| **Payments** | **Ledger**: a dense table with an AreaChart of cash received by week | | |
| **Refunds** | **Table** grouped by reason, with the month's total | | |
| **Tax** | **WorldMap** shaded by tax collected, with a table by country | Tax is by place | |
| **Warehouses** | **Map first**: a WorldMap with a callout per warehouse (open orders, capacity used), cards below | Eight places | Globe |
| **Carriers** | **Scorecard**: a RadarChart overlaying the six (speed, cost, reliability, coverage, damage), then a LineChart of weekly late rate with Meridian's incident marked | Carriers are chosen by comparing | A ScatterChart of cost against late rate |
| **Shipments** | **Exceptions first**: a list of shipments in trouble, then the table | | A map of in-transit shipments |
| **People** | **Org chart** (OrgChart) with a leaderboard of quota attainment (BarChart) beside it; table as the second view | A team is a shape | Cards |
| **Territories** | **WorldMap** by territory, with each owner and their target Gauge | | |
| **Channel** | **Story**: one channel's headline figure, its trend against the others (LineChart), its top products and customers | | |
| **Reports** | **Library**: report cards with a thumbnail chart, pinned first | | |
| **Report** | **Narrative**: prose with Figures, read top to bottom, like an article | A report is read, not scanned | |
| **Activity** | **Timeline** of every change, filterable by who (person, Rift AI, agent) | | |
| **Settings** | **The settings block**: FormSections, one tab per area | | |

### Record pages: the hero

| Record | Hero | Tabs after Overview |
|---|---|---|
| **Order** | The order document (DocumentViewer, read-only, master plan decision 9) beside a Timeline from placed to delivered, and a map of the route from warehouse to city | Shipment, Invoice, Return, Activity |
| **Customer** | Health: a Gauge, 12-month revenue AreaChart, a ContributionGraph of order days (the rhythm that shows a customer going quiet) | Orders, Invoices, Returns, Contacts, Activity |
| **Lead** | Stage Stepper and the estimated value | Activity |
| **Segment** | Its share over time and its top customers | Customers, Orders |
| **Product** | Picture (Carousel), price and cost history LineChart, stock by warehouse BarChart | Stock, Orders, Returns, Promotions, Activity |
| **Purchase order** | Its document and an arrival Timeline | Lines, Activity |
| **Supplier** | On-time trend and lead time against target | Products, Purchase orders |
| **Return** | The decision: a DecisionRow per option (refund, replacement, store credit, decline) with what each costs | Order, Activity |
| **Invoice** | The invoice document and the payment card (PaymentCard) | Payments, Reminders, Activity |
| **Promotion** | A ComboChart of redemptions against margin over its run | Orders, Products, Activity |
| **Warehouse** | A map of its location and the lanes out, a capacity Gauge, cutoff time | Stock, Shipments, Carriers, Team |
| **Carrier** | Its radar against the average and its incidents on a Timeline | Shipments, Lanes, Activity |
| **Shipment** | The tracking Timeline and the route map | |
| **Person** | ContactCard, quota RadialChart, their place in the OrgChart | Accounts, Orders, Activity |
| **Territory** | Map, owner, target against actual | Customers, People |

## Actions: full management of every entity

Every row below is one catalogue action (`new-demo-action`), so the page's control, Rift AI's card and an agent's `demo_preview` and `demo_apply` share it. Create and edit actions draw their form from the action's `params`, so the page's form, the card's fields and the MCP input schema are one declaration (engine gap E5).

**Typed words are never stored** (the demo store keeps ids and action names only, /privacy says so). So create actions pick from the database's own pools rather than free text: a new customer is converted from a lead, a new product is added from a supplier's catalogue, a new team member is hired from the candidates, a new promotion's code is built from a fixed vocabulary. Numbers, dates and choices are fine. (Decision D3.)

**Remove is archive.** Every remove archives and every archive can be restored, so Undo always works. Nothing is hard-deleted (decision D8).

| Entity | Manage | Domain actions |
|---|---|---|
| **Orders** | Create (customer, product, units, from lists), edit (carrier, service, promised date, ship-from warehouse), cancel | Fulfil, refund, expedite, hold and release, move stage, start a return, resend the invoice |
| **Returns** | Create from an order, edit reason or condition | Approve, decline (with a reason from a list), mark received, resolve as refund, replacement or store credit |
| **Promotions** | Create, edit value and dates, duplicate, archive | Schedule, pause, resume, end early |
| **Customers** | Add (convert a lead), edit (owner, segment, terms, credit limit), archive and restore | Merge two, reassign owner, credit hold on and off, set a follow-up |
| **Leads** | Add (from the prospect pool), edit, archive | Move stage, assign owner, convert to customer, mark lost |
| **Contacts** | Add (from the customer's directory pool), edit role, remove | Make primary |
| **Products** | Add (from a supplier's catalogue), edit (price, cost, category, reorder point), archive | Publish a draft, discontinue, reactivate |
| **Stock** | | Adjust count, transfer between warehouses, set reorder point |
| **Purchase orders** | Create (supplier, products, quantities), edit, cancel | Send, mark received (adds to stock) |
| **Suppliers** | Add (from a pool), edit lead time, archive | Pause and resume |
| **Invoices** | Edit due date, void | Send a reminder, record a payment, write off |
| **Warehouses** | Add (from a pool of sites), edit capacity, cutoff and manager, retire (only once its stock is moved) | Pause and resume shipping |
| **Carriers** | Add (from a pool), edit rates, retire | Suspend and resume, set the default for a region |
| **Team** | Hire (from the candidates), edit role, manager, territory and quota, remove (offboard) | Reassign accounts, set on leave and back |
| **Territories** | Edit target, change owner | |
| **Reports** | Save a view as a report, archive | Pin to Home, unpin |
| **Settings** | Edit each setting | Agent permissions per action |
| **Inbox** | | Mark read, snooze, assign to a team member, resolve (runs the alert's action) |

**Removal that touches others asks first.** Removing a team member who owns accounts, retiring a warehouse that holds stock, or archiving a product with open orders can't apply as asked. The preview says what is in the way, and Rift AI asks on a question card ("Who takes Ben's 14 accounts?") whose answers come from the team table. The applied change moves both, and one Undo restores both.

**Named workflows** (master plan decision 5), each a sequence of the actions above, confirmed once and undone together:
- **Handle a carrier incident**: switch the affected orders' carrier, expedite them, credit their customers.
- **Offboard a team member**: reassign their accounts and warehouses, then set Left.
- **Chase overdue**: a reminder to every invoice past a chosen age.
- **Restock**: a purchase order per supplier for everything under its reorder point.
- **Close a promotion**: end it and report its result.
- **Process returns**: approve and resolve every Requested return that meets the policy.

## What the AI layer needs

The method doesn't change: each entity is a table row, a manifest entity and catalogue rows, and both assistants get it with no prompt work. What changes is scale, from three tables and three actions to about twenty tables and ninety actions. These engine gaps come first:

- **E1. One set and one reset tool for every table**, with a `table` argument (Phase 1 round 2's leftover). With a tool pair per table, Rift AI would carry forty table tools.
- **E2. Actions that create and archive**, not only edit existing rows: the store holds created rows (ids from the pools) and archived flags, and replays and undoes them.
- **E3. An action that changes more than one entity**, with one Undo (reassign and offboard, receive a purchase order into stock).
- **E4. Records as targets**: `open_page` and `demo_show` take a record ("open order 10432"), and a record page registers itself as the focus, so "this customer" means the one open.
- **E5. Forms from params**: one params declaration draws the page's form, the card's fields and the MCP input schema.
- **E6. The manifest on demand** (master plan decision 2): the summary always rides; an entity's actions and columns load when the page or the ask needs them.
- **E7. A `new-demo-entity` recipe**: one ask adds the table, its tables row, its list page, its record page and its manage actions, so goal 2 holds at this size.

And these library gaps, most already in the master plan:
- Phase 2: the collection views (table, board, calendar, gallery from tabs) and saved views.
- Phase 3: `Board`, the `record` block, an editable `DescriptionList`.
- **New: `Heatmap`** for the Inventory matrix (also open in the 2026-11-23 competitive gap list).
- **New, to check first**: a DataTable footer that sums or averages a column on demand, and an icon in a column's header (both in the reference screenshot).
- **New: a picker of record-backed choices** for the create forms (a Combobox over a table), if `Combobox` doesn't already take async options.

## After the MVP

The MVP's gated phases above replace this order for the pages they cover. For what is left, the same shape holds, each step through `send`:

0. **The variations lab** (`/labs/local/demo-views`, gitignored): the close calls above drawn on the real seed, side by side. The owner picks; the picks are written into this file.
1. **The database**: the tables, ids, pools, stories, original names and moving dates. The current pages keep working on it; `eval:demos` and `eval:merchant` are re-baselined once (decision D1).
2. **Engine gaps E1 to E7.**
3. **The rail**: the new sections, badges, profile and footer button, with only built pages listed. Customers and Products move, with redirects.
4. **Records for what exists**: order, customer, product, each with full management.
5. **One entity at a time, each by `new-demo-entity`**: Returns, Invoices and Payments, Team and Territories, Promotions, Leads and Contacts, Inventory, Purchase orders and Suppliers, Warehouses, Carriers and Shipments. Each lands with its list page, record page, actions, starters, stories and eval cases.
6. **The cross-cutting pages**: Home's briefing, Inbox, My work, Fulfilment, Segments, Channels, Refunds, Tax, Reports, Activity, Settings.
7. **The workflows.**

Every step meets the master plan's quality bar (no console errors, every theme in both modes, forced colours, a real phone layout, axe, the hydration smoke, the gesture check, a focus walk, public imports only).

## Decisions for the owner

- **D1. One dataset for the demo and the merchant template?** Recommended: yes. The template reads the same orders (with its better names), and `eval:merchant` is re-baselined once. The alternative, a second ledger for the demo, doubles what has to agree.
- **D2. Dates that move with the calendar?** Recommended: yes, with evals that assert relations rather than figures.
- **D3. No typed words stored, so create from pools?** Recommended: yes. The alternative is a /privacy change to keep names a visitor types.
- **D4. Product pictures.** The sample set has seven photos. Either grow it with product shots (each held by the route budget), or show products with a category tile and keep pictures for the hero only.
- **D5. Agent permissions on destructive actions** (master plan decision 3). Recommended: an agent may propose any action, the person confirms every one, and Settings › Agents lets the person narrow it.
- **D6. One product per order, as today?** Recommended: yes. Multi-line orders would change every table, eval and chart for little the demo shows.
- **D7. The variations lab's picks.**
- **D8. Remove means archive, always?** Recommended: yes, so every change has Undo.
- **D9. Pull two library pieces forward for the MVP?** M2 needs Phase 3's `record` block and M3 needs Phase 2's gallery view. Recommended: build those two ahead of the rest of their phases, since the rule is to fix a gap in the library, never in the site.
- **D10. Area tabs in the rail?** The bank app splits its rail into Banking, Payroll and Books through tabs, which AppSidebar already draws. Recommended: not in the MVP, whose rail is short enough without them; revisit when the full map arrives.
