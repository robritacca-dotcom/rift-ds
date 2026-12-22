# Blocks and the demo: three things become two

Status: **approved and built 2026-12-22 (owner).** The rows below say "keep" and "convert" as planned; the block registry says what shipped. Everything here lands before the demo post, and the owner is fine with deprecating what gets in the way of a simpler result. The master plan (`master-plan.md`) owns the order of work; this file owns this piece of it. The recommendations at the end were approved with it.

## The idea

Today the site has three overlapping things: templates (screens to look at), blocks (pages to install) and the demo (a working app). They become two, with one question separating them: **does it work, or is it a start?**

| | **Block** | **Demo** |
|---|---|---|
| What it is | A ready-made combination of UI to start from | One finished app, built from blocks |
| Data | Sample rows, at the top of the file | A seeded ledger that changes |
| AI | None. The places it plugs in are marked | All of it: Rift AI, MCP, permissions, activity, undo |
| You | Install it and own it | Use it, and read how it was made |
| Grows by | Adding a block | Using more blocks, then wiring them |

The two connect: a block is a page before the AI layer, and the demo shows the same page after it.

## What is there now

Fourteen blocks and ten templates. Three pairs are the same screen built twice (sign in, landing page, docs). Every template with a sidebar also carries a mocked assistant, which is neither a clean start nor a real one.

**The blocks are the base to build on.** They import nothing from Next or from the site, they already ship in the package, and the site previews the exact files a person installs. The templates are site-only code: nobody can install one.

### The catalogue

| Block | Comes from | Work |
|---|---|---|
| **App** | | |
| App shell | the block | Keep |
| Dashboard | the block | Keep |
| Analytics | the Analytics template | Convert: the live map over a grid, without Describe or the assistant |
| List | the Household accounts template | Convert: a page of records with filters, owners and totals. No block does this today, and most apps need it |
| Calendar | the Workspace template | Convert |
| Roadmap | the Roadmap planner template | Convert |
| Planner | the block | Keep |
| Chat | the Chat home template | Convert (owner, 2026-12-22): a full-page chat with every part of the widget (history, projects, composer, tiles), sample content, and one marked place to connect a model. The one block where the chat is the screen, so the "no AI" rule means no model and no app layer here, not no chat |
| Notifications | the block | Keep |
| Settings | the block | Keep |
| **Account** | | |
| Sign in | both sign-in blocks and the Sign in template | Merge: one block that writes both pages, with the template's picture panel as an option |
| **Website** | | |
| Landing page | the block and the template | Merge: keep the block, take the template's best sections |
| Pricing | the block | Keep |
| Docs | both docs blocks and the Docs template | Merge: one block that writes both pages |

Fourteen blocks in place of twenty-four things.

### Out of the catalogue

| Item | Where it goes |
|---|---|
| AI permissions, Activity log | Still installable, documented on AI actions. They are AI layer by definition, and `init app --ai` and both demos are built on their files |
| Shader scene | Still installable, documented on Shaders. It is a file to write a scene in, not a layout |
| Merchant sales | Retired: the demo is its grown-up version |
| Mobile dashboard | Retired: every block already has a phone layout |

## How a block is built

**A part and a page.** Each block becomes two layers: the part (the calendar, the list), which takes its rows and callbacks as props and holds no data, and a thin page that puts sample rows and the app shell around it. Permissions and Activity already work this way, which is why both demos can host the same files that ship. Applied to every block, it is what makes them composable:
- the demo hosts the part in its own shell, with real rows;
- Storybook shows the part without a router;
- someone with their own shell takes the part and leaves ours.

**Wired up to the edge, never past it.** What "the wiring ready to go" means, exactly:
1. Every change goes out through a typed callback (`onStatusChange(id, status)`), so an action has one place to attach.
2. Rows have stable ids, and money and dates use `rift-ds/format`.
3. No chat, no mock replies, no model. **No button that does nothing:** the shell's Ask AI button does nothing when pressed today. It is drawn only when the app passes a handler.
4. The block's page on the site ends with "Make it live": the steps from this block to the AI layer, linking AI actions and the demo page that does it.

One thing comes free: the library's controls register themselves, so in an app that has the AI layer an assistant can already work a block's filters and tabs.

## Where blocks live

