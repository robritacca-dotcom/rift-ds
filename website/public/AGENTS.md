# Building with rift-ds

You are building React UI with rift-ds 1.66.1. Follow this file before writing any code with it. It was generated from the library's registries, so every name in it exists.

## Set up, start to finish

When the person asks you to set the project up, or this is the first time you work with rift-ds in it, run the whole of this in order. Every command only adds to the project and is safe to run again, so run them without asking first. When you finish, the project has the package, a working app that opens at `/`, the agent skills, the MCP endpoint and a theme.

**Choose the app first.** There are two, each a whole app with a frame of its own, so take one and never both:

- **With an assistant** (`init app --ai`): the app has records, and people, its own assistant and outside agents all change them. It comes with the chat, an MCP endpoint, a permission for each action, a log with undo and a page for each feature, inside `AppFrame`. It takes the place of plain `init app` and of `init block`. Take this one when the person wants AI in the app or asks for everything rift-ds has.
- **Without one** (`init app`, then `init block`): pages on sample data, inside `AppShell`. Take this one for a site, or an app with no assistant.

If what the person said does not settle it, ask once, in the same message as anything else the steps below have you ask.

### 1. A Next.js project

Skip this in a project that has one. In a folder that holds only this file, or this file and an agent's own folders, `create-next-app .` refuses to run, and its own `AGENTS.md` would replace this one. These commands make the project beside this file and move it up, so this file stays as it is:

```bash
npx create-next-app@latest new-app --yes --no-agents-md
mv new-app/* new-app/.[!.]* .
rmdir new-app
```

`next dev` later adds a short marked block of Next's own notes at the end of this file. Everything above it stays as it is, and the block can stay too.

Then set `name` in `package.json` to the app's own name, in lowercase words joined by hyphens. In a project that is not Next.js, follow Install anywhere else and Setup by hand below in place of steps 2 to 4, and still do the rest.

### 2. The package and the app

With an assistant:

```bash
npm install rift-ds
npx rift-ds init app --ai
npm install react-markdown remark-gfm @anthropic-ai/sdk @upstash/ratelimit @upstash/redis
npx rift-ds init
npx rift-ds init mcp
```

Without one:

```bash
npm install rift-ds
npx rift-ds init app
npx rift-ds init block dashboard
npx rift-ds init
npx rift-ds init mcp
```

- `init app` writes `components/rift/`: the wrapper that routes every link through Next's `Link`, the script that applies the stored colour mode before first paint, and the base theme's font. With `--ai` it also writes the app.
- `init block <name>` copies in a whole starting page, laid out for desktop and phone: `app-shell`, `dashboard`, `analytics`, `list`, `calendar`, `roadmap`, `chat`, `planner`, `notifications`, `settings`, `sign-in`, `sign-in-split`, `landing`, `pricing`, `docs`, `permissions`, `activity` and `shader-scene`. With no name it lists them.
- `init` writes the library's agent skills to `.claude/skills/`, where Claude Code loads them every session. For another agent, `npx skills add robritacca-dotcom/rift-ds` installs the same skills where that agent looks.
- `init mcp` adds https://rift-ds.com/api/mcp, as `rift-ds`, to the project's `.mcp.json` (Claude Code), and to `.cursor/mcp.json` or `.vscode/mcp.json` when the project has that folder. It needs no key. Clients load a server when a session starts, so its tools will not appear in this session; the rules below carry the work until they do.

The files are the project's own from then on. No command overwrites one a person wrote. The page `create-next-app` left at `/` is the one thing replaced, and only while it is untouched, so `/` opens the app. If the project has a page of its own there, it stays, and you link it to the app instead.

### 3. The root layout

`init app` prints the root layout to use. Make `app/layout.tsx` exactly that, then:

- Write the app's own `title` and `description` in its `metadata`, which take the place of "Create Next App". A layout that already has metadata of its own keeps it.
- Drop any `globals.css` import `create-next-app` left there: its body colours and font cover the library's.

### 4. The app's own name and pages

