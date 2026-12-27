---
name: rift-design-system
description: Build React UI with rift-ds. Use when installing the package, composing its components, theming with its design tokens, or reading a component's exact prop contract.
---

# Using rift-ds

Generated from the library's registries at version 1.69.0, alongside every deploy of https://rift-ds.com. The library is 209 React components across 14 categories, themed by 337 semantic design tokens, published to npm. Designed and built by Robert Ritacca (https://robertritacca.com), MIT licensed.

## Install

```bash
npm install rift-ds
```

Import the token stylesheet once, then components from the barrel or by deep subpath:

```tsx
import 'rift-ds/tokens/tokens.css';
import 'rift-ds/tokens/base.css'; // the reset and page the components are tuned against
import { Button } from 'rift-ds';
import { Input } from 'rift-ds/components/Input/Input';
```

In a Next.js app router project, `npx rift-ds init app` scaffolds the root wrapper (`LinkProvider` with Next's `Link`), the colour-mode script and the base theme's font, and writes the root layout that uses them in place of create-next-app's own (a layout someone has changed is left alone, and the one to use is printed); then `npx rift-ds init block dashboard` adds a first page, and `npx rift-ds init mcp` connects the MCP endpoint for the project. Start a new screen from a block (`npx rift-ds init block` lists them) rather than from a blank file.

The package is ESM-only, resolved via exports subpaths: use a bundler that handles CSS and font imports from node_modules (Vite, Next.js, webpack) and set TypeScript's `moduleResolution` to `"bundler"` (or `"nodenext"`). Components are provider-free with one exception: wrap the tree in `ToastProvider` if (and only if) the toast queue is used via `useToast`, which throws without one; `useOptionalToast`, from the same module, returns null instead, for a component that may render outside the provider. One more is optional: in a routed app, `LinkProvider` from `rift-ds/behaviors/LinkProvider` hands every client-rendered component your router's link, so its links navigate without a reload (in Next.js, mount it from a `'use client'` file, since the root layout is a Server Component); a component rendered on the server takes `linkComponent` on the instance instead. Another is optional too: `LocaleProvider` from `rift-ds/behaviors/LocaleProvider` sets the locale every client-rendered component writes numbers, dates and calendars in (without it, `en-US`, never the browser's), and a component rendered on the server takes `locale` on the instance instead. The locale formats; it never translates, because every word a component writes is a prop of its own. Key bindings go through `useShortcut` from `rift-ds/behaviors/shortcuts`, the listener the components use, never a document keydown listener. For a right-to-left language set `dir="rtl"` on `<html>` and every component mirrors itself; use `start`/`end` rather than `left`/`right` where a prop offers both.

## Before the first screen

A screen that only follows the rules reads as a component demo. These four choices make it read as a product, and they come before the first page:

1. **Pick a shipped theme.** The base theme, Tide, is a neutral starting point, not a look; it needs no stylesheet and no `data-brand`. Choose the shipped theme that fits the product, each given here with its id: Smoke (`mono`); and, contrast not guaranteed, Blueprint (`contrast`), Bubblegum (`pink`), Ember (`warm`), Forest (`forest`), Getaway (`coral`), Marquee (`marquee`), Signal (`plum`), Terminal (`terminal`), Velvet (`violet`), Volt (`gold`) and Zest (`zest`). A theme also answers to its name in lower case (Blueprint applies as `contrast` or `blueprint`), as an attribute and as a stylesheet. Import its stylesheet once, `rift-ds/tokens/presets/<id>.css` after `tokens.css`, and set `data-brand="<id>"` on `<html>`. Compare them in the playground at https://rift-ds.com/playground.
2. **Start from a shell.** Every app screen sits inside the one shell the project has: `AppFrame` when `init app --ai` wrote it, the `AppShell` the app shell and dashboard blocks write when it did not, or a shell of your own on `AppSidebar` or `AppLayout`. The top bar carries search, the account and the app-wide actions; the page column carries only that page. Never stack the app's controls at the top of the content.
3. **Build a few screens, fully.** The first cut is three to five screens, each worked through: real states, real tables, totals that add up from the records beneath them. Leave the rest of the product out of the nav until it is built. A page that is a title and two numbers reads as unfinished, and a whole sitemap of them reads as a wireframe.
4. **Lay out the page in CSS of your own.** `Stack` and `Grid` handle simple flow. A product screen needs more: a side rail, columns of different widths, a bar docked to the bottom, a sticky header. Write those in a CSS module beside the page, with a token for every value. The rule against restyling covers the library's components, never your page's layout.

## Dark mode

Set `data-theme="dark"` on the root element. Every semantic colour token has a light and a dark value; components never query `prefers-color-scheme` themselves.

The token stylesheet defines custom properties and styles no element, so paint the page yourself or a dark theme renders dark components on a white page: set `background: var(--color-bg-page-primary)`, `color: var(--color-text-primary)` and `font-family: var(--font-family-primary)` on `body`. `rift-ds/tokens/base.css`, imported after the tokens, does that for you, so an app that imports it (as `init app` sets up) paints nothing itself.

## Theming

Components read semantic tokens (`--color-*`, `--radius-*`, `--font-*`, `--motion-*`, ...), and every semantic colour token references a `--primitive-*` value. Re-theme by overriding primitives: one override cascades through both themes at once. A shipped theme (`data-brand`) is a starting point, never a locked set: the token and theme stylesheets sit in cascade layers (`rift.tokens`, then `rift.preset`), so a plain `:root` rule of your own outranks them whatever its selector, and overriding one token (the face, say) keeps the rest of the theme in light and dark alike. Never hardcode a colour beside the components; override the token it should come from. references/tokens.md lists every semantic token with the value it resolves to in light and dark; the live reference is at https://rift-ds.com/foundations, and the MCP endpoint's `list_tokens` tool serves the registry. Never write a token name from memory: look it up there, or read the names from `tokenRegistry` in `rift-ds/tokens/registry`, since a misspelt `var()` resolves to nothing and fails silently. For the resolved values of every theme in code, read `rift-ds/tokens/values`; the same values are served as DTCG files under `https://rift-ds.com/schema/tokens/`.

## Charts

Components that import recharts ship from `rift-ds/charts` and need the optional recharts peer dependency. Everything in the main barrel needs no optional peer: its two runtime dependencies, TanStack Table and TanStack Virtual under DataTable, install with the package.

## Fonts

The primary typeface is not bundled: set `--font-family-primary` to your own (the system is designed around Nunito Sans). A plain `:root` rule also replaces a shipped theme's face; to give the base theme a face that the shipped themes still replace with their own, declare it inside `@layer rift.tokens { :root { … } }`. The Material Symbols icon font ships inside the package, and any component import loads it.

## The chat widget

The whole AI chat, as a panel or as the page itself: streaming replies, history, cards and questions in a reply, and the server handlers, set up with props. It is the package's one widget, separate from the components: `ChatWidget`, `ChatProvider` and `ChatLauncher` over a `useChat` engine, with the server half as web-standard request handlers. Scaffold it into a Next.js app router project with one command, which writes the three routes, the mount and an env example and never overwrites a file. The routes work with Anthropic's Claude on your own key; other providers are not supported yet.

```bash
npx rift-ds init chat
```

For a chat that acts in an app with records, start from the next section instead. Add `--actions` to wire one by hand, a chat that proposes changes the reader confirms: the same files with a propose-and-confirm example in place of the plain route and mount, the actions defined once for the page and the route, the tool that proposes them on an ActionCard, the card that confirms them and the record each reply opens with. The route still writes nothing.

Its subpaths, each with the optional peers it needs:

- `rift-ds/chat`: The widget, the provider, the launcher and the engine under them, with the provider that makes it follow what the reader ticks, highlights and opens, and the hooks that write starters for what they picked. Peers: react-markdown, remark-gfm.
- `rift-ds/chat/server`: The streaming chat handler, with an opt-in tool for asking the visitor questions, the cards a reply opens with, the page actions a tool returns, its follow-ups, starters and feedback siblings, the checks for what a reader points at, the pages and controls a chat with no app behind it can open and set, and web search over the open web or only the sources you name, for any web-standard route. Peers: @anthropic-ai/sdk.
- `rift-ds/chat/actions`: The action definitions a page and its route share, their dry run alone or in a sequence, the mark that says a change was confirmed on its card, and the declared shape of a page's context, and the one decision of what an assistant may do: its permissions, whether to refuse, ask, confirm or make it at once, and the activity log's line. It has no dependencies.
- `rift-ds/chat/upstash`: Rate limits, a daily budget and the exchange log over Upstash Redis, as the handlers' guardrails. Peers: @upstash/ratelimit, @upstash/redis.
- `rift-ds/chat/demo`: A scripted conversation with rich cards and fixtures, for a preview that needs no key. Peers: recharts.
- `rift-ds/chat/charts`: The drawing of the charts an app's assistant makes, as renderers for the provider, and the chart card for a host that adds to its foot. Peers: recharts.
- `rift-ds/chat/chat.css`: The widget's stylesheet.

Every prop is documented at https://rift-ds.com/components/ai-chat (the contract as markdown at https://rift-ds.com/components/ai-chat.md, and through the MCP `get_component` tool by the name `ChatWidget`); how to add it, the protocol and the server options are at https://rift-ds.com/docs/agents. A scripted transport (`scriptChat()`, and the ready-made story in `rift-ds/chat/demo`) runs the widget with no model, route or key, for previews and tests.

## An app with an assistant

When the app has records and things to do to them, declare them once and wire nothing. In a Next.js app router project:

```bash
npx rift-ds init app --ai        # a working app: chat, MCP, permissions, activity log, pages
npm install react-markdown remark-gfm @anthropic-ai/sdk @upstash/ratelimit @upstash/redis
npx rift-ds init feature orders  # one feature, in all of them
```

It is a whole app with a frame of its own (`AppFrame`), so it takes the place of plain `init app` and of a block's `AppShell`: use one or the other. Its Products feature is a sample to copy, then take out.

A feature is one file, `features/<name>.ts`: `defineEntity` (its words, its fields), then `defineFeature` with `records` and `actions` (`rift-ds/app`). `defineApp` in `features/index.ts` lists the features and, in `pages`, every page that is not a feature's own; a kind of record with a place of its own says where in `defineEntity`'s `page`. A page left out is one the assistant cannot open, so a new route gets a row. From that alone each action has a permission (starting on Ask first when its `impact` is `high` or not given, on Always allow when it is less: Ask first shows each change to confirm, Always allow makes it at once), the chat finds the records, proposes the actions, opens any page or record and sets any control on screen (the shell's and the tables' register themselves under `AppControlsProvider`; one you draw registers with `useAppControl`), an outside agent does the same over MCP, the cards show what moves from → to, and every change and undo is in the log. To change what the app can do, edit the feature: never add a chat tool, a permission row, a card or a log line by hand.

- An action is `records.action({ id, label, description, done, icon, impact, params, skip, apply })`. `impact` (`none`, `low`, `medium` or `high`) is the most harm it can do: `high`, or none given, starts on Ask first, the rest on Always allow, and one that cannot be undone must be `high`. `create` makes a record instead, `find` picks the records when none are named, `also` (with `reads`) changes other kinds in the same change, `uses` names an action whose work it also does, and `undo: { irreversible: 'why' }` is for one that cannot be taken back. Write `description` for a model choosing between actions.
- Permissions are per connection: the app's own assistant (named by `defineApp`'s `assistant`) and each connected agent has its own, and a new one starts from each action's `impact`.
- A page reads records with `useAppRecords(kind)` and runs an action with `<AppActionButton action records label />`, both from `rift-ds/app/client`. Never write to the data from a page another way, or the change has no undo and no line in the log.
- `server/app.ts` is the one place that joins the app to a real one: `person` (the session), `data` (`read` and `write`), `store`, and `handlers` for an action your own code must make. Never trust a person, a permission or a confirmation from the request body.

The rules such an app keeps, and how to check them, are the `rift-agent-ready` skill. Read it before adding a page, a control or an action.

All of it is optional: the components, the chat widget over your own transport, and `createChatHandler` with your own tools each work without it. https://rift-ds.com/docs/agents has the guide.

## Timings in JavaScript

Timer-driven timings (hover delays, toast auto-dismiss, the streaming reveal's pacing) are exported as constants from `rift-ds/tokens/motion`. Import the constant rather than writing a literal millisecond value.

## Money, durations and dates

Money is a decimal string, never a float. Parse, add and write it with `rift-ds/format` (`parseDecimal`, `addDecimal`, `formatMoney`), which also writes durations and relative dates (`formatDuration`, `formatRelative`) and imports no React.

## Breakpoints

The widths the library's layouts switch at are exported from `rift-ds/tokens/breakpoints`, each the last width of the narrower side. In JavaScript, build a query with `mediaBelow(BREAKPOINT_MOBILE_PX)` or `mediaAbove(...)` rather than writing the string. In CSS, a media query cannot read a variable, so write the number from that module, and match the library's steps where your layout meets its components.

## The catalog

references/components.md lists every component with its import line and description. The categories:

- Actions (11): Buttons, button groups, and toggles for triggering actions and switching modes.
- AI (36): Chat, agent, and model surfaces for building AI products, from the composer to the reasoning trace and the diff an agent proposes.
- Charts (16): Data visualisation components for plotting series and activity over time.
- Data display (45): Cards, tables, lists, and badges for presenting structured content.
- Deprecated (3): Superseded components kept working for existing consumers. Each page names what replaces it, so new work starts there.
- Effects (4): Ambient and decorative surfaces that sit behind or around the interface.
- Feedback (11): Alerts, toasts, progress, and empty states that tell people what is happening.
- Forms (27): Inputs, pickers, and selection controls for collecting and editing values.
- Inspector (7): One-row controls for tool panels and settings rails, each carrying its name inside the control and sized to match Button.
- Layout (14): Page scaffolding: app shells, sidebars, dividers, and section headings.
- Maps (4): Geographic surfaces for showing where things are and what connects them: a globe, a flat world map, and the callout and key that explain them.
- Navigation (16): Top bars, breadcrumbs, tabs, steppers, and pagination for moving through a product.
- Overlays (10): Dialogs, drawers, menus, and tooltips that float above the page.
- Typography (5): Headings, running text, links, and lists, each drawn from a tier of the type scale.

## Exact prop contracts

Do not guess props. These sources carry the same contract, generated from the JSDoc that ships in the package. The markdown, the schema and the MCP tool also carry the keys each component is tested against, and the markdown and schema its gzipped size:

- The `.d.ts` files in `node_modules/rift-ds` once installed.
- `https://rift-ds.com/components/<slug>.md`: one markdown contract per component, next to its live docs page.
- `https://rift-ds.com/schema/components/<slug>.json`: the same contract as JSON, indexed at `https://rift-ds.com/schema/components.json`.
- The MCP endpoint at `https://rift-ds.com/api/mcp`: the `get_component` tool returns the full contract for one component.

## Related skills

The other skills `npx rift-ds init` installs beside this one read this skill's references:

- `rift-apply-theme`: Restyles existing screens onto the tokens and components.
- `rift-style-audit`: Audits a project's styles for hardcoded values that should be tokens.
- `rift-shader-scene`: Writes a WebGL shader scene of your own for the Shader scene component.
- `rift-agent-ready`: The rules for an app a person, its assistant and an outside agent can all use, with a check to run.