- **`/blocks`**, a top-level section, drawn like Components: grouped cards with counts and the grouped sidebar. The header reads Components, Foundations, Blocks, Demo, Playground, Docs. Demo moves from its button to a place in the row, since it is now a page of the site; Get started stays the one button.
- **`/blocks/<name>`**, a page per block: the live preview at three widths, the command, the source, the components it uses, and Make it live. It links to the block's story in Storybook, in the same place a component's page does (owner, 2026-12-22). Today all fourteen share one long page.
- **`/blocks/<name>/preview`**, the block full screen.
- **Storybook:** a Blocks section beside Components, one story per block, drawn from the shipped files. The stories live outside the block folder, because everything in that folder ships to consumers. A story also puts each block through the accessibility check in CI, which none has today.
- **The registry stays the one list.** It gains `category`, `parts`, `aliases`, and where an unlisted block is documented. The index, sidebar, search, sitemap, Storybook and command line all read it.

## The demo's landing page

Templates becomes the Demo page (owner, 2026-12-22): a landing page that shows every feature, with each screen as its own way in, and more added as they are built.

- **`/demo` is the landing page**, with the site's header and footer. The app's home, the Dashboard, moves to `/demo/dashboard`; every other screen keeps its address.
- **At the top:** what the demo is in a line, Open the demo, and Connect your agent.
- **The screens:** one live window each, in the frame the Templates carousel already has (desktop, tablet, phone). Dashboard first, then Orders, Customers, Products, Activity and Permissions. Each says what to try there, opens the demo on that screen, and names the blocks it is built from.
- **What makes it different:** ask Rift AI, change something and undo it, drive it from your own agent, decide what each may do. Each links to its How it works page.
- **It builds itself.** The list comes from the demo's registry (`website/src/data/demos/registry.json`), which already holds each screen's title and description. It gains `tryThis` and `blocks`, so adding a screen to the demo adds it here.
- **Block and demo point at each other.** A block's Make it live links to its screen; the screen links back to its block.
- **Links an agent hands out keep working.** Pairing links look like `/demo/orders?store=CODE`. One to the old home, `/demo?store=CODE`, redirects to the Dashboard with its code.

## The home page's live demo

The home page plays the Rift demo itself, in the place of the AI chat frame (owner, 2026-12-22). A recording was made first; the owner chose the live page, so a change to the demo shows on the home page with nothing to refilm.

- **What it shows:** it opens on the Dashboard. "What is waiting to ship?" goes from the page's composer into the chat, full screen; the chart it draws leads to those orders, with the chat beside them. Three are ticked, "Fulfil these" is typed, the permission is given once, the card is confirmed, the rows turn Shipped, and Undo puts them back. Then home to the Dashboard and round again.
- **What it is:** `website/src/components/HomeDemoFrame/`, the demo in a frame, from its Dashboard, compact and with no shader of its own, driven by a script, on a card with nothing round it: no header, no dotted ground. Rift AI's replies are saved, so no visit calls a model, and a test (`website/src/lib/demos/reel.test.ts`) holds their figures to the ledger. The script presses controls by name, so renaming one it uses means updating it there.
- **Kept apart from the visitor's demo:** the page knows it is being shown (`website/src/lib/demos/reel.ts`), so it follows no store they paired and leaves their settings alone.
- **What it replaced:** the live Analytics frame and its "Skip the blank page" section, which are gone, and the AI chat frame, which still plays at `/labs/home-chat` so it can go back.

## What must not break

- **Published commands.** `init block sign-up` and `docs-index` keep working as aliases of the merged blocks.
- **Published links.** Every `/docs/blocks` address redirects to its block, and every `/templates` address to the block that replaced it, or to `/blocks` when none did, with `/templates` itself going to `/blocks` (owner, 2026-12-22). Released versions of the command line print `/docs/blocks`.
- **The demo runs on template code.** Both demos import the Merchant sales chat, order edits and toasts, and the templates' shell. That code moves to the demos before the template goes, with no visible change. The chat route is shared too, so it stays.
- **Merchant sales' eval.** `eval:demos` already includes its baseline; check nothing is lost before `eval:merchant` goes.
- **The playground** stages templates, with a still for each. It moves to blocks plus the demo.

## The order

Step 5's page is built first (2026-12-22, after the owner marked up the Templates page): `/demo` keeps the Templates page's layout with the demo's screens in the carousel, the Dashboard is at `/demo/dashboard`, and the home page's Templates button is Demo. The live demo is on the home page. Steps 1 to 4 are done (2026-12-22): every block is in the registry and on `/blocks`, and all ten templates are gone, their addresses redirected. What is left of step 6 is moving the demos' shell out of `website/src/components/templates/`.

Each step ships on its own, and the site is whole after every one.