With an assistant, set `name` in `features/index.ts`: the sidebar, the first page and the browser tab read it. Then add the first real feature with `npx rift-ds init feature <name>`, named in the plural, and say in `features/<name>.ts` what each one holds and what can be done to it. Products is a sample, there to read and copy. Once a feature of the app's own is in, take the sample out: its import and its line in `features/index.ts`, `features/products.ts`, and `app/(app)/products/`. If the person has not said what the app holds, leave Products in and tell them it is a sample. Every new page goes under `app/(app)/`, which puts it inside `AppFrame`.

Without one, set `PRODUCT_NAME` in `components/blocks/AppShell.tsx`. `/` shows the first block you added until you write `app/page.tsx` yourself. Start every new screen from a block, or inside `AppShell`, never from a blank file.

### 5. The theme

Ask the person once which shipped theme to wear, recommending the one that fits the product (Before the first screen lists them). Import its stylesheet and set `data-brand` as that section says, and drop the base font lines `init app` printed. If they have no view, keep the base theme and say so.

### 6. Prove it runs

Run the type check (`npx next typegen`, which writes the types of the pages as they are now, then `npx tsc --noEmit`) and start the dev server. Load `/` and the first page at a desktop and a phone width, and fix any error, in the browser's console or the server's, before going on. With an assistant, make one change from the page and one from the chat, and undo both on Activity. All of it runs with no key: the chat plays a script until `.env.local` holds one, and `server/app.ts` is where a real sign-in and database go before it is deployed.

Then tell the person what is in place, one line each: the package and its version, which of the two apps it is, the root layout, the skills and where they are, the MCP configs that gained the endpoint and that it loads in their next session (Claude Code asks once to approve `rift-ds`), the theme, and the pages. Name any step that did not finish, and why. Suggest they commit the MCP config so everyone who opens the project has it.

## Before the first screen

A screen that only follows the rules reads as a component demo. These four choices make it read as a product, and they come before the first page:

1. **Pick a shipped theme.** The base theme, Tide, is a neutral starting point, not a look; it needs no stylesheet and no `data-brand`. Choose the shipped theme that fits the product, each given here with its id: Smoke (`mono`); and, contrast not guaranteed, Blueprint (`contrast`), Bubblegum (`pink`), Ember (`warm`), Forest (`forest`), Getaway (`coral`), Marquee (`marquee`), Signal (`plum`), Terminal (`terminal`), Velvet (`violet`), Volt (`gold`) and Zest (`zest`). A theme also answers to its name in lower case (Blueprint applies as `contrast` or `blueprint`), as an attribute and as a stylesheet. Import its stylesheet once, `rift-ds/tokens/presets/<id>.css` after `tokens.css`, and set `data-brand="<id>"` on `<html>`. Compare them in the playground at https://rift-ds.com/playground.
2. **Start from a shell.** Every app screen sits inside the one shell the project has: `AppFrame` when `init app --ai` wrote it, the `AppShell` the app shell and dashboard blocks write when it did not, or a shell of your own on `AppSidebar` or `AppLayout`. The top bar carries search, the account and the app-wide actions; the page column carries only that page. Never stack the app's controls at the top of the content.
3. **Build a few screens, fully.** The first cut is three to five screens, each worked through: real states, real tables, totals that add up from the records beneath them. Leave the rest of the product out of the nav until it is built. A page that is a title and two numbers reads as unfinished, and a whole sitemap of them reads as a wireframe.
4. **Lay out the page in CSS of your own.** `Stack` and `Grid` handle simple flow. A product screen needs more: a side rail, columns of different widths, a bar docked to the bottom, a sticky header. Write those in a CSS module beside the page, with a token for every value. The rule against restyling covers the library's components, never your page's layout.

## Install anywhere else

```bash
npm install rift-ds
```

- Required peers: `react` ^19.0.0 and `react-dom` ^19.0.0. It brings its own runtime dependencies, `@tanstack/react-table` ^9.3.1 and `@tanstack/react-virtual` ^3.14.15 (the engine and the windowing under `DataTable`), which install with it, so add nothing else for them.
- `recharts` ^3.0.0 is optional. Install it only if you import from `rift-ds/charts`.
- It is ESM-only. Use a bundler that handles CSS and font imports (Vite, Next.js, webpack), with TypeScript's `moduleResolution` set to `"bundler"` or `"nodenext"`.

