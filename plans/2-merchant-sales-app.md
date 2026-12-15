# Plan 2: Merchant Sales as a full example app

Status: draft, 2026-12-09. Starts after plan 1 (`1-library-gaps.md`), gap 1 at least. **Merge with the original reference-app plan on the Mac** when it turns up; where the two disagree, that plan's decisions win unless this one says why.

## Goal

Turn the Merchant Sales template (Larkspur, a fictional commerce back office) from one screen into a small app that works end to end, built only from the public package, to show what Rift does at its best: the action cycle in a real assistant, presets across a whole app, phones handled properly, and a clean quality bar.

**A few screens that fully work beat many that only look finished.** The comparable demo we toured has about 25 destinations, but several are thin or mock, it duplicates its front doors, and it throws a hydration error on every load. Rift's claim is that it works, so every screen here does what it shows.

## What exists today

- `website/src/components/templates/MerchantSales/`: about 1,800 lines. The KPI band, two charts and the wired orders `DataTable` with `TableToolbar` and the AI command; `MerchantChat` with page focus; order edits that only the reader's Confirm on a card applies.
- `website/src/data/order-ledger.ts`: a seeded ledger of 20,000 orders with customers (a long tail of 2,400), products by category, channels, regions, warehouses and carriers that differ in lateness. Customers, products and shipments can all be derived from it with no new seed.
- `website/src/lib/order-actions.ts`: fulfil, cancel and refund as chat actions with readouts and undo.
- Routes `/api/merchant-chat`, `/api/merchant-chat/starters` and `/api/table-command`, answering from the ledger alone.
- Still on the site-only `TemplateShell` and `AppFrame` (plan 1, gap 1).

## Information architecture

Eight destinations, one front door, no group that repeats its page's name.

| Group | Page | Recipe | Notes |
|---|---|---|---|
| | **Home** | dashboard | The KPI band, the charts, "needs attention" (late shipments, refunds waiting, low stock), and the assistant's starters. The only front door; there is no separate agent page. |
| | **Inbox** | `NotificationCenter` | Events from every area, each linking to its record: an order late at its carrier, a refund requested, a large order placed. |
| Sales | **Orders** | collection | Today's screen, upgraded. Views: table, board by fulfilment status, calendar by ship date. |
| | **Customers** | collection | Derived from the ledger: lifetime value, orders, last order, segment, region. |
| | **Returns** | collection | Refunds and returns, a board by state. |
| Catalogue | **Products** | collection | By category: units, revenue, margin, return rate. Gallery view uses the sample photo set. |
| Money | **Reports** | report | Today's charts, plus revenue by channel, margin by category and carrier lateness. |
| | **Settings** | the `settings` block | A space of its own with a back link: store, team, notifications, appearance (the preset picker). |

**Record pages** (the `record` recipe, from plan 1 gap 5):
- **Order**: identity (number, customer, status, total), an editable property rail, tabs for Items, Shipment, Payments and Activity. The order as a **document** (the receipt the customer got) sits beside the rail, read-only at first.
- **Customer**: lifetime figures, its orders as a collection (the same recipe, filtered), activity.
- **Product**: figures, its orders, return reasons.

Every record has a stable URL, breadcrumbs, and previous and next within the list it was opened from.

**The shopper's view** (the demo's best idea, adapted): from an order, "Preview as customer" opens the page the shopper sees, an order status page with a tracking timeline, items and help. A `Banner` across the top says whose view it is and leads back. It shows the back office and the customer-facing side as one system, in one theme.

## The assistant across the app

- One `MerchantChat` for every page. Page focus extends to records: on an order page, the order is the focus without anyone ticking it.
- New actions in the same action cycle, proposed on a card and applied only by Confirm: restock a product, approve or decline a return, and the existing fulfil, cancel and refund from any page that shows orders.
- The routes still answer from the ledger alone and still write nothing; the edits live for the visit, as today. Update the chat's starters per page, held to `SUGGESTION_MAX_CHARS`.
- Keep `npm run eval:merchant` passing, and add cases for the new pages and actions.

## Routing and registries

- **Decision needed:** nested routes under `/templates/merchant-sales/…` (keeps it a template, one entry in `templatesSidebarLinks`) or an app of its own at a new top-level route. Recommended: nested under the template, so the template carousel, playground stills and page summary keep working, with one summary for the app and a starters pool per page.
- Every new route stays in `EXCLUDED_ROUTES` of the corpus generator, since the data is fictional.
- Route budget rows for each new page. The deferred chat stays deferred.
- New drag grips (board views) get `scripts/gestures.json` entries.
- The figures shown beside the chat stay pinned and recomputed as today (`computeKpis`, `computeCharts`), so the assistant never quotes a number different from the page.

## Quality bar (done means all of these)

- No console errors or warnings on any page, first load and client navigation alike.
- Both core themes and every example preset, light and dark; forced colours.
- At 375px every collection stacks and every record reads top to bottom. The phone shell from plan 1 gap 1 rather than a squeezed desktop.
- The full `verify`: the axe pass, the hydration smoke and the gesture check on every new route; a `check-focus-walk.mjs` run over the app with its findings fixed.
- Built only from `rift-ds` public imports plus the template's own business code. No import from `website/src/components/templates/` other than its own folder.

## Phases

Each phase ships on its own through `send`.

1. **Shell.** Move onto the published shell (needs plan 1 gap 1). The app has a sidebar with the IA above, every page a stub with its header. No change to today's screen beyond its frame.
2. **Orders, properly.** The collection recipe with all three views (needs gaps 2, 3, 5) and the Order record page with its rail (gap 4). The chat's focus follows the record.
3. **Customers, Products, Returns.** Same recipes over derived data. The new actions (restock, approve return).
4. **Home and Inbox.** Needs-attention lists and events derived from the ledger, each linking to its record.
5. **The shopper's view.** The order status page and Preview as customer.
6. **Reports and Settings.** Report pages; the settings block, with the preset picker as its appearance section.
7. **Polish.** A `full-send`: drift audit, responsive sweep, design QA over the whole app, a refresh of the README banner and template stills.

## Open questions

- Routing: nested under the template or its own route (see above).
- Whether Home's cards are editable (plan 1 gap 7), or fixed for the first cut. Recommended: fixed.
- Whether the order document is editable, like the demo's invoice editor, or read-only. Recommended: read-only first; editing it is a template feature, not a library one.
- What the Mac plan adds or overrides.
