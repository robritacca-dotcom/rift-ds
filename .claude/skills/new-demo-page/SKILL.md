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

A demo page is a registry row and a route. Lean and real: the row lands with the working page, never ahead of it, and every control on it does something.

## Steps

1. **The row.** In `website/src/data/demos/registry.json`, add the page under its group (`children`) or at the top: `id`, `path`, `title`, `icon`, `description` (one line, at most 512 characters) and `shows`, the parts it draws. A new group carries `kind` (`data`, a section whose index is its dashboard and whose summary feeds Home; `guide`, pages about the demo).
2. **New parts.** For anything on the page an assistant may be asked about that is not yet a part, add a `parts` row (`id`, `label` as a sentence names it, `about`) and call `useAppContext("<id>")` in the component that draws it (`website/src/lib/demos/engine/context.tsx`), so it reports itself as on screen. The manifest refuses a page showing an unknown part, and a part no page shows.
3. **The route.** `website/src/app/demo/<path>/page.tsx`: a group's index through `RiftDemoGroup`, a page through `DemoPageHeader` and the library's components. The demo mounts TemplateShell, so every sized control on the page follows the rail's Density row: `size={useTemplateDensity()}`, or a `/* density: <reason> */` comment in the tag when it is compact by design or drawn at a reading page's size (design.md's Template screens rule 10 owns it). A data group also needs its views in `website/src/components/demos/sections.tsx` (`index`, `summary`).
4. **The route budget.** After `npm --prefix website run build`, `node scripts/validate-route-budget.mjs --report`, and give the route its own row close to its measure when it costs more than the default ceiling (the script's doc block owns the rules; `--write` is for a change that moves many pages), then commit `scripts/route-budget.json`.

## What follows with no edit

The rail, its panel and the trail; the demo's search; the chromeless list (`website/src/config/chromeless.ts`) and the corpus exclusion (`scripts/lib/demo-pages.mjs` reads the registry); Rift AI's pages, `open_page` and what it knows is on screen; `demo_overview`'s pages; `eval:demos`'s page and screen cases.

## Check

- `npx vitest run --project site`, the website's type-check, `node scripts/validate-page-summaries.mjs`, `node scripts/validate-template-density.mjs`.
- `npm run eval:demos` against the dev server.
- Open the page, ask Rift AI "what am I looking at?", and ask it to take you there from another page.
