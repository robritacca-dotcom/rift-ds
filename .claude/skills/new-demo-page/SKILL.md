---
name: new-demo-page
description: Add a page to the Rift demo (a working page, a section with its own dashboard, or a How it works page) so the nav, the search, Rift AI's page awareness and the agent's overview all know it with no prompt written. Use when asked to add a page, a section, or a screen to the demo.
icon: note_add
displayDescription: "Adds a page to the Rift demo as a registry row and a route. The nav, the trail, search, the chromeless list, the corpus exclusion, Rift AI's open_page and screen awareness, the agent's overview and the eval's page cases follow from the row."
invoke: ["add a [X] page to the demo","add a [X] section to the demo","new demo page"]
category: build
metadata:
  internal: true
---

# new-demo-page

**Read the plan first, every time.** Before any demo work, read `plans/master-plan.md` (the order of work, what is frozen, the open decisions) and `plans/ai-layer.md` (the design every demo change keeps). Fernwork Studio's work also reads `plans/studio-demo.md`, which owns that demo's order of work and status. Check the change against the owner's three goals: first-party AI and MCP AI read and write consistently; the act of building guarantees it; the recipe stays consumable. If the master plan's current phase freezes this kind of change, stop and say so before writing anything. When the work changes what the plan says, update the plan in the same change.

A demo page is a registry row and a route. Lean and real: the row lands with the working page, never ahead of it, and every control on it does something.

## Steps

1. **The row.** In `website/src/data/demos/registry.json`, add the page under its group (`children`) or at the top: `id`, `path`, `title`, `icon`, `description` (one line, at most 512 characters), `feature` (whose permission opens it, an id of the demo's `features`, or `null` for a page open to everyone, said outright; the manifest refuses a page without it), `shows`, the parts it draws, and `chatStarters`, the page's own pool of chat starters, more than the welcome draws and none repeated (`website/src/lib/demos/manifest.test.ts` fails a page without one). A new group carries `kind` (`data`, a section whose index is its dashboard and whose summary feeds Home; `guide`, pages about the demo).
2. **New parts.** For anything on the page an assistant may be asked about that is not yet a part, add a `parts` row (`id`, `label` as a sentence names it, `about`, and the `feature` whose data it draws) and call `useAppContext("<id>")` in the component that draws it (`website/src/lib/demos/engine/context.tsx`), so it reports itself as on screen. The manifest refuses a page showing an unknown part, and a part no page shows.
3. **The route.** `website/src/app/demo/(rift)/<path>/page.tsx` (the Rift demo's pages sit in the `(rift)` route group, so its layout wraps them alone; the studio demo's are under `app/demo/studio/`): a group's index through `RiftDemoGroup`, a page through `DemoPageHeader` and the library's components. The demo mounts TemplateShell, so every sized control on the page follows the rail's Density row: `size={useTemplateDensity()}`, or a `/* density: <reason> */` comment in the tag when it is compact by design or drawn at a reading page's size (design.md's Template screens rule 10 owns it). A table is a row of `website/src/lib/demos/tables.ts` drawn with `<DemoTableView id="…" />` (`website/src/components/demos/RollupPages.tsx`), never a DataTable of its own; the row carries its opening `sort` (and `shownColumns` or `pinnedColumns` when not every column shows or some pin), which every reset restores through `resetViewOf`, and `drawn`, with the caption and placeholders `DemoTableView` draws it with: that row is what makes it AI-ready, giving Describe, Rift AI's set and reset tools and an agent's `demo_show` the same table and the same check, and a test fails a demo page that draws a DataTable any other way. A data group also needs its views in `website/src/components/demos/sections.tsx` (`index`, `summary`), and every page in it a summary in the group's `pages` (the band the page opens with), which the dashboard shows under the page's name; the dashboard fails loudly on a page with none, and the group's `shows` lists that summary's part.
4. **A table page.** A page whose main content is a table opens with its four key figures, then the table, as Orders, Customers and Products do: `DemoStatBand` (`website/src/components/demos/StatBand.tsx`) over a `<name>Kpis` function in `website/src/lib/demos/rollups.ts`, registered as a `<name>-kpis` part listed before the `<name>-table` part in `shows`. The table carries the standard `TableToolbar` with Describe (`command` through `askTable` in `website/src/lib/order-ledger-command.ts`), which reads the table from its `tables.ts` row through `website/src/lib/model-tables.ts`, its columns in `rollups.ts` beside its rows so the route can read them. `website/src/lib/demos/manifest.test.ts` fails a table page without its band, or a table Describe cannot drive.
5. **The route budget.** After `npm --prefix website run build`, `node scripts/validate-route-budget.mjs --report`, and give the route its own row close to its measure when it costs more than the default ceiling (the script's doc block owns the rules; `--write` is for a change that moves many pages), then commit `scripts/route-budget.json`.

## What follows with no edit

The rail, its panel and the trail; the page's chat welcome, drawn from its `chatStarters`; the demo's search; the chromeless list (`website/src/config/chromeless.ts`) and the corpus exclusion (`scripts/lib/demo-pages.mjs` reads the registry); Rift AI's pages, `open_page` and what it knows is on screen; `demo_overview`'s pages; `eval:demos`'s page and screen cases; and for a table drawn through `DemoTableView`, Rift AI's `set_table` and `reset_table` (naming the table), `demo_show`'s `table` and `demo_overview`'s `tables`, and `eval:demos`'s table cases; and every control the page draws through `useAppControl` (the library's own register themselves) in Rift AI's `use_control`, `demo_show`'s `controls` and `demo_overview`'s `page.controls`.

## Data from another feature

In a demo with roles (Fernwork Studio), a page reads the ledger already cut to what the person may see (`website/src/lib/demos/studio/access.ts`). A table column worked out from another feature is named in its row's `columnFeatures`, and a figure in its band carries `feature`, so each goes when that feature is blocked rather than reading zero.

## Check

- `npx vitest run --project site`, the website's type-check, `node scripts/validate-page-summaries.mjs`, `node scripts/validate-template-density.mjs`.
- `npm run eval:demos` against the dev server.
- Open the page, ask Rift AI "what am I looking at?", and ask it to take you there from another page.