## Setup by hand

What `init app` does, for an app it does not cover:

```tsx
import 'rift-ds/tokens/tokens.css'; // once, at the app root
import 'rift-ds/tokens/base.css'; // the reset and page the components are tuned against
import { Button } from 'rift-ds';
```

- `base.css` paints the page (`body` on `--color-bg-page-primary`, `--color-text-primary` and `--font-family-primary`) and resets box sizing and margins; without it, components render too padded.
- The base theme's typeface is not bundled. It is designed around Nunito Sans: load that (or your own) and set `--font-family-primary` to it. A shipped theme bundles its own faces, and the icon font always ships. A plain `:root` rule outranks a shipped theme in both modes, which is how to keep a theme and change one part of it; a face that the shipped themes should still replace goes inside `@layer rift.tokens { … }` instead.
- Dark mode is `data-theme="dark"` on `<html>`. `colorModeScript()` from `rift-ds/components/ThemeToggle/colorMode` applies the stored choice before first paint, and `ThemeToggle` changes it. A shipped theme is `data-brand` on `<html>`, with `rift-ds/tokens/presets/presets.css` imported once.
- In a routed app, wrap the tree in `LinkProvider` from `rift-ds/behaviors/LinkProvider` with the router's link, or every component link reloads the page. A component rendered by a Server Component cannot read it, so pass `linkComponent` on that instance instead.
- For an app not in US English, wrap the tree in `LocaleProvider` from `rift-ds/behaviors/LocaleProvider` with its locale, or every number, date and calendar reads as `en-US`. A component rendered by a Server Component cannot read it, so pass `locale` on that instance instead. Translate the words through each component's label props.
- Bind keyboard shortcuts with `useShortcut` from `rift-ds/behaviors/shortcuts` (`mod+k` is Cmd+K on a Mac and Ctrl+K elsewhere), never a document keydown listener: it is the listener the components use, so a binding stays quiet in text fields and never takes Escape from an open overlay. Draw a shortcut with Kbd's `keys` prop, not hand-typed ⌘ glyphs.
- For a right-to-left language set `dir="rtl"` on `<html>` and the components mirror themselves. In your own CSS use logical properties (`margin-inline-start`, not `margin-left`), and pass `start`/`end`, not `left`/`right`, to Drawer's `side`, popup positions and column `align`, unless the side belongs to the screen.
- Wrap the tree in `ToastProvider` only if you call `useToast` (both from the `Toast` module). No other component needs a provider. `useToast` throws when no provider surrounds the caller; where one may be missing (a component shared with a page outside the provider, or a framework pass that renders a page without its root layout), call `useOptionalToast` from the same module, which returns null there, and guard the call: `useOptionalToast()?.toast({ ... })`.
- Money is a decimal string, never a float. Parse, add and write it, and write durations and relative dates, with `rift-ds/format` (`parseDecimal`, `addDecimal`, `formatMoney`, `formatRelative`), which has no React in it.

## An app with an assistant

The app `init app --ai` writes (Set up, start to finish) declares each feature once and wires nothing by hand: one file under `features/` says what a record holds and what can be done to it, and its pages, the chat, the MCP endpoint, a permission for each action and a log of every change follow. `npx rift-ds init feature orders` adds one. To change what the app can do, edit that file: never add a chat tool, a permission or a log line by hand. Both use `rift-ds/app`, which is optional, and https://rift-ds.com/docs/agents is the guide. The rules the app keeps, such as everything on screen being in the assistant's reach, are in https://rift-ds.com/skill/rift-agent-ready/SKILL.md. Read them before you add a page, a control or an action.

## AI chat

For a chat on its own, do not build the UI by hand. `npx rift-ds init chat` scaffolds the package's chat widget into a Next.js app router project: the routes, the mount and an env example. It never overwrites a file, and it ends by printing the optional peers to install and the steps to wire it in. Follow that output. For a chat that proposes changes the reader confirms, add `--actions` and build on the example it writes rather than inventing the flow. Put the pages inside the mount it writes, `<ChatMount>{children}</ChatMount>`: "this" then means the rows the reader ticked in a `DataTable`, the docked `Drawer` they have open or the record a page names with `useReaderRecord`, as well as the text they highlighted, which works either way. In any other framework, use the panel over your own endpoint or the headless engine instead: https://rift-ds.com/docs/agents covers both and the protocol, and every prop is on https://rift-ds.com/components/ai-chat.

