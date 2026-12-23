# CLAUDE.md: Design System

## What This Is

A React component library, design system and documentation website, in three connected parts:

1. **Component Library** (`/src`): React components built with Vite and TypeScript, published to npm as **`rift-ds`**. The website consumes it by name through the same `exports` subpaths any consumer would (in-repo they point at `./src`, so it is live source). The component list and count live in `src/components/registry.json`; never hardcode a count.
2. **Documentation Website** (`/website`): a Next.js app with a live page per component under `website/src/app/components/[component-name]/`.
3. **AI Layer** (spans both): the site answering questions about itself. The chat widget (`rift-ds/chat`, registry `src/chat/registry.json`) is the package's fourth kind of thing, between the components and the blocks: `ChatWidget`, `ChatProvider` and `ChatLauncher` over the `useChat` engine, with `rift-ds/chat/server`, `rift-ds/chat/actions` (the action definitions, sequences and context schema a page and its route share, and the permission decision, `src/chat/permissions.ts`, with no dependencies), `rift-ds/chat/upstash` (guardrails) and `rift-ds/chat/demo`. The site chat (`website/src/components/SiteChat/`) is a thin configuration of it; `/api/chat` is `createChatHandler` configured in `website/src/app/api/chat/route.ts`, with its models in `website/src/lib/chat-model.ts`, beside `/api/chat/followups` and `/api/chat/feedback`, all rate-limited and disclosed on /privacy, as are the Rift demo's `/api/table-command`, `/api/merchant-chat` and `/api/merchant-chat/starters`, which answer from its ledger (`website/src/lib/order-ledger-tools.ts`), read through the edits the page holds for the visit; on the Rift demo, the merchant chat (Rift AI) also reads the demo's app manifest (`website/src/lib/demos/manifest.ts`) and what is on the reader's screen, and the published docs through the MCP's own lookups. Nothing there writes: the merchant chat proposes changes, to orders (`website/src/lib/order-actions.ts`) and, on the Rift demo, to its products, customers, storefronts, accounts and saved reports (`website/src/lib/demos/rift-record-actions.ts`), that only the reader's Confirm on the card applies, and a typed "yes" never does. Three more routes sit outside the chat proper: `/api/raceway-chat`, a hidden lab's assistant behind the site chat's guardrails that stores nothing (its paragraph is on /privacy); `/api/github-contributions`, a cached proxy of the public contributions feed that calls no model; and `/api/feedback`, which stores the /feedback page's form (linked from the footer only) and the notes the site chat drafts on a card (its `draft_feedback` tool, `website/src/lib/feedback-draft.ts`) once the reader presses Send, in the same Redis; it calls no model, fails closed, answers a stored note with a signed receipt that is the chat's only proof a note went (`website/src/lib/feedback-receipt.ts`), and is read by `npm run feedback` and the `feedback-review` skill; its paragraph is on /privacy, and no visitor's note ever enters the corpus. The deterministic lookups in `website/src/lib/site-tools.ts` serve both the chat and `/api/mcp`, a public, auth-free MCP endpoint that calls no model; its docs tools are unmetered and read only generated, published data, and its search reads the consumer-only index, never the maintainer sources the chat's corpus also carries. Its `demo_*` tools are a second group under their own rule (`website/src/lib/demos/mcp.ts`): they act on a demo store, metered by the demo guardrails. A second demo, Fernwork Studio (`/demo/studio`, `plans/studio-demo.md`), reads and changes its own seeded records (`website/src/data/studio-ledger.ts`, its tables in `website/src/lib/demos/studio/tables.ts`) through the same chat route, table command and MCP demo tools: its actions are rows of `website/src/lib/demos/studio/actions.ts` with closed params, replayed over the seed by the demo engine (`website/src/lib/demos/studio/records.ts`), and its store keeps that log (invoice, estimate, client, project, time entry and expense ids, action names and the params as validated: a new document's lines are services, quantities and rates, a new client, a project's name and an expense's vendor are each picked from a list, never typed words), with what the person allows the assistant and each agent to do, which the app framework holds for both demos (`website/src/lib/demos/app.ts`, `website/src/lib/demos/agents.ts`, `/api/demos/app`). The demos (`/demo` and `/demo/studio`, `website/src/lib/demos/`) are the one place a visitor's actions are kept: once someone connects an agent, a demo store (Upstash, a day after its last use: the ids of the records changed, action names and the params as validated (an amount, a percentage, an option or a report's settings, each picked or checked), the page's table views and control settings, the agent's name and last call, an agent's pending requests until the page takes them, and an agent's last few messages to the page's assistant with its replies, so the agent can read them; of a visitor's typed words, only the name given to a report, one short checked line) holds the page's changes, so the page, the merchant chat (`/api/merchant-chat`, given the store's code) and an agent over MCP change the same fictional records; **A demo capability is written once and is AI-ready from its front end**: every control on screen is registered by what draws it (`rift-ds/behaviors/AppControls`; the library's own register themselves), so Rift AI's one `use_control` and an agent's `demo_show` `controls` reach anything a person can set, with no list kept beside it; Rift AI and an agent over MCP share one set of capabilities, never two; an action is a catalogue row (`new-demo-action`), and a table is a row of `website/src/lib/demos/tables.ts`, drawn through `DemoTableView` (or by its own page, as the ledger draws Orders), which gives Rift AI its set and reset tools and `demo_show` its target from `website/src/lib/demos/table-capabilities.ts`, with one check for both, held by `website/src/lib/demos/table-capabilities.test.ts`. A chart is drawn on the fly the same way: Rift AI's `draw_chart` and an agent's `demo_query` `chart` ask for measures and groups, and `website/src/lib/demos/engine/chart.ts` works out every figure from the table's own rows, so a model never writes a data point (`new-demo-chart` adds a kind). `/api/demos/store` is the page's half, behind `website/src/lib/demos/guardrails.ts` (`DEMOS_ENABLED`, a runtime pause through `npm run demos`, per-visitor limits and a daily breaker, failing closed), and its paragraph is on /privacy. Agents also get the per-component markdown and JSON schema (`website/public/schema/`, with the tokens resolved per theme in `rift-ds/tokens/values` and as DTCG files), the agent starter (`/AGENTS.md`) and the consumer skills, installed by `npx rift-ds init` (whose `app` (`--ai` for a whole working app), `feature <name>`, `chat` and `block <name>` subcommands scaffold from `src/cli/templates/`, never overwriting a file, and whose `mcp` adds the endpoint to the project's MCP configs). Each route's and module's doc block owns its details.

**Every chat suggestion is one chip (or one row of a starters list), and a chip never wraps.** Starters, follow-ups, the FAB summary chips and a `QuestionCard`'s options share one length budget, `SUGGESTION_MAX_CHARS` in `src/chat/suggestions.ts`, sized so a chip fits the smallest phone. A suggestion that will not fit is dropped, never cut, with a development warning when the host wrote it; a chip that still meets a narrower container ends in an ellipsis at its edge rather than running past it. A month or weekday is written short ("Oct", "Mon"). A suggestion asks about roles, never theme values ("the action colour", not the colour a theme gives it). `scripts/validate-chat-starters.mjs` and `scripts/validate-page-summaries.mjs` hold written copy to both rules.

The design spec lives in [`design.md`](design.md): read it before touching tokens, colours or typography. The content style guide lives in [`content-design.md`](content-design.md): read it before writing or editing any shipped prose (page copy, descriptions, README, release notes, microcopy). Dated decisions and incidents behind the rules below are recorded in HISTORY.md at the repo root, a local file kept out of the repository (it is gitignored, so it exists only on the owner's machine).

---

## Registries: counts are never hardcoded

**General rule:** any count of items displayed anywhere (components, skills, tokens, releases, anything countable) derives from a registry that is the single source of truth for that collection, kept in sync with reality by a build-time validator. Never write a literal number, or a hand-maintained list that implies one, into page copy, stats or docs.

Each validator's doc block owns what it checks; read it before changing a registry. One line per registry:

| Collection | Registry | Accessor | Validator |
|---|---|---|---|
| Components | `src/components/registry.json` | `src/components/registry.ts` | `scripts/validate-component-registry.mjs` |
| Component website surfaces | the component and chat registries | (derived nav) | `scripts/validate-website-surfaces.mjs` |
| Skills, and the categories /skills groups them under | `.claude/skills/registry.json` | `website/src/data/skills-registry.ts` | `scripts/validate-skills-registry.mjs` |
| Release log | `website/src/data/release-log.json` | `website/src/data/release-log.ts` | `scripts/validate-release-log.mjs` |
| Page summaries | `website/src/data/page-summaries.json` | `website/src/data/page-summaries.ts` | `scripts/validate-page-summaries.mjs` |
| Semantic tokens | `src/tokens/registry.json` (generated) | `src/tokens/registry.ts` | `scripts/validate-token-registry.mjs` |
| Theme presets | `website/src/lib/theme/presets.ts` + `src/tokens/presets/` (generated) | `THEME_PRESETS` | `scripts/validate-generated-files.mjs`, `scripts/validate-preset-stylesheets.mjs`, `scripts/validate-theme-presets.mjs` |
| Ambient background | `website/src/data/shader-background.json` | `website/src/data/shader-background.ts` | `scripts/validate-shader-background.mjs` |
| Site backgrounds | `website/src/data/site-backgrounds.json` | `website/src/lib/shaders/background-storage.ts` | `scripts/validate-site-backgrounds.mjs` |
| Shader scene contract | `src/components/ShaderScene/contract.json` (what a scene's GLSL is handed: the uniforms, the helpers, the entry point) | `website/src/data/shader-contract.ts` | `scripts/validate-shader-contract.mjs` |
| Dependency graph | `website/src/data/dependency-graph.generated.ts` | `website/src/data/dependency-graph.ts` | `scripts/validate-generated-files.mjs`, `scripts/validate-dependency-graph.mjs` |
| Site chat corpus, and each page's screen (the words of every page, component pages included, which the chat's context block and `get_page` read from the path) | `website/src/data/site-corpus.generated.ts` + `website/src/data/page-screens.generated.ts` (server-only) | same files | `scripts/validate-generated-files.mjs`, `scripts/validate-site-corpus.mjs`, `scripts/validate-chat-coverage.mjs`, `scripts/validate-corpus-coverage.mjs` |
| Component prop API | `website/src/data/component-api.generated.ts` + the types its props name in `website/src/data/component-types.generated.ts` (server-only) | same files | `scripts/validate-generated-files.mjs`, `scripts/validate-component-api.mjs` |
| MCP search index | `website/src/data/site-search.generated.ts` (consumer documentation only, every section with its URL) | same file | `scripts/validate-generated-files.mjs`, `scripts/validate-site-search.mjs` |
| Component schemas | `website/public/schema/components/` + `components.json` (generated); the hand-written meta-schemas `component.schema.json` and `components-index.schema.json` beside them | (served as-is) | `scripts/validate-generated-files.mjs`, `scripts/validate-json-schemas.mjs` |
| Token values | `src/tokens/values.json` (generated; resolved per theme and mode; the hand-written meta-schema `website/public/schema/token-values.schema.json`) + the DTCG files and their `index.json` in `website/public/schema/tokens/` | `src/tokens/values.ts` (`rift-ds/tokens/values`) | `scripts/validate-generated-files.mjs`, `scripts/validate-token-values.mjs`, `scripts/validate-json-schemas.mjs` |
| Consumer agent skills | `AGENT_SKILLS` in `scripts/brand.mjs` + `website/public/skill/manifest.json` (generated) | `website/src/data/agent-skills.ts` | `scripts/validate-generated-files.mjs`, `scripts/validate-agent-skill.mjs` |
| Chat widget | `src/chat/registry.json` | `src/chat/registry.ts` | `scripts/validate-chat-widget.mjs` |
| Blocks | `src/cli/templates/blocks/registry.json` | `website/src/data/blocks.ts` | `scripts/validate-blocks.mjs` |
| Figma frames | `website/src/data/figma-nodes.json` | `website/src/data/figma-nodes.ts` | `scripts/validate-figma-nodes.mjs` |
| Accessibility coverage | `website/src/data/a11y-coverage.generated.ts` | `website/src/data/a11y-coverage.ts` | `scripts/validate-generated-files.mjs` |
| Gestures | `scripts/gestures.json` (every drag grip a visitor can press) | (read by the script) | `scripts/validate-gestures.mjs` |
| Component families | `src/components/families.json` + `families` in the component registry | (read by the script) | `scripts/validate-component-families.mjs` |
| Keyboard contract | `src/components/keyboard-patterns.json` + `pattern`, `partPatterns` and `keys` in the component registry | `keyboardPatterns` in `src/components/registry.ts` | `scripts/validate-keyboard-patterns.mjs` |
| Size budget | `scripts/size-budget.json` (a gzipped ceiling for every component and published subpath) | (read by the script) | `scripts/validate-size-budget.mjs` |
| Route budget | `scripts/route-budget.json` (gzipped script, stylesheet and document ceilings for every prerendered route, and a file ceiling for every picture in `website/public/images`) | (read by the script) | `scripts/validate-route-budget.mjs` |
| Site icons | `website/src/data/site-icons.generated.json` + `website/src/fonts/material-symbols-site.woff2` (generated: the website's cut of the icon font) | (read by the scripts) | `scripts/validate-generated-files.mjs`, `scripts/validate-site-icons.mjs` |
| Quality gate list (the closing section of /skills) | order from `scripts/chain.mjs`, `package.json` and `ci.yml`, one line per check in `website/src/data/quality-gate.json`, written to `website/src/data/quality-gate.generated.ts` | same file | `scripts/validate-generated-files.mjs` |

Notes an agent needs while editing them:

- **Generated files are never hand-edited.** Edit the source and rebuild; `scripts/validate-generated-files.mjs` rebuilds every generated surface whose generator exports `surface()` (`UNCHECKED` there names the rest and what holds each) and fails on a stale file or an orphan; run alone it also fails a hand edit, and in CI the drift guard does.
- **Release log**: one entry per published npm version, written by the `release` skill at publish time and never otherwise.
- **Page summaries**: a new static page needs a summary and a starters pool, or must be chromeless; component pages derive theirs.
- **Theme presets**: `presetOverrides` in `presets.ts` is the one composer the stylesheets and the playground export are written from; every preset sets every lever, and the core themes (`CORE_THEME_IDS`: Tide and Smoke) pass the contrast gate; the others are example themes, whose contrast is reported rather than gated and which the get-started guide says are not guaranteed.
- **Ambient background**: the site's config for the library's `ShaderField`; tune it with `?tune=1` in dev. `BlurBackground` mounts once, in the root layout.
- **Site backgrounds**: one row per pick the header's background menu offers, painted on every page in dark mode only (light mode paints none and disables the pick) and kept in localStorage like the theme pick; a row names a library `ShaderScene` and its tuning for each band, the row with no scene is the field, and the row marked `off` paints nothing. The accessor's doc block owns the tuning rationale.
- **Figma frames**: the only Figma check, and advisory by the owner's rule: Figma work is never allowed to hold back a ship, so no check that reads the kit or its map may fail a step.
- **Gestures**: every new drag grip on the site needs an entry with the setup that reaches it. No validator notices a missing one.
- **Blocks** are source the consumer owns, never components; design.md's Blocks section owns the conventions.

**Built-HTML and served-site checks** (`validate-rendered-spacing`, `validate-corpus-coverage`, `validate-internal-links`, `validate-route-budget`, `validate-site-icons`, the hydration smoke, the gesture check, the page-level axe pass) need the finished build, so they run in `verify` and CI after the website build, never in `validate-registry`.

### Generated surfaces

Never hand-edit these; edit the source, and commit what a build regenerates. Each generator's doc block owns the details.

- **Package barrels and exports**: `src/index.ts` and `src/charts.ts` by `scripts/generate-library-barrel.mjs` (recharts modules only in `charts.ts`, since recharts is an optional peer). Name, version, subpaths and bin by `scripts/package-manifest.mjs`, held by `scripts/validate-package-exports.mjs`.
- **Renames are mechanical**: `PACKAGE_NAME`, `RETIRED_PACKAGE_NAMES` and `RETIRED_HOSTS` in `scripts/brand.mjs` with `scripts/rename-package.mjs`. Never restate a retired name or write a site URL from memory; derive it from `SITE_URL`.
- **README.md regions** (component count and list, npm badge, banner link, author credit, Figma kit link) by `scripts/generate-readme-content.mjs`, which also holds the Tech section's major versions and both install surfaces (README and `src/stories/Configure.mdx`). README ships in the npm tarball, so its prose is production copy.
- **The author credit**: `AUTHOR_NAME` and `AUTHOR_URL` in `scripts/brand.mjs` are its only home.
- **Published component sizes**: `website/src/data/component-sizes.json`, written by `node scripts/validate-size-budget.mjs --write` after `npm run build:lib` and committed, because the generators that print it run before `dist/` exists. It is held to within 5% of a fresh measure, not byte-compared.
- **Brand-kit exports with no generator**: the favicon, the app icons, the homepage and Overview share card (static files in `website/src/app/` and `website/public/icons/`) and the section cards' highway and logo (`website/src/lib/og/`) are exported from the gitignored brand kit; re-export them by hand when the brand changes, and `/foundations/brand` shows them all.
- **Screenshot surfaces with no generator**: re-shoot the README banner (`scripts/capture-readme-banner.mjs`) and the blocks' stills (`scripts/capture-template-thumbnails.mjs`) by hand whenever what they show changes.
- **Brand and font data**: the header theme switcher's tiles (`scripts/generate-theme-tiles.mjs` writes `website/src/lib/theme/theme-tiles.generated.ts` from `themeSelectorTiles`, so the header never imports every preset), the website's cut of the icon font (`scripts/generate-site-icons.mjs`; the Fonts entry below owns the rule), the brand constants as a module (`scripts/generate-brand-module.mjs` writes `website/src/config/brand.generated.ts`), the Google Fonts index (`scripts/generate-google-font-index.mjs` writes `website/src/data/google-fonts.generated.ts`) and the brand marks (`scripts/generate-brand-marks.mjs` writes `website/src/data/brand-marks.generated.ts`).
- **Website files**: the /blueprints spec copies (`scripts/sync-blueprints.mjs`, whose `FILES` array is the list), per-component markdown (`scripts/generate-component-md.mjs`), the per-component JSON schemas and their index (`scripts/generate-component-schema.mjs`, validated against the hand-written meta-schema beside them), the token values, the DTCG files and their `index.json` (`scripts/generate-token-values.mjs`), the shadcn registry in `website/public/r/` (`scripts/generate-shadcn-registry.mjs`; fetches counted by `website/src/proxy.ts`), per-theme DESIGN.md files (`scripts/generate-theme-design-md.mjs`), the consumer skills and `AGENTS.md` (`scripts/generate-agent-skill.mjs`; its manifest is the one home of the file list the init bin installs), and the /skills page data (`scripts/generate-skills-content.mjs`; never hand-add a card).
- **Schemas are generated twins, never a second source.** A component's schema is written from its props interface, with its tested keys from the keyboard contract in the registry, its alternatives from the registry and its size from `website/src/data/component-sizes.json`, and the token files from the token CSS; a schema is never hand-edited to say something the source does not. The meta-schemas (the `*.schema.json` files at the top of `website/public/schema/`) are the only hand-written files there; `component.schema.json` holds the Component Anatomy vocabulary as data (`tone` values, `disabled`, `locale`, `linkComponent`, `*Label`), and `scripts/validate-json-schemas.mjs` proves every generated file against it and holds its tone list to `scripts/validate-prop-vocabulary.mjs`. A new sanctioned tone is a row there and a member here, in the same change. `/docs/schemas` is the public reference.

### The chat corpus security boundary

**The site chat corpus is public-only and owner-authored-only, and both halves are security boundaries, not style choices.** `scripts/generate-site-corpus.mjs` may only read sources that are already published: page prose, the data registries, the blueprint specs. The corpus becomes the model's context, so anything in it can be repeated to any visitor; keeping it public-only means the worst case of a prompt injection out of the chat is off-brand prose, not a leak. The second half guards the other direction: third-party words (a client quote, a testimonial, a review) would be an injection surface into the chat. Today every word on the site is the owner's; the day a page carries third-party text, it needs an explicit decision (and probably an `EXCLUDED_ROUTES` entry) before the next build ships it to the model. Contact-shaped details may enter only through a page's `corpus-facts()` directive, and `scripts/validate-site-corpus.mjs` fails the build on any other route in. The `/api/mcp` tools inherit the same rule. The chat's web search (`website/src/lib/site-sources.ts`, the package's `createWebSearch`) holds to both halves at runtime: it reads only the project's homes the site links out to (`PROJECT_LINKS`), the author's own sites (`AUTHOR_URL` and `AUTHOR_WRITING_URL` in `scripts/brand.mjs`), and the repository as the snapshot of its tracked files the build writes (`scripts/snapshot-source.mjs`), so nothing untracked (an env file, a local lab, HISTORY.md) can reach the model. Each source is read as it publishes itself to anyone, and what it returns reaches the model as a tool result, quoted as data; a new source is a decision like any third-party text, made where those links are.

### Keeping facts in one place

**Every fact has exactly one authoritative home**: all other mentions derive from it (generated), are checked against it (validated), or point at it.

- **Point, don't enumerate.** "`CHAIN` in `scripts/chain.mjs` is the authoritative list" beats a hand-copied list.
- **Self-descriptions stay in sync.** When a change makes a statement in README.md, design.md, this file or the overview and foundations pages false, fix that prose in the same change. If the fact is countable or mechanically checkable, route it through a registry and validator instead.
- **A new countable collection** gets a registry file beside it, a small accessor module exporting the count, and a validator chained into `validate-registry` (the `new-validator` skill walks it).
- **A new skill**: write `.claude/skills/<name>/SKILL.md` and register it in `.claude/skills/registry.json` (`displayed`, `unlisted`, or `external`, which also needs `website/src/data/external-skills/<name>.md`). A skill shown on /skills names its `category` in its frontmatter, one of the ids in the registry's `categories` list, which owns the labels and the order; a skill in the `recurring` category also states its `cadence`. The page is one card per skill and nothing else: a skill gets no page of its own, because a hand-written walkthrough restates the SKILL.md and drifts from it. Its frontmatter carries `metadata.internal: true`, which keeps it out of `npx skills add`: that CLI is pointed at the consumer skills by `skills.sh.json`, and `scripts/validate-skills-registry.mjs` holds both.
- **Examples in skills are fictional.** A factual claim about a real component inside an example rots silently.
- **No counts outside registries; no machine-local paths.** Derive the repo root with `git rev-parse --show-toplevel`. Size claims in design.md are held by `scripts/validate-design-counts.mjs`.
- **Off-token CSS values are sanctioned at the site**, never in a skill: `/* ds-allow(<category>): <reason> */` (file-wide: `ds-allow-file`), categories owned by `scripts/validate-css-directives.mjs`.
- **References are build-checked**: `scripts/validate-doc-refs.mjs` fails on a repo path, `npm run` script or API symbol in a doc that does not exist (its `sources` list is the set of docs). A docs page's Storybook link is held the same way: `scripts/validate-storybook-paths.mjs` fails on a `storybookPath` whose id no story title produces.
- **Demo pictures come from the sample set**: a page, preview or story that shows a photograph, cover or thumbnail imports it from `website/src/lib/attachment-demo.ts` (site) or `src/stories/attachment-fixtures.ts` (Storybook), the same files in both, never an inline SVG drawing or a remote placeholder; a drawing that is its own subject (a receipt, a logo) is sanctioned in `scripts/validate-demo-images.mjs`.
- **Prose checks**: no em dashes in shipped copy (`scripts/validate-shipped-prose.mjs`; the rest of `content-design.md` is the `content-audit` skill's job), no width cap on a component page paragraph (`scripts/validate-page-prose-width.mjs`), and a literal ’ “ ” rather than an HTML entity after an inline closing tag (`scripts/validate-rendered-spacing.mjs`).

---

## Quick Start

```bash
npm install                    # once, at the root: the website is an npm workspace, so this installs both

# Storybook (the library's dev sandbox)
npm run storybook              # http://localhost:6006

# Documentation website
cd website && npm run dev      # http://localhost:3000
```

Other useful commands:
```bash
npm run build           # type-check the library
npm run build:lib       # build the publishable package into dist/
npm run lint            # ESLint
npm run build-storybook # export static Storybook
npm run test            # every Storybook story as a render, axe and interaction test (headless Chromium), plus the unit tests (src/**/*.test.ts, and website/src/lib/**/*.test.ts for the MCP and chat tools)
npm run verify          # the full local quality gate, mirroring CI
npm run eval:chat       # site-chat answer-quality eval against a running dev server (real API calls, never in CI)
npm run eval:starters   # the generated starter chips held neutral and broad, against a running dev server (real API calls, never in CI)
npm run eval:merchant   # the merchant assistant's focus and write tools, against a running dev server (real API calls, never in CI)
npm run eval:demos      # the Rift demo's assistant, cases generated from the demo's app manifest plus the merchant baseline, against a running dev server (real API calls, never in CI)
npm run registry-downloads # print the shadcn registry's download tally (read-only; needs KV credentials)
npm run feedback        # print the /feedback page's submissions (read-only; needs KV credentials)
npm run demos           # the demos' stores (Rift and Fernwork Studio): status, pause, resume, drop a store (needs KV credentials)
npm run graph           # regenerate the /graph data; `-- tree <name>` / `-- who-uses <name>` trace dependencies
```

---

## CI & Local Verify

`.github/workflows/ci.yml` runs on every push to `main` and every PR: the library (lint, build, the API compatibility gate, the package-publish lint, the size budget, the dependency audit, the drift guard), the story tests, the Storybook build, and the website (lint, build, then the built-HTML checks and the served-site checks). The build chain is one ordered list, `CHAIN` in `scripts/chain.mjs`, run by `scripts/run-chain.mjs`: it runs every step in one process, so the docgen parse happens once for the generators and once more for the validators that rebuild and compare, and it stops at the first failure. The full chain (`npm run validate-registry`) runs before every root build via `prebuild`/`prestorybook`/`prebuild-storybook`; the website's own `predev` and `prebuild` run the steps the manifest marks for the site. Every step still runs alone as `node scripts/<id>.mjs`. `scripts/chain-selftest.mjs` proves the validators can still fail (one planted break per check, from `scripts/fixtures/chain-plants.json`); run it by hand in a clean worktree after changing a validator, a generator or `scripts/lib/`.

`npm run verify` is the **single local mirror of CI**. **When CI gains a check, add it to `verify` in the same change**; skills and docs reference `verify`, never individual commands. **Labs take a lighter path**: a change confined to `website/src/app/labs/` and the files a lab registers in (`scripts/labs-only-change.mjs` owns the allowlist) skips the story tests, the Storybook build, the package steps and the site-wide gesture and axe sweeps in CI, and `npm run verify:labs` mirrors that path locally; the validator chain, lint, both builds, the built-HTML checks and the hydration smoke still run. **A site-only change takes a lighter path too**: one confined to the website's pages, site UI, config, data and static files (`scripts/site-only-change.mjs` owns the allowlist) cannot reach the package or Storybook, so CI skips the story tests, the Storybook build and the package steps for it and keeps the served-site sweeps. `npm run verify:site` is the `send` skill's quick run for that path and is deliberately not a mirror: it drops the gesture and axe sweeps as well, leaving them to CI after the push, and the skill's triage step decides when a change may take it. Three deliberate exceptions stay CI-only:
- **Chromatic** (`.github/workflows/chromatic.yml`): bills cloud snapshots, so it is dispatch-only and never proof the pixels are unchanged.
- **The dependency audit** (`npm audit --audit-level=high --omit=dev`): news from outside, not something a local run could catch; dev-only tooling is outside it by a decision the workflow comment records.
- **The drift guard** (`git diff --exit-code` and an untracked-file check after the generators run): a local tree is dirty with work in progress.

**Story tests** run every story as a render test, with axe in `'error'` mode. One rule, `color-contrast`, is switched off by the owner's settled decision: the comment beside that override in `.storybook/preview.ts` is its only record. Never re-enable it, restyle what it covers, or raise it as a finding without asking the owner first. Everything else in AA is enforced.

**The served-site checks** exist because a green build and an HTTP 200 have both held while the live site was blank: `scripts/smoke-hydration.mjs` (also the `send` skill's post-deploy check, and run against production every four hours by `.github/workflows/uptime.yml`), `scripts/validate-gestures.mjs` (every grip in `scripts/gestures.json` under a throttled pointer flood), and `scripts/validate-website-a11y.mjs` (axe on the served pages in both themes, plus forced colors). Each doc block owns its details. `scripts/check-focus-walk.mjs` is a by-hand Tab walk over the served blocks, a report and not yet a gate.

**An import's cost is budgeted.** `scripts/validate-size-budget.mjs` bundles every component and every published subpath from `dist/` the way a consumer's bundler would and holds the gzipped JavaScript to `scripts/size-budget.json`. A new subpath needs a row, and growing past a ceiling means raising it in the same change. It runs in `verify` and CI after `build:lib`, never in `validate-registry`. The measured component sizes are published too (each component's page, markdown and schema print them from `website/src/data/component-sizes.json`): when a component moves more than 5% from its published figure the check fails, and `node scripts/validate-size-budget.mjs --write` refreshes the file.

**A page's cost is budgeted too, and a budget only ratchets down.** `scripts/validate-route-budget.mjs` reads the finished website build and holds every prerendered route's gzipped scripts, stylesheets and document, and every picture under `website/public/images`, to `scripts/route-budget.json`. Both budgets fail in two directions: a measure over its ceiling, and a ceiling far above its measure, so a saving is locked in by lowering the number in the change that made it (`--write` rewrites the route budget when a change moves many pages). `node scripts/validate-size-budget.mjs --why <entry>` prints what a component's or subpath's bundle is made of, which is where trimming one starts. Two by-hand tools give a change its before and after and gate nothing: `scripts/measure-perf.mjs` times first visits in a real browser under a throttled phone profile, and `scripts/compare-screens.mjs` photographs every static page and diffs two shoots pixel by pixel, the proof behind a claim of no visual change.

**The published API only grows.** `scripts/validate-api-compat.mjs` compares the working tree with the latest `v*` tag: no prop, export, wildcard file or bin may vanish or narrow, and no file under `website/public/schema/` or property of a meta-schema there may disappear. A deliberate break is a row in its `SANCTIONED_BREAKS` table. It runs in `verify` and CI, never in `validate-registry`.

### Releases

Manual, following the `release` skill. The `Release` workflow (`.github/workflows/release.yml`, dry-run by default) builds `dist/`, runs `scripts/smoke-consumer.mjs`, then publishes **from `dist/`** with provenance. The root package.json stays `private` forever.
- **The version lives in three places that move together**: `PACKAGE_VERSION` in `scripts/package-manifest.mjs` (authoritative), the root package.json's `version`, and `package-lock.json` (refresh with `npm install --package-lock-only`). `validate-package-exports.mjs` fails when they disagree.
- **A published version can never be reused**, even after unpublishing. `scripts/validate-release-state.mjs` refuses a release that would, or that skips a version, or that leaves the last one untagged or unlogged; the `release` skill and `release.yml` run it, and CI and `verify` never do.
- **The registry lags the workflow by minutes**: a 404 right after a green publish is propagation; never re-run on it.
- **Auth is Trusted Publishing (OIDC)**, keyed to the workflow **filename**: renaming `release.yml` breaks publishing, and `permissions: id-token: write` is load-bearing. A dry run never authenticates.

### Infrastructure

- **Deployment**: the site is live at `SITE_URL` in `scripts/brand.mjs` (Vercel, root directory `website`, push-to-deploy from `main`). Storybook is a second Vercel project at `STORYBOOK_URL`. What is still outstanding for go-live is the `first-deploy` skill's checklist to state, and only its.
- **Analytics**: `GA_ID` in `scripts/brand.mjs` (emptying it is the off switch); /privacy discloses it, so the two change together. Site events live only in `website/src/lib/analytics.ts` (`SITE_EVENTS`, `trackEvent`), held by `scripts/validate-analytics-events.mjs`. A call never carries a visitor's text.
- **Fonts**: the base theme's face is not bundled: the website loads it through `next/font`, Storybook through a Google Fonts link, and consumers bring their own. Material Symbols and the presets' faces ship as self-hosted woff2 inside the package; `scripts/sync-preset-fonts.mjs` is a deliberate by-hand fetch, never in the build, and owns the contract. The website does not load the full icon font: `scripts/generate-site-icons.mjs` cuts it down to the icons the source names (same outlines, a small fraction of the download) and `website/src/app/globals.css` loads the cut. **Write an icon's name as a string literal where it is chosen**, never assembled from parts, so the generator can see it; `scripts/validate-site-icons.mjs` reads the built pages for one it missed. The package keeps the full font, since a consumer may draw any icon.

### Shipping vocabulary

Skills are named for their end state, because a push to `main` deploys the live site (`.claude/skills/registry.json` lists what exists):
- **`send`**: make it live. Triage the change, run the verify its tier needs (the full one unless the change is confined to the site or to labs and plainly safe; an ask for the full verify forces it), merge into `main` if needed, push, watch CI, prove the deployed site renders and every assistant answers (`scripts/smoke-assistants.mjs`, real calls; also run before the push, with `eval:merchant` and `eval:demos`, when a change can reach an assistant, because the model API checks a request's tools only when one reaches it).
- **`full-send`**: the bulletproof ship for structural work, always on the full verify. Full `drift-audit`, a scoped `api-consistency`, a coverage gate, fix the findings, a `responsive-sweep` of every page at every breakpoint width with its breaks fixed, then `send`. For a small change, plain `send` is enough.
- **`checkpoint`**: save progress to a remote branch. Never touches `main`, never deploys.
- **`park`**: checkpoint, then return to a clean `main`.
- **`land`**: triage all pending work (worktrees, branches, stashes) as land / keep / delete, merge into a **local, unpushed** `main`, verify. Deleted work is archived to an `archive/*` tag first.

The names `send` and `full-send` replaced `ship` and `super-ship` once Claude Code shipped a built-in `/ship`: typing `/ship` runs that one, not this repo's, so ask for `send` (or say "ship it" in words) to run this repo's flow.

If asked to "merge and push" (a retired skill name), confirm the intended end state (`send`, `checkpoint` or `land`) instead of guessing.

---

## Project Structure

- `design.md`, `content-design.md`, `SECURITY.md`: the specs and the security policy.
- `scripts/`: generators and validators (the `validate-registry` chain, listed in `scripts/chain.mjs`), the helpers they share in `scripts/lib/`, and release tooling. `evals/chat/`: the chat eval.
- `src/components/`: one folder per component, plus `registry.json`. `src/index.ts` and `src/charts.ts` are GENERATED barrels.
- `src/chat/`: the chat widget over its engine, with its own registry and hand-written barrels. `src/cli/`: the init bin and its scaffold templates.
- `src/format/`: `rift-ds/format`, the pure money (decimal string), billing document totals, duration and relative or zoned date helpers, with no React and a hand-written barrel; its `*.test.ts` run in the `unit` Vitest project.
- `src/app/`: `rift-ds/app`, an app declared as its features, from which everything an assistant and an agent need follows with nothing else to wire: `define.ts` (records, actions, and `planChange`, the one dry run), `params.ts` (what an action takes), `server.ts` (the one path every change takes: preview, permission, confirm once, log, undo; published as `rift-ds/app/server` with `route.ts`, `mcp.ts` and `tools.ts`), `store.ts` (five operations an adapter is, with the memory one; `upstash.ts` is Redis) and the page's half, `rift-ds/app/client` (`useApp`, `useAppRecords`, `AppActionButton`, `AppLive`). Dependency-free but for the client and the Redis store, hand-written barrels, its promises held by `src/app/app.test.ts`. `createChatHandler({ app })` takes a server by type alone, so a chat without one carries none of it. The scaffolds are `init app --ai` and `init feature <name>` (`src/cli/templates/framework/` and `feature/`), and `/docs/ai-actions` is the public guide.
- `src/code/`: `rift-ds/code` (`packageManagerTabs`, no dependencies) and `rift-ds/code/highlight` (`highlight()`, behind the optional `shiki` peer), the code helpers CodeBlock's `lines` and `tabs` take.
- `src/behaviors/`: the internal behaviour layer (layer stack, focus scope, scroll lock, anchored position, top layer, link provider, locale provider, keyboard shortcuts, type-to-find, the typed-match finder (`matchParts`), reading direction, the app shell size (`AppShellSize`, the one density a shell hands its rail, panel, switcher, toolbar and docked chat), the app controls (`AppControls` and `appControlValues`: every control on screen registered by what draws it, the library's own included, so an app's assistant and an agent read and set it), the clipboard write, the synced choice, the folded sections, the page hold (`pageSticky`, what keeps a table's header and foot on screen as the page scrolls, for DataTable and Table alike), the stable list (`useStableList`, one reference while a list's content is the same), the ticked rows (`useTickedRows`, what each selectable table tells a chat that follows the reader), the trail through a panel (`useTrail`, what a reader opened from inside a panel whose content links on, which Drawer's `breadcrumb` draws), the shell's seat for a docked panel (`shellSeat`, the element AppLayout keeps and a Drawer with `layout="docked"` renders into), the schedule views' clock and drag session (`useScheduleNow`, `useScheduleDrag`), the pointer drag every DataTable grip and Board card runs (`startDrag`), the heading slug, the row press (`pressRowLink`, a press anywhere on a table row following the link its header holds), `ScrollRegion`, `LoadingImage` (the placeholder a picture wears while its file downloads), `TextSwap` (words that change in place, rising out and in, with one optional shimmer sweep: AgentStatus's label and the Composer's context note), quiet focus (`quietFocus`, the focus a modal places or restores without waking a Tooltip), `warnOnce`, `deferComponent`, `whenProgramLinked` (the shader link wait), `createFramePacer` (the gate a throttled frame loop draws through, held to whole display ticks), the visually-hidden class, and `shell.css`, the app shell recipe). Not a published subpath, except the scroll lock, the link provider, the locale provider, the shortcut listener, `deferComponent`, `VisuallyHidden`, the app controls, the trail and the app shell size (`scripts/package-manifest.mjs` is the list); each module's doc block owns its contract.
- `src/markdown/`: `rift-ds/markdown`, the two elements a markdown renderer maps so its output is drawn by the system inside `Prose` (`MarkdownCode` for a fenced block, `MarkdownScrollTable` for a table, together `markdownComponents`), with no dependencies and no renderer; the chat's replies read the same two, and no other markdown surface in the package maps them a second way.
- `src/schedule/`: `rift-ds/schedule`, the scheduling engine the schedule components share (minute stamps, the event model, the overlap layout, free and busy, the locale's schedule words, iCalendar feeds), with no React and a hand-written barrel; its `*.test.ts` run in the `unit` Vitest project.
- `src/tokens/`: the token CSS, the GENERATED `presets/`, `registry.json` and `values.json` (every theme resolved, published as `rift-ds/tokens/values` through `values.ts`), and `motion.ts` and `breakpoints.ts`. `src/fonts/`: Material Symbols and the presets' faces. `src/stories/`: Storybook foundation docs, the props-contract story, the keyboard contract story and the focus contract story.
- `website/` (npm workspace): `website/src/app/` pages; `website/src/config/` (`navigation.ts` is the nav source of truth, `chromeless.ts` the routes without shared chrome); `website/src/data/` registries and accessors; `website/src/lib/` non-UI modules (chat model, site tools, the theme levers, analytics); `website/src/components/` site UI (the site frame, header and its switchers, sidebar, footer, SiteChat, the Cmd+K palette, the anchor rail, the backgrounds, the error fallback, the template screens).

Before working in an area:
- **The Rift demo and the AI layer** (`/demo`, `website/src/lib/demos/`, the merchant chat and MCP demo routes): read `plans/master-plan.md` and `plans/ai-layer.md` first, every time. They are the one plan, shared across machines: the order of work, what is frozen, and the design every change keeps. Hold the change to the owner's three goals they open with, and update the plan in the same change when the work changes it. The demo recipe skills open with the same step.
- **Site frame**: every page with the site's chrome is laid out by `SiteFrame` (`website/src/components/SiteFrame/`, the library's SiteLayout mounted once from the root layout), so a page renders only its article. `website/src/config/site-frame.ts` owns the settings and the route rules (each route's sidebar and rail), and design.md's "The site frame" paragraph owns the spec. Every pick-one menu in the header beside the theme switcher (the background, the colour mode's condensed `menu` form) is a `HeaderSwitcher` (`website/src/components/HeaderSwitcher/`); a new one composes it.
- **Blocks and demo screens**: a block is a starting page a consumer copies (the `new-block` skill; design.md's Blocks section), and a demo screen is one of those wired up (design.md's Demo screens section). The blocks replaced the site's templates in December 2026: every old address redirects, and the demos' shared shell is still in `website/src/components/templates/`. The rail's Density row sizes every control on a TemplateShell screen, not only the shell: each sized control passes the density as `size` or stays compact by design (`scripts/validate-template-density.mjs`; rule 10 there).
- **Playground** (`website/src/app/playground/`): the theme export, image palette and DESIGN.md importer are pure functions in `website/src/lib/theme/` whose doc blocks own every rule. Dropped files are read in the browser and never uploaded. It never changes the system: no token is added and no colour skips a tier.
- **Page backgrounds**: `BlurBackground` mounts once from the root layout and its doc block owns the four background modes; pick exactly one per page.
- **Labs** (`website/src/app/labs/`): hidden, noindex, chromeless fidelity tests, deliberately outside the nav, sitemap and corpus.
- **A drag renders nothing until the pointer lets go**: write size or position to the DOM per frame and commit React state once on release. Per-move state has crashed the live site; every new grip follows this rule and gets a `scripts/gestures.json` entry.

---

## Token Architecture

Three tiers. **Never skip a tier** (a theme re-keys the primitives and re-points the semantic layer, but the tiers never change):

```
tokens-primitives.css       --primitive-teal-08: #0E6E8F
        ↓
tokens-light/dark.css       --color-action-primary-bg: var(--primitive-teal-08)
        ↓
Component CSS               background-color: var(--color-action-primary-bg)
```

- **Primitives** (`--primitive-*`): raw values. Never referenced in components.
- **Semantic tokens** (`--color-*`, `--radius-*`, `--gap-*`, `--font-*`, `--motion-*`, `--layer-*` and the rest; `CATEGORY_PREFIXES` in `scripts/generate-token-registry.mjs` is the list): always use these in components.
- **Dark mode** is driven by `data-theme="dark"` on the root element. Every colour token has a light and dark value; no `prefers-color-scheme` queries in components.

Key invariants, each build-enforced (the validator's doc block owns the sanctioned exceptions):
- **The action colour** (`--color-action-primary-bg`) is only for primary CTAs, focus rings, active input borders, the checked or on state of a form control, the selected item of a mutually exclusive set, and the hover signal of a surface that is itself a control; charts reach it through `--color-chart-series-1`. Never decorative. `scripts/validate-action-colour.mjs`.
- **No literal values in component CSS**: colour, motion timing, type and off-scale spacing or radius go through tokens, or carry a `ds-allow` directive. `scripts/validate-raw-values.mjs`.
- **Semantic colour tokens reference primitives** through `var()`, never a hex, so a primitive override cascades: `scripts/validate-token-references.mjs`. Every hand mirror of token data outside CSS is held to its tokens by that script, `scripts/validate-theme-mirrors.mjs` and `scripts/validate-foundation-mirrors.mjs`.
- **Every `var(--…)` must resolve**, in the library's CSS and the website's alike (a fallback marks a deliberate override hook), because an undefined one silently drops its whole declaration: `scripts/validate-token-usage.mjs`.
- **Buttons are always `--radius-pill`; inputs are always `--radius-300`.** The token is the rule, its value the theme's. design.md's Border Radius Scale owns the sanctioned departures.
- **JavaScript timer delays** come from `src/tokens/motion.ts` (published as `rift-ds/tokens/motion`), never a literal: `scripts/validate-js-timings.mjs`.
- **Breakpoints** come from `src/tokens/breakpoints.ts` (and `website/src/config/breakpoints.ts` for the site); JS builds queries with `mediaBelow`/`mediaAbove`, CSS keeps a literal from the set: `scripts/validate-breakpoints.mjs`.
- **Every z-index of 10 or more names a `--layer-*` token** (or `--layer-site-*` in the site): `scripts/validate-stacking.mjs`.
- **Every token sits in a cascade layer**: the base token files in `rift.tokens`, the presets in `rift.preset`, so a consumer's unlayered CSS outranks both and one token of a preset is overridable in both modes. The forced-colors sheet stays unlayered on purpose; `src/tokens/tokens.css` owns the contract, `scripts/validate-token-layers.mjs` holds it, and `src/stories/TokenLayers.stories.tsx` proves the cascade in a browser. Component styles sit in a third layer, `rift.components`, so a consumer's unlayered CSS outranks them too in any load order; the base reset and the icon sheet's class rules sit in `rift.tokens` beneath them, and any element rule the site writes in `globals.css` goes there as well, or it outranks every component (`scripts/validate-component-layers.mjs`; design.md's Components intro owns it).

---

## Component Anatomy

Every component lives in its own folder under `src/components/`:

```
src/components/Button/
├── Button.tsx            # TypeScript implementation + exported interface
├── Button.css            # Scoped CSS using semantic token vars
└── Button.stories.ts     # Storybook stories (Meta + named Story exports)
```

The only exceptions to self-containment are imports from `src/behaviors/`. Modal overlays take its dismissal stack, focus scope and scroll lock; non-modal popups take the stack with light dismiss and are placed by `src/behaviors/useAnchoredPosition.ts`; no component adds a document or window key or press listener of its own, and every app-level key binding is a `useShortcut` call over the one listener in `src/behaviors/shortcuts.ts`, in the library and the site alike (`scripts/validate-overlay-listeners.mjs`). A component that handles Escape itself calls `event.preventDefault()`, so a Dialog around it stays open. design.md's Components intro owns the contract.

**A component that follows a WAI-ARIA keyboard pattern names it, and is tested against it.** `pattern` in `src/components/registry.json` (or `partPatterns`, where only a part of it follows one) joins a component to a table of keys in `src/components/keyboard-patterns.json`, and `src/stories/KeyboardContract.stories.tsx` presses every row against every component that names the pattern, in both reading directions. The component's page (through `ComponentInstallStrip`), its markdown and its schema print those rows, so a key is documented only where that story presses it. **Every component is classified**: it names a pattern, a part of it does, or `keys` in its registry entry says who owns its keys (`by: "component"`, whose own stories must then press keys unless `see` names the component that holds them; `"platform"` or `"none"`, both of which the story verifies). Adding a component to a pattern is its registry field, and a `FIXTURES` row in the story when its Default story will not do (keyed `Name:pattern` for a part); a new pattern is a table, a runner and a story export (`scripts/validate-keyboard-patterns.mjs`).

**A rule a family shares is held for every member, as data.** A component design.md groups with others under one rule carries `families` in `src/components/registry.json`, and `src/components/families.json` says what each family promises: a field (`field`) draws the system ring while focused in error and announces `required`; a non-modal popup (`popup`) dismisses through `useLayer`'s light dismiss and hands focus back to its opener (`returnFocus`) unless focus never leaves it. `scripts/validate-component-families.mjs` holds every member to every promise and holds the membership to its source (the list in design.md's Input / Textarea spec, the modules that pass `dismissOnOutsidePress`), so a new field or popup cannot stay outside its family. A new family rule is a promise in that file and a check in the script.

**Look-alike components name each other, as data.** A component a reader could mistake for another carries `alternatives` in `src/components/registry.json`: the other component and `when` to pick it instead, a clause completing "Use <label> instead when …". Every pair is named from both sides, except that a deprecated component names its replacements one way and no live component names it (`scripts/validate-component-registry.mjs`), and the page, the markdown, the schema and the MCP `get_component` tool all print it from there, so the deciding sentence is never hand-written on a page.

**Shared primitives are drawn once, and surfaces belong to families.** The form-control indicators, `CheckIcon` and `MinusIcon`, `ChosenMark`, `ds-visually-hidden`, IconButton for every close and SegmentedControl for every exclusive set are composed, never redrawn (`scripts/validate-shared-primitives.mjs`). A component takes its surface family's fill, border, radius, hover, selected and disabled treatment, and a departure is a sentence in its design.md spec (the `component-consistency-audit` skill reviews it). The chat cards are the one family with a recipe file: every value they share lives in `src/behaviors/chat-card.css`, which each card imports and reads, and `scripts/validate-chat-cards.mjs` holds new ai components to it. design.md's Components intro owns both lists.

Components are imported in the website through the package's public exports (the barrel also works):
```tsx
import { Button } from 'rift-ds/components/Button/Button';
```

CSS class naming: `ds-{component}` base class, `ds-{component}--{modifier}` for variants (`ds-button`, `ds-button--primary`). `scripts/validate-class-names.mjs` holds it.

**The props interface is a published contract.** Full details are in the `new-component` skill; `Button.tsx` (button-or-anchor) and `Input.tsx` (form control) are the reference implementations. `scripts/validate-component-contract.mjs` and the props-contract story in `src/stories/Contract.stories.tsx` enforce the mechanical half; the `api-consistency` skill audits the rest.

- `'use client'` on the first line **only** when the component uses hooks, handlers or browser APIs. Presentational components omit it so they render from a Server Component.
- Own props as a `type`, then `export interface XProps extends XOwnProps, Omit<React.ComponentPropsWithoutRef<'el'>, keyof XOwnProps> {}`.
- A ref onto the primary node (the **panel** for portal components): React 19's plain `ref` prop for new components; existing `forwardRef` + `displayName` ones stay. `{...rest}` goes on the same node before the component's own attributes; a consumer-overridable default goes before the spread.
- Native event signatures keep their names. `onChange` is a `ChangeEventHandler`; the convenience callback is `onValueChange`, `onCheckedChange` or `onValuesChange`, and both fire.
- **State a consumer can own is a controlled/uncontrolled pair**: `x`, `defaultX`, `onXChange` (`value`, `checked`, `values`, `open` and their partners). A component fully controlled by design says so in its design.md spec. `scripts/validate-prop-vocabulary.mjs`.
- **Every English string the component writes, announced or visible, is a prop** with the English text as its default (`*Label` for accessible names), so it can be localised. `scripts/validate-accessible-names.mjs`, `scripts/validate-visible-text.mjs`.
- `variant` not `priority`/`kind`; `disabled` as a real boolean. Figma variant properties such as hover and active are CSS states, not props.
- **`variant` is emphasis, `tone` is colour.** `primary`/`secondary`/`tertiary` ride `variant`; `default`/`neutral`/`destructive` ride `tone`. Status-bearing components keep the five status roles on `variant`; a data entry marks danger with `destructive?: boolean`. A moved value stays as a `@deprecated` alias, and internal callers migrate in the same change. `size` is `default`/`compact`.
- **A link goes through the link component, never a raw `<a href>`**: an optional `linkComponent` prop, resolved with `useLinkComponent` from `src/behaviors/LinkProvider.tsx` in a client component, or `linkComponent ?? 'a'` in a server one.
- **A number, a date or a time is written in the resolved locale, never the runtime's**: an optional `locale` prop, resolved with `useLocale` from `src/behaviors/LocaleProvider.tsx` in a client component, or `locale ?? DEFAULT_LOCALE` in a server one. It formats and never translates (`scripts/validate-locale-formatting.mjs`; design.md's "Numbers and dates are written in the consumer's locale"). Money is a decimal string, parsed, written and added through `rift-ds/format` (design.md's "Money is a decimal string").
- **Layout follows the reading direction**: logical properties, inline motion multiplied by `--ds-inline-sign`, arrow keys through `logicalArrowKey`, popups asked for `start`/`end`, and directional glyphs mirrored; a side that belongs to the screen carries `ds-allow(physical)` (`scripts/validate-logical-properties.mjs`; design.md's "Layout follows the reading direction").
- **Every tab stop shows its focus**: an element that drops the browser's outline draws an indicator of its own under `:focus-visible`, or says in place what shows its focus with `ds-allow(focus)` (`scripts/validate-focus-outlines.mjs`).
- **Focus is a tested contract**: `src/stories/FocusContract.stories.tsx` mounts every component's Default story and holds its tab stops (up to `STOP_LIMIT` a story) to a visible indicator, to not being clipped or covered, and to not dropping focus to the page when pressed. Its open gaps are pinned with reasons in `src/stories/focus-contract-pins.json`, which only shrinks: fixing a gap removes its pin in the same change, and a new component's stops are held from its first story.
- **An icon is never read aloud**: an element drawn from the icon font carries `aria-hidden`, sits in a hidden wrapper, or is a control with its own `aria-label`, because its text is the icon's name (`scripts/validate-icon-speech.mjs`).
- **Icon-only is spelled one way across the button family**: `iconOnly` on Button, AiButton, CommandPaletteTrigger and CopyButton, with IconButton as that form as a component; the name is always `label`, and the icon-only form wears a Tooltip carrying it (`tooltip`, `tooltipPosition`). design.md's IconButton spec owns the rule and its three departures.
- **Deprecate, never remove** (`scripts/validate-api-compat.mjs`). A deprecated component that keeps its page moves to the `deprecated` category in `src/components/registry.json` and its label ends "(Deprecated)": the nav, the sidebar and the components index list it last, and `COMPONENT_COUNT` leaves it out of every advertised count. A renamed component keeps its old name as a row of `deprecatedAliases` in `src/components/registry.json`: its old folder holds one module that re-exports the new component under the old name, marked `@deprecated`, so the barrel export and the deep import still resolve, and the site redirects its old page, markdown, schema and registry item (`website/next.config.ts`). **The one exception is the owner's call**: a component already deprecated, with no importer in the repo or the known consumer apps, may be removed outright in a minor, with its URLs redirected to its replacement, `SANCTIONED_BREAKS` rows whose reasons start "Removed", and the release notes naming the removal and the replacement (Nav, for SiteHeader, in 1.38.0). Document intentional native-name collisions (`size`, `title`) in the prop's JSDoc.

**Every own prop needs a JSDoc description**: it feeds Storybook's props tables, the Props section on the component's page, the shipped `.d.ts`, the published component schema and the MCP surface (`scripts/validate-prop-docs.mjs`, whose doc block and `scripts/component-docgen.mjs` own the parser settings). Three rules follow:
- **Never put a prop description in a story's `argTypes`**: it shadows the JSDoc. Stories set `control` and `options` only.
- **A re-export in a component file goes below the component**, or the parser names it after the component and empties the props table.
- **On a deprecated prop, put a sentence before the `@deprecated` tag**, or the description renders blank.

**The props interface is also the published schema.** `website/public/schema/components/<slug>.json` is written from it by `scripts/generate-component-schema.mjs` on every build and validated against `website/public/schema/component.schema.json`, which holds the vocabulary rules above as data; a new prop that breaks one of them (a `tone` value outside the sanctioned sets, a non-boolean `disabled`, a `*Label` whose default is not text) fails the build. Nothing in a schema is hand-typed, and a component's page gets its For agents dialog, with the markdown and the schema as tabs, from `PageLinks` with no page work.

---

## How to Add a New Component

A new component is not done until it appears in **every** place the system documents itself: the library, Storybook, and the website. The `new-component` skill has the operational detail.

1. **Create the folder**: `src/components/MyComponent/`
2. **Write `MyComponent.tsx`**: a named component and its props interface, following the contract in **Component Anatomy**. Class names use semantic tokens, never inline styles.
3. **Write `MyComponent.css`**: semantic token vars only. No hardcoded hex, primitive px values or magic numbers.
4. **Write `MyComponent.stories.tsx`**: a `meta` with `title: 'Components/MyComponent'` and `tags: ['autodocs']`, a `Default` story and one per meaningful variant.
5. **Add a website showcase page**: `website/src/app/components/my-component/page.tsx`, `page.module.css` and `layout.tsx`, following `website/src/app/components/button/page.tsx` (the page: the article wrapper and install strip) and its `ButtonDocs.tsx` (the article, split out so the /labs/site-frame bench can reuse it; a new page may keep both in `page.tsx`). A page renders only its article; the site frame brings the header, sidebar, rail and footer. The layout sets `export const metadata = componentPageMetadata("my-component");` and wraps its children in `<ComponentPageLayout slug="my-component">`, which renders the page's Props section on the server (`ComponentInstallStrip` shows it, with the alternatives, the keys and plain links to the markdown and schema, so a page hand-writes none of them).
6. **Register it**:
   - `src/components/registry.json`: an entry in `components` (alphabetical by `name`) with `name`, `label`, `slug`, `description`, `category` and `client`, plus its keyboard class (`pattern`, `partPatterns` or `keys`; Component Anatomy owns the rule, and the build fails on an entry without one), and `alternatives` when a reader could mistake it for another component. A field or a non-modal popup also carries `families` (`"field"`, `"popup"`; `src/components/families.json` is the list): a new field joins the list after "on every field" in design.md's Input / Textarea spec, and the build fails on a member left outside its family. Nav, sitemap, breadcrumbs, mega-nav and page metadata derive from it.
   - `website/src/components/ComponentPreviews/ComponentPreviews.tsx`: a preview entry under the slug (the one hand-maintained surface).
7. **Document it in `design.md`**: a short spec section (class name, tokens used, key behaviours).
8. **Optionally, draw it in the Figma kit** (the owner decides when): a frame mapped in `website/src/data/figma-nodes.json`, through the `new-figma-component` skill, which can run as its own session.

Steps 5 to 7 are build-enforced by `scripts/validate-website-surfaces.mjs` and `scripts/validate-page-titles.mjs`, so nothing ships until they are done. Step 8 is optional and the owner's call: `scripts/validate-figma-nodes.mjs` nudges about a component with no frame but never fails a build, `verify`, CI or a ship, and the page links the Figma community page until the frame exists.

Checklist before shipping a component:
- [ ] Every rule in **Component Anatomy** holds: the props contract, links, ownable state, English strings as props, numbers and dates in the resolved locale, layout from the reading direction (checked with Storybook's Direction toolbar), overlays through `useLayer`, keys through `useShortcut`, shared primitives and its surface family, a visible focus indicator on every tab stop, icons hidden from speech, and what the `families` it names promise
- [ ] `'use client'` present if interactive, and **absent** if purely presentational
- [ ] All colours via semantic tokens
- [ ] Dark mode verified (toggle `data-theme="dark"` in Storybook)
- [ ] Disabled state at `opacity: 0.4`, `cursor: not-allowed` (a control held inert by a loading contract keeps full colour with `cursor: progress`; design.md owns the exception)
- [ ] Interactive elements have ARIA roles and keyboard navigation
- [ ] Its look-alikes are named: every component a reader could pick by mistake is an `alternatives` pair on both entries, with the condition that decides
- [ ] Its keys are classified in the registry: a `pattern` (or `partPatterns`) the keyboard contract tests it against, or `keys` saying who owns them (`scripts/validate-keyboard-patterns.mjs` fails on an unclassified component)
- [ ] At least one Storybook story per variant
- [ ] Steps 5 to 8 done, with `client` in the registry matching the `'use client'` directive
- [ ] `node scripts/validate-json-schemas.mjs` passes: the component's generated schema validates against the meta-schema
- [ ] Its size is published: after `npm run build:lib`, `node scripts/validate-size-budget.mjs --write` adds it to `website/src/data/component-sizes.json`, and a component over the default ceiling gets its own row in `scripts/size-budget.json`

---

## How to Add a New Token

A token that exists only in CSS is incomplete. The `new-token` skill has the operational detail.

1. **The file follows the category** (`SEMANTIC_FILES` in `scripts/generate-token-registry.mjs` is the list):
   - Colour: `src/tokens/tokens-light.css` **and** `src/tokens/tokens-dark.css` (parity is build-enforced), referencing a primitive through `var()`. Add the primitive to `tokens-primitives.css` first if none fits.
   - Shadow: **both** theme files (parity is not enforced for shadows, so a light-only shadow ships unchanged in dark mode).
   - Spacing, radius, border, icon size, control height: `tokens-light.css` only (a control-height step is also a row of `CONTROL_HEIGHT_STEPS` in `website/src/lib/theme/theme-overrides.ts`).
   - Typography: `tokens-typography.css` (a new type style is also a row of `TYPE_STYLES` in `theme-overrides.ts`). Motion: `tokens-motion.css`.
   - Only colour and shadow are theme-split; anything else in `tokens-dark.css` is dead weight.
2. **Describe it, and document it in `design.md`**: a `/** … */` doc comment directly above a semantic token's declaration is its published `$description` in the DTCG files (generation fails on a semantic token without one; a `--layer-*` token's required trailing comment serves instead), and design.md records its role and how it relates to its neighbours, never its colour value (design.md is theme-agnostic).
3. **Add it to the foundations pages** (the printed values are build-checked against the CSS, so type what the token resolves to):
   - Semantic colours: `website/src/app/foundations/colour-mode/page.tsx` (every colour token needs a swatch, build-enforced in both directions)
   - Primitives: `website/src/app/foundations/colour-primitives/page.tsx`
   - Spacing, radius, border, control height: `website/src/app/foundations/spatial/page.tsx`
   - Shadows: `website/src/app/foundations/elevation/page.tsx`
   - Typography: a type style is a row in `website/src/app/foundations/typography/TypographyView.tsx`; a new ladder step needs nothing
   - Icon sizes: `website/src/app/foundations/icons/page.tsx`
   - Motion: `website/src/app/foundations/motion/page.tsx`
   - Stacking (`--layer-*`): nothing to add; write the trailing comment `scripts/validate-stacking.mjs` requires
4. **Update the Storybook token docs**: `src/stories/Tokens.stories.tsx`, in the matching story.
5. **Counts and values take care of themselves**: `src/tokens/registry.json`, `src/tokens/values.json` (every theme, both modes, resolved) and the DTCG files and their `index.json` under `website/public/schema/tokens/` regenerate on every build. A new prefix fails generation until it is added to `CATEGORY_PREFIXES`; a token whose name `familyOf` in `scripts/generate-token-values.mjs` cannot place in a family, or whose value has no mapper in `TYPE_MAPPERS` for that family, fails it until both exist.

---

## Design Principles

Stated at the level of **token roles**: which colour, radius, typeface or shadow a role resolves to is the theme's decision, and can change without any of these becoming false. design.md owns each in full.

- **One face per family role, one weight per tier.** Heading and body faces chain through `--font-family-heading` and `--font-family-body`; which weight each tier carries is the theme's call.
- **The logo and each type tier can take a tone apart from the action colour**; a display or heading rule never uses the primary text colour (`scripts/validate-tier-colours.mjs`).
- **The primary-action token is reserved for actions**, or it stops meaning "click here".
- **Shape is a per-element-type token, never a per-instance choice.** Change the token, not the component. The one departure: a mark (an avatar, a logo, an icon or pixel tile) can be drawn as a true circle through the shared `--ds-mark-radius` hook, by its own `round` or a table's `roundMarks`; design.md's Border Radius Scale owns it.
- **Five status roles** (`info`, `positive`, `warning`, `error`, `neutral`), shared through the `--color-status-*` set.
- **Depth is token-owned**: surfaces separate through the container ramp, and the only shadows are the elevation tokens.
- **Platform fidelity is the one sanctioned departure** from the type and depth rules: the iOS and Android variants of the mobile navigation components, under the `platform` directive category.
- **Icons sit on the `--icon-size-*` scale**: set the scale variable, never `font-size` on an icon.
- **The icon side of a box takes one padding step less**: a glyph's box carries its own side bearing, so in any box that shows an icon beside text (a button, a chip, a field, a menu row, a disclosure header), a side holding an icon, chevron, caret, remove glyph, keycap or spinner steps its inline padding down one 4px step from the text side, never below `--padding-200` (8px), and an icon-only form keeps its even box. design.md's Button spec owns it and its exceptions.
- **Every action an agent takes follows the action cycle**: it is an utterance, it shows what a thing was before it becomes the new thing, it shows the feedback, it shows the final result, it gives a way out, and the way out starts the cycle again. A card's button is the reader speaking, so it sends a message and gets a real reply; a host never injects an assistant line in its place. design.md's "The action cycle" in the ChatWidget spec owns it, with the Rift demo's orders as the reference.
- **Permission is about the function, confirmation about the change.** An assistant asks before it first uses an action and shows every change on a card whatever is allowed, and `nextActionStep` in `src/chat/permissions.ts` is the one place that decides which, for the card, the server and an agent. An app declares features (`rift-ds/app`) and writes none of this itself; a feature that needs a tool, card or row of its own is a gap to fill in the framework. Its two pages are the `permissions` and `activity` blocks; design.md's "The action cycle" owns the rule and `/docs/ai-actions` is the public recipe.
- **Every AI chat follows the chat widget's responsive pattern** (docked, modal overlay, full-viewport takeover, at the thresholds in `src/chat/queries.ts`), with `ChatLauncher` as the reference; a host reserves the panel's width only at the dock threshold. design.md's ChatWidget spec owns placement and the exceptions.
- **Every app shell is one of three modes** (`flush`, `floating`, `inset`), drawn from one recipe, `src/behaviors/shell.css`, by AppLayout, AppSidebar, ChatWidget's `layout`, TemplateShell and the app-shell block (`scripts/validate-shell-recipe.mjs`). The edge belongs to the mode: floating and inset are raised, flush never is. Only a chat takes a backdrop (blur when it rests above something, solid when it is its own page); app layouts and demo screens are always the floor. design.md's App shells section owns it.
- **A shader scene is shown by clipping, never by covering**: a host clips the scene to the surface that shows it, and no backdrop blur grows past its host or has a hole masked out of it (`scripts/validate-backdrop-layers.mjs`). design.md's ShaderScene spec owns it.
- **A shader never makes the page wait for it**: a WebGL program is linked, then waited for through `whenProgramLinked` in `src/behaviors/whenProgramLinked.ts`, and its statuses are read only once that says it has finished, because the first status read after a link stops the main thread until the driver has compiled the shader; a canvas measures its box when the resize observer says it changed, never every frame (`scripts/validate-shader-linking.mjs`; design.md's Performance section owns it).
- **A record opens beside the page, and its page is the same record**: a press on a record opens it in the docked Drawer (`layout="docked"`, part of the app shell, beside any chat), whose header opens the full page; one definition draws both. A record opened from inside the panel joins a trail at the start of the header's row of buttons (Drawer's `breadcrumb`, kept by `useTrail`), a crumb steps back, the way carries on to the record's full page, and a press on the rail starts again; a panel has no previous and next. design.md's Drawer spec owns it, with Fernwork Studio as the reference.
- **A closed panel costs nothing**: a surface a person has to ask for (a chat panel, an editor behind a menu, a drawing inside a menu) loads through `deferComponent` in `src/behaviors/deferComponent.ts`, preloaded as soon as the page is interactive (the first idle moment after it mounts, with a short deadline) and from its opener's hover and focus, never as a static import of the page. It is a trade to measure first: the cost moves to the surface's first open, so it suits a heavy surface few visits open, not a light one expected to answer at once. A performance pattern found by measuring is codified the same way every time: a rule in design.md's Performance section, a shared primitive, and a check, through the `perf-audit` skill.
- **A hidden scrollbar hides only its own** (`scripts/validate-scrollbars.mjs`).
- **A `:has()` on an ancestor names the element it styles**: `.row:has(…) > :where(td, th)`, never `> *`, or Chrome restyles the whole page on every DOM change (`scripts/validate-has-subjects.mjs`; design.md's Performance section owns it). **A measuring effect is keyed on its list's content** through `useStableList` (`src/behaviors/useStableList.ts`), never on an array a caller may rebuild each render.
- **File-format colours are fixed, not themed**: the `--color-file-*` roles only fill an attachment's type mark.
- **Tables are one family, drawn from one set of tokens** (`--color-table-*`). On a doc page, use `Table` with `bordered` or markdown through `MarkdownTable`, never new table CSS (`scripts/validate-table-styles.mjs`).

---

## Key Files

| File | Purpose |
|---|---|
| [`src/tokens/tokens-primitives.css`](src/tokens/tokens-primitives.css) | Raw hex/px values |
| [`src/tokens/tokens-light.css`](src/tokens/tokens-light.css) | Semantic token definitions (light) |
| [`src/tokens/tokens-dark.css`](src/tokens/tokens-dark.css) | Semantic token overrides (dark) |
| [`src/tokens/tokens-typography.css`](src/tokens/tokens-typography.css) | Font size, weight and line-height scale |
| [`src/tokens/tokens-motion.css`](src/tokens/tokens-motion.css) | Duration and easing tokens, reduced-motion guard |
| [`src/components/Button/Button.tsx`](src/components/Button/Button.tsx) | Reference implementation for a component |
| [`src/components/Button/Button.stories.ts`](src/components/Button/Button.stories.ts) | Reference for story structure |
| [`website/src/app/components/button/page.tsx`](website/src/app/components/button/page.tsx) | Reference for a website showcase page (its article is `ButtonDocs.tsx` beside it) |
| [`website/src/config/navigation.ts`](website/src/config/navigation.ts) | Nav links: update when adding pages |
| [`.storybook/main.ts`](.storybook/main.ts) | Storybook config: addons, stories glob, docgen settings |

---

## Known Gaps

- **Figma parity**: the Rift DS kit (`FIGMA_FILE_URL` in `scripts/brand.mjs`) has a frame for each component drawn so far (optional, never a build gate), and a docs page with one links it from `website/src/data/figma-nodes.json` through PageLinks, all behind `SHOW_FIGMA_LINKS` in `website/src/config/social.ts`. Code Connect is unavailable on the Figma plan, and nothing pushes the DTCG files under `website/public/schema/tokens/` into the file, so keeping the kit in step with the code, and a rebuilt frame's node id in the map, is manual, run through the `figma-parity` and `figma-tokens` skills (and `new-figma-template` for screens). `/docs/figma` is the public account of the kit and these limits, and `KIT_THEMES` in `website/src/app/docs/figma/page.tsx` is the one home of which themes are modes of its Theme collection, so a theme added to or dropped from the kit is a row there.
- **Visual regression**: Chromatic runs dispatch-only, but this repo has no Chromatic project yet (the `first-deploy` skill owns that step). axe catches roughly a third of WCAG issues, so keyboard behaviour outside the overlay stories and the keyboard contract's patterns, and meaningful alt text, still need human review.
