---
name: new-block
description: Build a new block (a whole starting page a consumer copies into their app with `init block`) as a part and a thin page, and register it everywhere blocks are tracked. Use when asked to add, create, or build a block, a template, or a starting screen.
icon: space_dashboard
displayDescription: "Builds a starting page from the library alone, as a reusable part and a thin page of sample data, then registers it everywhere blocks are tracked: the registry, the preview, the guide to making it live, the story and the stills. Owns the checklist so a block never ships half-wired."
invoke: ["add a [X] block","build a block for [X]","new block"]
category: build
metadata:
  internal: true
---

# new-block

Build a new block: a whole starting page a consumer copies with `npx rift-ds init block <name>` and owns from then on.

## When invoked

Use this skill when asked for a block, a template or a starting screen. If the page needs a component the library lacks, build that first with the `new-component` skill. A screen that is wired to AI belongs in the Rift demo instead (the `new-demo-page` skill).

## 1. Decide it is a block

Read design.md's Blocks section in full; it owns the rules. Then check:

- **It looks different from every block there is.** A second list or a second dashboard is a variation of the first, not a block. Look at `/blocks` before starting.
- **It has no AI in it**: no assistant, no scripted reply. The exceptions are the chat block, because the chat is its subject, and the dashboard block, whose assistant greeting (`DashboardAssistant`) is the recipe for a page that opens on a composer. A page that wants that opening is a variation of the dashboard, never a block of its own.
- **Every control on it works.** Leave out a button with nothing to do.

## 2. Write the part and the page

Under `src/cli/templates/blocks/`:

- **The part**, `components/blocks/<Name>.tsx` and its `.module.css`: takes its rows and typed callbacks as props and holds no data. Its doc comment says what it draws, what it needs and that the file is the consumer's.
- **The page**, `app/<route>/page.tsx`: the sample data, one named function for each change (each with a comment saying where a server call goes), and the part inside `AppShell`, `MarketingShell` or `DocsShell`. A page that draws its header over a picture passes the shell's `renderHeader`.

Copy the nearest block's shape: a list with a record beside it (`list`), a stage with a side pane (`calendar`), a stage with a details panel (`roadmap`), figures and charts (`analytics`, `dashboard`), a page with no app shell (`landing`, `sign-in-split`).

Money is a decimal string, a date is written in the reader's locale (`useLocale`), a breakpoint comes from `rift-ds/tokens/breakpoints`, and demo dates are pinned strings, so the built page and the browser agree.

## 3. Register it

- **`registry.json`** in that folder: `name`, `label`, `description`, `category`, `route`, `parts`, and `files`. A block in the app shell lists the shell's own set too; copy it from a sibling. `peers` names any optional package it needs, and `demo` the Rift demo's page that shows it finished.
- **The sidebar**: a page in the app shell gets its row in `NAV_SECTIONS` in `AppShell.tsx`.
- **The preview**: the page in `website/src/data/block-previews.tsx`.
- **The guide**: "Make it live" in `website/src/data/block-guides.ts`, naming the constants and functions a consumer replaces.
- **The story**: `src/stories/Blocks.stories.tsx`, exported as the block's name in PascalCase, with a `play` that uses the page's main control.
- **The stills**: `node scripts/capture-template-thumbnails.mjs --only blocks`, after a website build, then look at the new block's two pictures.
- **A grip a visitor can drag** gets a row in `scripts/gestures.json`; no check notices a missing one.
- **A heavy route** gets a row in `scripts/route-budget.json` after the website build.

The index page, the block's own page, the sidebar, the sitemap, the bin's list and the playground all read the registry and need nothing.

## 4. Verify

- `git add -N src/cli/templates`, so the checks that read tracked files see the new ones.
- `node scripts/validate-blocks.mjs`, `npx tsc -b`, and `npx vitest run --project storybook src/stories/Blocks.stories.tsx`.
- Open `/blocks/<name>/preview` in both modes at 1440, 768 and 390 wide, and press every control.
- `npm run validate-registry` before finishing.

## 5. Optionally, draw it in Figma

The owner decides when, and nothing waits on it. The `new-figma-template` skill draws the block on the kit's Blocks page: one card, holding one screen at 1440, 768 and 390 wide, built from kit instances. The card's node id goes under `/blocks/<name>` in `pages` in `website/src/data/figma-nodes.json`, which points the Figma link on the block's page at it.