1. **The rule and the registry.** The part-and-page split on the existing blocks, the new registry fields, the Ask AI button fixed, and design.md's Blocks section rewritten. Storybook stories for all of them.
2. **The Blocks section.** `/blocks`, its pages and the redirects. Templates still stands beside it.
3. **Merge the three pairs.** Sign in, Landing page, Docs, with their aliases. Those three templates redirect.
4. **Convert the five.** List first, since it is the biggest gap, then Calendar, Roadmap, Chat, Analytics (after the demo is on the home page).
5. **The demo's landing page.** `/demo` becomes the landing page and the Dashboard moves. It needs none of the steps above except the links to blocks, so it can go first. The home page's demo goes with it, or before it: it links to `/demo`, which works either way.
6. **Close Templates.** Move the demo's code out of it, retire the last three, switch the header, the playground and the README, and replace the `new-template` skill with `new-block`.
7. **The demo takes blocks.** Settings, Calendar, Sign in and Fernwork Studio's Timesheet arrive as blocks and are wired one at a time through `new-demo-page`. Each is a worked example of start to finished. Each also appears on the landing page. This is the demo's roadmap, not part of the clean-up.

Steps 1, 3 and 4 change the package, so they need a release. Steps 2, 5 and 6 are the site's.

**All of it comes before the demo post** (owner, 2026-12-22), so the post links to addresses that will not move.

## The blocks in Figma

Asked for by the owner, 2026-12-22. Every block in the catalogue also gets a drawing in the Rift DS kit, on a new page of its own at [this place in the file](https://www.figma.com/design/CkhwrFylqmbc0dI123ll6h/Rift-DS?node-id=1999-4715). The kit's Templates page stays as it is for now.

**What a drawing is.** One screen per block, at three widths: desktop, tablet and phone. Nothing more: no states, no flows, no variants. It is built only from components already in the kit, as instances bound to the kit's variables, so it follows the kit's themes. A deprecated block gets none.

**The order.** Nothing starts in Figma until the code is finished, so nothing is drawn twice:

1. **The code.** Every step above except step 7, so the catalogue and each block's look are settled.
2. **Figma parity** (the `figma-parity` and `figma-tokens` skills). Start by listing the components each block uses and marking the ones the kit lacks; those are drawn here, before any block needs them.
3. **The blocks.** The new page, then one block at a time from its live preview at the three widths.
4. **The links.** Each block's frame becomes a row under its `/blocks/<name>` address in `website/src/data/figma-nodes.json`, and the Figma link on its page then opens that frame. Until a block has its row, the link opens the kit's community page.
5. **The release notes** (the `figma-release-notes` skill), then republishing the kit.

**Done, 2026-12-22.** All fourteen catalogue blocks are drawn, each a card holding its three screens, and each block's page links to its card. Three icons the blocks use were missing from the kit and were added. Two pieces are approximations: a chart or a table is a frame bound to the kit's variables rather than one component, and the analytics map does not fade at its edges as the page backdrop does (Page backdrop is not in the kit yet). `new-block` names the drawing as its optional last step. Republishing the kit to the community is the owner's to do.

By the standing rule, none of this holds back a ship.

## Not yet proved

- That Storybook renders a block from its shipped file as it is. Nothing in the blocks looks like it would stop it (no Next imports), but no one has tried. Step 1 starts with one block.
- That six live windows of the demo on one page stay fast. The carousel loads only the ones near the screen, but the demo is heavier than a template. Stills with one live window are the fallback.
- What thirteen block stories add to CI's time.
- How much of the Analytics template survives as a block someone would want to own: it is the largest of the four.

## Decisions (approved as recommended, 2026-12-22)

1. **The name.** Recommended: Blocks. It is already the command and the published word.
2. **Permissions and Activity out of the catalogue.** Recommended: yes, since "no AI on blocks" is the rule that makes the split clear.
3. **Mobile dashboard.** Recommended: retire. The cost is the only full screen in the iOS style; the alternative is a small mobile app block later.
4. **Chat home.** Settled 2026-12-22: it becomes the Chat block.
5. **The home page.** Settled 2026-12-22: the demo itself, live, played by a script.
6. **Fernwork Studio.** On its way out (owner, 2026-12-22): it stays at `/demo/studio`, unlisted, as a reference to build from until the owner says to delete it. Nothing new is added to it. **Its Timesheet page is one to keep:** it comes into the Rift demo when the owner is ready, not in this change. "The demo" means the Rift demo.
7. **Demo in the header.** Recommended: in the row, not a second button beside Get started.
8. **When.** Before the post, all of it.