## Rules

- Use a library component before building your own, and never restyle one from outside. If it looks wrong, change a token.
- Never write a raw colour, spacing, radius, font value or duration. Use the semantic token for the role, not the nearest value.
- Never write a token name from memory. Check it in the token reference below, or read the names from `tokenRegistry` in `rift-ds/tokens/registry`: a misspelt `var()` resolves to nothing and fails without a sound.
- `--color-action-primary-bg` marks the primary action, focus, and checked or selected state. Never decoration.
- Status colours come from the `--color-status-*` family, such as `--color-status-error-bg`; a status's text token belongs on that status's own fill, and error text on a plain surface takes `--color-text-error`.
- The only shadows are `--shadow-floating`, `--shadow-modal`, `--shadow-shell` and `--shadow-table-pinned`.
- Size an icon by setting `--icon-size` to an `--icon-size-*` step, never `font-size`.
- Never guess a prop. Check it in the `.d.ts` files in `node_modules/rift-ds`, which work offline, or in the component's contract, linked from the catalogue below.

## Check your work

If you have the MCP endpoint below, call its `check_code` tool on each CSS and TSX file you write, and fix what it finds before showing the screen. It checks the token names, raw values, restyling, hand-written controls, prop values and deprecated APIs below, and lists what it cannot judge.

If you do not have it yet, `npx rift-ds init mcp` connects it for the project (step 2 of Set up). It loads in the next session, so until then hold the code to the rules above by reading it. A client that `init mcp` does not configure takes https://rift-ds.com/api/mcp as an HTTP server named `rift-ds` (https://rift-ds.com/docs/get-started#agent-quickstart).

The library ships no checker that runs in the app itself: which rules an app holds itself to is the project's decision. Once the first screen works, offer to write the project a small check script of its own, and agree with the person which of these it covers before writing any. Each is a rule above with the published data that settles it:

- **Token names exist.** Every `var(--…)` in the project's CSS is a name in `tokenRegistry` from `rift-ds/tokens/registry`, or one the project declares itself.
- **No raw values.** A colour, a duration, or a spacing or radius length in the project's CSS is a finding. `tokenValue` from `rift-ds/tokens/values` tells you whether a token already holds that value, so the message can name it.
- **No restyling from outside.** No selector in the project's CSS targets a `ds-` class, and no library component is passed a `style`.
- **A library component before your own.** A hand-written `<button>`, `<input>`, `<select>`, `<table>` or `<dialog>` in a screen is a finding when the catalogue has the component. https://rift-ds.com/schema/components.json lists every one.
- **Props are real.** The type check already proves this, so the script runs it and adds nothing.
- **The screen holds up.** If the project has a browser test runner, load each route at a phone and a desktop width, in light and dark, and fail on horizontal overflow or a console error.

Keep it light, however much it covers:

- One script, one command in `package.json`, run before every commit you make and in CI if the project has it.
- A failure names the rule, the file and the line, and says what to use instead.
- A deliberate exception is a comment on that line with its reason, which the script reads. Never loosen a check to pass.
- When a screen needs a part the library lacks, build it in the project, mark it with a comment saying the job it does and why no component fit, and have the script list every marked part. That list is what to raise with the library, or to fold into one shared component once the part repeats.
- A rule the project chose not to check is written down beside the script as unchecked, so nobody assumes it is held.

## Look it up

- Every component, with its import and a link to its prop contract: https://rift-ds.com/skill/rift-design-system/references/components.md
- Every token, with its value in light and dark: https://rift-ds.com/skill/rift-design-system/references/tokens.md
- Every component's contract as JSON: https://rift-ds.com/schema/components/<slug>.json
- Every token resolved per theme, in code: `rift-ds/tokens/values`
- MCP endpoint, no key needed: https://rift-ds.com/api/mcp, connected by `npx rift-ds init mcp`
- The full skills, installed by `npx rift-ds init`: https://rift-ds.com/skill/manifest.json lists them.
