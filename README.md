<!-- banner:start -->
<a href="https://rift-ds.com"><img src="https://raw.githubusercontent.com/robritacca-dotcom/rift-ds/main/.github/readme-banner.jpg" alt="Rift DS, the open-source, AI-native design system" width="100%"></a>
<!-- banner:end -->

# Rift DS

<!-- npm-badge:start -->
[![npm](https://img.shields.io/npm/v/rift-ds?logo=npm&color=CB3837)](https://www.npmjs.com/package/rift-ds)
<!-- npm-badge:end -->
[![license: MIT](https://img.shields.io/badge/license-MIT-4c1)](LICENSE)

The open-source, AI-native design system for React, built for AI products and coding agents: components on a three-tier token architecture, complete theme presets that restyle everything with one attribute, and machine surfaces (an MCP endpoint, per-component contracts as markdown and JSON schema, the tokens as DTCG files, installable agent skills) so your coding agent knows the library as well as you do.

## Why Rift DS

- **<!-- component-count -->206<!-- /component-count --> components.** Buttons, forms and tables through to charts, navigation and overlays, each typed and documented with live examples. Every one forwards a ref and your own attributes to its element, state you can own works controlled or uncontrolled (a modal opens when your app says so, by design), and every word a component writes has a prop you can localise. The build checks the first two on every component, and the words wherever they sit in markup. React and React DOM are the only required peer dependencies.
- **A matching <!-- figma-kit-link -->[Figma kit](https://www.figma.com/community/file/1701820123445795117)<!-- /figma-kit-link -->.** Every component has a page in it, with a sticker sheet of its states, built on variables named after the same tokens. Duplicate it from the Figma Community to design with the same system.
- **A full AI layer for your app.** Declare a feature once, and people, your app's own assistant and outside agents over MCP can all use it. Each action has its own permission, shows what it will change, is written to an activity log and can be undone unless you declare it final. One command scaffolds a working app. The [demo](https://rift-ds.com/demo) is built on the same layer, and the chat widget and its parts (composer, streaming thread, tool calls, reasoning) work on their own too.
- **Starting pages you own.** Blocks, from sign in to dashboard, are copied into your app as source with one command.
- **Fully themeable.** The shipped themes are complete looks to start from, each in light and dark. One `data-brand` attribute applies a theme, and a few CSS overrides make your own.
- **Ready for coding agents.** One command installs the agent skills, and a public MCP endpoint serves every component's props, so your agent builds with the library as it actually is. No key, no account.
- **Free, consumed your way.** MIT, with no pro tier. Install the npm package, pull single components as source through the shadcn CLI, or clone the repo.

## Documentation

Everything deep lives on the docs site: **[rift-ds.com](https://rift-ds.com/)**, with live examples, foundations, blocks, the playground, and the **[get-started guide](https://rift-ds.com/docs/get-started)**. **[Storybook](https://storybook.rift-ds.com/?path=/docs/rift-ds--docs)** is the interactive component explorer. What is tested and what is yours to adapt is under [What's supported](https://rift-ds.com/docs/get-started#support). What changed in each version, and anything you need to do when you upgrade, is in the **[release notes](https://rift-ds.com/releases)**, also published as [GitHub releases](https://github.com/robritacca-dotcom/rift-ds/releases).

## Install

Open your coding agent in the folder your app belongs in, an empty one included, and give it this line:

```text
Run "curl -s https://rift-ds.com/AGENTS.md", read all of it, then set up rift-ds in this folder by following it.
```

It builds a running app, tells you the address to open, and leaves the skills and rules its later sessions need. Say in the same message what the app is for, and whether you want a website or an app with no assistant; otherwise you get [an app with an assistant](#an-app-with-an-assistant). If your agent cannot run commands, paste the text of [AGENTS.md](https://rift-ds.com/AGENTS.md) instead.

To do it by hand, in a Next.js app router project (a fresh `create-next-app` included), three commands give you a first page:

```bash
npm install rift-ds react-markdown remark-gfm
npx rift-ds init app
npx rift-ds init block dashboard
```

Then run `npm run dev` and open `/`. The two packages beside `rift-ds` draw the assistant's replies on the dashboard; a block says what it needs when you add it. `init app` adds a root wrapper that routes every link through Next's `Link`, the script that applies the visitor's colour mode before first paint, and the base theme's font, and writes the root layout that uses them in place of `create-next-app`'s. If you have changed your layout, it leaves yours alone and prints the one to use. `init block dashboard` adds a dashboard inside an app shell (the sidebar, the top bar and the page header), laid out for a desktop and a phone; the other blocks are on the [blocks page](https://rift-ds.com/blocks). Neither overwrites a file you wrote, and the files are yours to change. For an app with an assistant, use [that start](#an-app-with-an-assistant) instead: it has a frame of its own.

In any other React app, import the token stylesheet and the base sheet once, then use components:

```tsx
import 'rift-ds/tokens/tokens.css';
import 'rift-ds/tokens/base.css'; // the reset and page every component is tuned against
import { Button, Card, Badge } from 'rift-ds';
```

React 19+ is a peer dependency. The package's own runtime dependencies, TanStack Table and TanStack Virtual (the headless engine under `DataTable` and the windowing behind its long tables), install with it. The package is ESM-only and resolved via `exports` subpaths: use a bundler that handles CSS and font imports from `node_modules` (Vite, Next.js, webpack) and set TypeScript's `moduleResolution` to `"bundler"` or `"nodenext"`. The Recharts-backed charts live behind `rift-ds/charts`, so the optional `recharts` peer dependency is only needed if you use them. The chat widget's subpaths bring their own optional peers (`react-markdown` and `remark-gfm` for the panel, `@anthropic-ai/sdk` for the server handlers, `@upstash/ratelimit` and `@upstash/redis` for the guardrails), needed only if you use them. Code highlighting is the same: `rift-ds/code/highlight` needs the optional `shiki` peer, while `rift-ds/code`'s `packageManagerTabs` needs nothing. Rendering markdown? `rift-ds/markdown` gives your renderer the two elements `Prose` cannot draw alone (a fenced block as `CodeBlock`, a table you can scroll from the keyboard) and needs no peer. Prefer owning the source? Pull single components through the shadcn CLI (`npx shadcn@latest add https://rift-ds.com/r/button.json`, with details in the [get-started guide](https://rift-ds.com/docs/get-started)), or clone this repo and build on it directly; all of it is MIT.

## The chat widget

The whole AI chat ships as one widget: the panel with its docked, overlay and takeover forms, the streaming engine, the threads, the rich cards, and the server handlers that call the model. One command scaffolds it into a Next.js app, and a scripted mode runs it with no key, so you see it working before you wire a model. The model is Anthropic's Claude, on your own key; other providers are not supported yet.

```bash
npx rift-ds init chat
```

To let the chat change records too, start with [an app with an assistant](#an-app-with-an-assistant) instead.

The panel alone, with no route behind it, is three imports:

```tsx
import 'rift-ds/chat/chat.css';
import { ChatProvider, ChatLauncher } from 'rift-ds/chat';
import { createDemoTransport, DEMO_RENDERERS } from 'rift-ds/chat/demo';

<ChatProvider transport={createDemoTransport()} renderers={DEMO_RENDERERS}>
  <ChatLauncher label="Ask" />
</ChatProvider>
```

Swap the scripted transport for `createFetchTransport('/api/chat')` and the panel talks to your route. Every prop it takes is on [its component page](https://rift-ds.com/components/ai-chat), and the ways to add it, with the protocol and the server options, are on [Agents](https://rift-ds.com/docs/agents).

## An app with an assistant

Say what a feature holds and what can be done to it, and the rest comes with it: its page, the chat's context and actions, an MCP endpoint for outside agents, a permission for each action, and a log of every change with its undo.

```bash
npm install rift-ds react-markdown remark-gfm @anthropic-ai/sdk @upstash/ratelimit @upstash/redis
npx rift-ds init app --ai
npm run dev
```

The app opens at `/`, and takes the place of `init app` and `init block`. It runs with no key and no database, on sample records and a scripted chat; `npx rift-ds init feature orders` adds a feature of your own. To let Claude or another agent use it, open Permissions in the app and press Connect an agent. `npm start` and a deployed app show nobody the records until you add your sign-in in `server/app.ts`. A real model is optional: the chat works with Anthropic's Claude on your own key, and other providers are not supported yet. Once it is on, the chat answers anyone who can open the app, so before you put it online you can add your sign-in to the routes in `app/api/chat/` and turn on the usage limits (`.env.chat.example` lists their variables). Each action is Blocked, Ask first or Always allow: the ones that matter wait for a yes, every change is shown with a way to undo it, and each agent they connect has permissions of its own. All of it is `rift-ds/app`, and all of it is optional: the components and the chat work without it. [Agents](https://rift-ds.com/docs/agents) has the rest.

## Set up your agent

The line under [Install](#install) does all of this for you. In a project that already has the package, `init` installs the generated agent skills in `.claude/skills/`, and leaves the same rules as `AGENTS.md` for agents that read that file, unless you have one. The skills cover the library's rules, moving existing screens onto the tokens and components, auditing styles against them, and writing a shader scene of your own.

```bash
npx rift-ds init
```

The MCP endpoint serves the component catalogue, per-component prop APIs, the token registry with its values resolved per theme, install setup, and docs search to any client. No key, no account, no model calls: every documentation tool reads only published, generated data, built from the same JSDoc that produces the shipped `.d.ts`, so an agent reads the exact contract npm ships.

```bash
npx rift-ds init mcp
```

That adds the endpoint to the project's `.mcp.json` (and to `.cursor/mcp.json` or `.vscode/mcp.json` when the project has that folder), so every session opened in it has the tools. This is the library's documentation, not the server of an app you build. Any other client takes `https://rift-ds.com/api/mcp` as an HTTP server.

Every component's prop contract is also plain markdown (append `.md` to its docs URL) and a JSON schema at `/schema/components/<slug>.json`, the tokens are published in the DTCG format and as `rift-ds/tokens/values` ([schemas](https://rift-ds.com/docs/schemas)), and [llms.txt](https://rift-ds.com/llms.txt) indexes every machine surface. A theme made in the [playground](https://rift-ds.com/playground) exports as one AGENTS.md that carries the setup, your theme in words and its CSS, so the agent can read the look as well as the code. Then just ask: "Build a settings page with Rift components."

## Theming

Theming is CSS custom properties; there is no configuration API and no theme provider (one required exception: wrap your tree in `ToastProvider` if, and only if, you use the toast queue via `useToast`). Two providers are optional: `LinkProvider` hands every component your router's link, and `LocaleProvider` sets the locale numbers, dates and calendars are written in (`en-US` without it, never the browser's). Key bindings go through `useShortcut` from `rift-ds/behaviors/shortcuts`, the listener the components use, so a shortcut stays out of text fields and open overlays. For a right-to-left language, set `dir="rtl"` on `<html>`: every component lays itself out from it. Complete looks ship as generated stylesheets: import the aggregate once and one attribute rethemes everything, light and dark, typefaces included (each preset self-hosts its faces).

```tsx
import 'rift-ds/tokens/presets/presets.css';

<html data-brand="terminal">
```

- **Dark mode**: `data-theme="dark"` on the root element; light is the default.
- **Theme names**: a preset's id is its `data-brand` value and stylesheet name, and a theme shown under another name answers to that name in lowercase too (Signal, id `plum`, also applies as `data-brand="signal"` and `tokens/presets/signal.css`). `SHIPPED_THEMES` from `rift-ds/tokens/values` lists every theme with its name and attribute, and `shippedThemeOptions()` hands ThemePicker the same list with each theme's swatch, corner and faces. To apply a stored theme before first paint, pass `colorModeScript({ brandStorageKey })` the key you keep it under.
- **Page colours**: the token stylesheet defines custom properties and styles no element, so paint the page once: set `background: var(--color-bg-page-primary)`, `color: var(--color-text-primary)` and `font-family: var(--font-family-primary)` on `body`. Without it a dark theme lands as dark components on a white page. `rift-ds/tokens/base.css`, imported after the tokens, does exactly that along with the reset the components are tuned against, so an app that imports it has nothing to paint.
- **Your own brand**: every semantic token chains to a primitive, so overriding one primitive re-themes everything built on it. The [playground](https://rift-ds.com/playground) restyles the system live and copies out a complete, paste-ready override.
- **One part of a shipped theme**: the token and theme stylesheets sit in cascade layers (`rift.tokens`, then `rift.preset`), so any rule of your own outranks them whatever its selector. A plain `:root { --font-family-primary: … }` keeps a preset's colours with your face, in light and dark alike. To set a default that a preset still replaces, declare it inside `@layer rift.tokens { … }`.
- **Overriding component styles**: component styles sit in a third layer, `rift.components`, after the two token layers, so your own CSS outside a layer always beats them, whatever its selector and in whatever order your bundler loads the sheets. `className` is the supported hook: `.my-table { … }` on `<Table className="my-table" />` holds in development and production alike. That reaches your resets too: a bare `* { margin: 0 }` would strip the components' spacing, so put a reset inside `@layer rift.tokens { … }`, or import `tokens/base.css`, which is already there.
- **Fonts**: the base theme bundles no text face, and the whole scale chains to `--font-family-primary` (split heading and body faces via `--font-family-heading` and `--font-family-body`); point them at any font you load. Only the preset stylesheets carry faces, each self-hosting its own, and only the presets you import pull them in.
- **Icons**: a Material Symbols Rounded variable font is bundled and components import it themselves, with every Google axis exposed as a custom property. Every icon prop also takes your own element, so any icon set drops in.

## Components

<!-- component-count -->206<!-- /component-count --> components, including a chat set for AI products (Chat thread, Composer, Tool call, Reasoning, Thread panel) and Shader field, a WebGL2 ambient background whose light sources read your colour tokens at runtime, so it re-themes with everything else. Details and live examples are on the [docs site](https://rift-ds.com/components).

<details>
<summary>The full list</summary>

<!-- component-list:start -->
Accordion · Action bar · Action card · Action readout · Agent plan · Agent rail · Agent status · AI button · Alert · Alert dialog · Anchor nav · Animated number · App layout · App sidebar · App toolbar · Area chart · Artifact card · Artifact panel · Attachment drop zone · Attachment group · Attachment tile · Attachment viewer · Avatar · Avatar group · Back to top · Badge · Banner · Bar chart · Bento tile · Bento tile art · Board · Bottom nav · Breadcrumb · Button · Button group · Card · Card stack · Carousel · Chat header · Chat marker · Chat message · Chat thread · Checkbox · Checklist · Chip · Code block · Code diff · Colour picker · Combo chart · Combobox · Command palette · Command palette trigger · Composer · Contact card · Context menu · Contribution graph · Copy button · Currency input · Data table · Date input · Date picker · Date range picker · Deadline · Decision row · Description list · Dialog · Divider · Document chip (Deprecated) · Document viewer · Drawer · Drill menu · Dropdown · Dropdown menu · Empty state · Entity card · Entity switcher · Error summary · Event calendar (Deprecated) · Field · Figure · File input · File row · Filter bar · Form section · Funnel chart · Gantt chart · Gauge · Globe · Grid · Heading · Hover card · Icon · Icon button · Image compare · Input · Inspector colour picker · Inspector dropdown · Inspector input · Inspector section · Inspector segments · Inspector slider · Inspector toggle switch · Instructions · Interrupt card · Kbd · Legend tile · Lightbox · Line chart · Link · Link list · List · Map callout · Map legend · Masked input · Mega menu · Mention · Menu bar · Message actions · Message card · Meter · Model picker · Notification centre · Number input · Org chart · Page backdrop · Page header · Pagination · Panel · Payment card · Pie chart · Pin input · Pixel avatar · Popover · Progress bar · Progressive blur · Prompt suggestions · Prose · Question card · Quote · Radar chart · Radial chart · Radio button · Rating · Reasoning · Resource timeline (Deprecated) · Rich dropdown · Scatter chart · Schedule agenda · Schedule event form · Schedule event panel · Schedule month · Schedule time grid · Schedule timeline · Schedule toolbar · Schedule year · Scheduler · Section title · Segmented control · Selection card · Shader field · Shader scene · Side nav · Signature pad · Site footer · Site header · Site layout · Skeleton · Slider · Source chip · Source trail · Sparkline · Spinner · Split button · Split pane · Stack · Stacked bar chart · Stat · Status dot · Stepper · Streaming text · Sub-nav panel · Swatch · Table · Table toolbar · Tabs · Tag input · Text · Textarea · Theme picker · Theme toggle · Thread history · Thread panel · Thread tabs · Time picker · Timeline · Toast · Toggle group · Toggle switch · Tool call · Toolbar · Tooltip · Top app bar · Tree view · Treemap · Usage card · Waveform · Widget · Wizard · World map
<!-- component-list:end -->

</details>

## Tech

- **React 19 + TypeScript**: component library
- **Vite 7**: dev server and library build
- **Next.js 16**: the documentation site
- **Storybook 10**: component explorer
- **Vitest + Playwright + axe**: every Storybook story runs as a render test in headless Chromium, with an accessibility audit on each, and the pure helpers have unit tests in Node
- **TanStack Table + TanStack Virtual**: the headless engine and the windowing under `DataTable`, the package's runtime dependencies
- **CSS custom properties**: all theming via semantic tokens, no CSS-in-JS

The [overview](https://rift-ds.com/overview) shows the generate-and-validate pipeline behind the docs.

## Running locally

```bash
npm install                         # once, at the root (the website is an npm workspace)
npm run storybook                   # component explorer at http://localhost:6006
npm run dev --workspace website     # docs site at http://localhost:3000
npm run verify                      # the full local quality gate, mirroring CI
```

## Author

<!-- author:start -->
Designed and built by [Robert Ritacca](https://robertritacca.com).
<!-- author:end -->

## License

The package is MIT: the components, the tokens, the chat widget, the command-line tool and everything else published to npm as `rift-ds`, with the scripts that build them. Use it in anything. See [`LICENSE`](LICENSE) for the full terms.

The website is not. Its code, pages, writing and design are all rights reserved, apart from the files it publishes for use with the package, which are MIT too. See [`website/LICENSE`](website/LICENSE).

The Rift DS name, the logo, the mark and the brand's other assets are not licensed under either. A fork or a product built on the package needs its own name and logo. See [`TRADEMARKS.md`](TRADEMARKS.md).
