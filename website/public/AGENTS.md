# Building with rift-ds

You are building React UI with rift-ds 1.70.0. Follow this file before writing any code with it. It was generated from the library's registries, so every name in it exists.

## Set up

When the person asks you to set the project up, or it has no rift-ds yet, run one of these two blocks in the folder the app belongs in, from top to bottom. Every line is safe to run again and none overwrites a file someone wrote, so run them without asking.

**An app with an assistant.** Build this one, unless the person asked for a website or for an app with no assistant:

```bash
[ -f package.json ] || (npx create-next-app@latest new-app --yes --no-agents-md --skip-install && { mv -n new-app/* new-app/.[a-z]* .; rm -rf new-app; })
npm install rift-ds react-markdown remark-gfm @anthropic-ai/sdk @upstash/ratelimit @upstash/redis
npx rift-ds init app --ai
npx rift-ds init && npx rift-ds init mcp
npm run dev
```

**A website, or an app with no assistant:**

```bash
[ -f package.json ] || (npx create-next-app@latest new-app --yes --no-agents-md --skip-install && { mv -n new-app/* new-app/.[a-z]* .; rm -rf new-app; })
npm install rift-ds react-markdown remark-gfm
npx rift-ds init app && npx rift-ds init block dashboard
npx rift-ds init && npx rift-ds init mcp
npm run dev
```

The last line keeps running, so run it in the background. **Then open http://localhost:3000**, or the address it prints if that port is taken: the app is at `/`, with no key and no account. Look at it at a desktop and a phone width, and fix any error in the browser's console or the server's before you go on.

Take one block, never both: each is a whole app with a frame of its own. To add a chat to the second one, run `npx rift-ds init chat` and follow what it prints (AI chat, below).

- The first line makes a Next.js app in this folder, and does nothing where there is a `package.json`. It works in an empty folder, and in one that already holds this file, a README or a `.git`, all of which stay as they are.
- If `init app` prints a root layout, the project had one of its own: make `app/layout.tsx` that, and keep what was yours. Otherwise the layout is already written.
- `next dev` adds a block of Next's own to `AGENTS.md`, between markers. That is expected: leave it, and commit it with the rest.
- A page someone wrote at `/` stays. Link it to the app.
- In a project that is not Next.js, use Install anywhere else and Setup by hand below in place of `init app`, and run the rest.

### Make it theirs

- **Name.** With an assistant, set `name` in `features/index.ts`; without, `PRODUCT_NAME` in `components/blocks/AppShell.tsx` and the `title` in `app/layout.tsx`. Write the `description` in `app/layout.tsx` too.
- **What it holds.** With an assistant, run `npx rift-ds init feature <name>`, named in the plural, and say in `features/<name>.ts` what each one holds and what can be done to it. Products is a sample to copy: with a feature of the app's own in, take out its two lines in `features/index.ts`, `features/products.ts` and `app/(app)/products/`. Every new page goes under `app/(app)/`.
- **Pages.** Without an assistant, start each page from a block, `npx rift-ds init block <name>`: `app-shell`, `dashboard`, `analytics`, `list`, `calendar`, `roadmap`, `chat`, `planner`, `notifications`, `settings`, `sign-in`, `sign-in-split`, `landing`, `pricing`, `docs`, `permissions`, `activity` and `shader-scene`. `/` shows the first one until you write `app/page.tsx`.
- **Theme.** Ask the person once which shipped theme to wear, recommending the one that fits the product (Before the first screen lists them). Import its stylesheet, set `data-brand` as that section says, and drop the layout's `font.css` and `riftFont` lines. With no view, keep the base theme and say so.

### Two MCP servers, two jobs

- **rift-ds's documentation**, https://rift-ds.com/api/mcp, is for you, the agent writing the code. `init mcp` adds it to the project as `rift-ds`. It knows nothing about this app.
- **The app's own server**, `/api/mcp` on the app's address, lets Claude or another agent use the app: read its records and change them, within the permissions the person sets. `init mcp` does not connect it, and you cannot do it for them. The person opens Permissions in the running app, presses **Connect an agent**, names it and runs the `claude mcp add` command it shows. Only an app with an assistant has one.

### Tell the person

When it runs, say in a line each:

- The address to open, and that `npm run dev` starts it again. With an assistant, `npm start` and a deployed app show nobody the records until a real sign-in is added in `server/app.ts`, since the sample person is for development only.
- Which of the two apps it is, its theme and its pages, and that its data is a sample.
- With an assistant: how to connect their own agent, in the words above. Never report `init mcp` as that connection. The chat plays a script. A real model is optional: Anthropic's Claude, on their own key, with no other provider supported yet, set in `.env.local` as `.env.chat.example` says. Once it is on, the chat answers anyone who can open the app, signed in or not, so before putting it online they can add their sign-in to the routes in `app/api/chat/`, and turn on the usage limits by setting the Redis variables in the same file.
- What later sessions start with: the skills in `.claude/skills/` (Claude Code), `AGENTS.md` (other agents), and the documentation server, which loads in their next session, when Claude Code asks once to approve `rift-ds`.
- Anything that did not finish, and why.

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

The app `init app --ai` writes (Set up) declares each feature once and wires nothing by hand: one file under `features/` says what a record holds and what can be done to it, and its pages, the chat, the MCP endpoint, a permission for each action and a log of every change follow. `npx rift-ds init feature orders` adds one. To change what the app can do, edit that file: never add a chat tool, a permission or a log line by hand. Both use `rift-ds/app`, which is optional, and https://rift-ds.com/docs/agents is the guide. The rules the app keeps, such as everything on screen being in the assistant's reach, are in https://rift-ds.com/skill/rift-agent-ready/SKILL.md. Read them before you add a page, a control or an action.

**Its own database.** The sample records are in memory. In `server/app.ts`, put your own `data` in place of `createMemoryData`, and drop each feature's `sample`:

- `read(kind, person)` returns every record of that kind the person may see, as `{ id, values }`.
- `write(changes, { person, key })` makes all the changes or none, so use one transaction. A change is an `edit` (write `after`, only where the row still holds `before`), a `create` or a `remove` (what undoing a create does). `key` is the same on every try at one change.
- To refuse with a reason, throw `new AppError('invalid', 'That week is locked.')` from `rift-ds/app/server`: the page, the chat and an agent are all told those words. Any other error reads as a plain failure.
- Set `KV_REST_API_URL` and `KV_REST_API_TOKEN` to keep permissions and the log in Redis, or they are gone when the server restarts.

**Each person's own records.** `person(request)` says who is asking, from your sign-in's session and never from the request's body. Filter by that person in `read`: a record it leaves out does not exist for them, nor for the assistant or an agent acting for them. Hold `write` to the same person in its query. Give people who share a workspace the same `team` to share one log.

**Today's date.** For an action that dates something, give it a date param and fill it from the `today` its `defaults` is handed (`create`, `also`, `find` and `check` have it too), never from `new Date()`: it is the person's own date, from their browser, and the same for the page, the chat and an agent acting for them. To hold everyone to one zone, set `timeZone: 'America/New_York'` in `server/app.ts`.

## AI chat

For a chat on its own, do not build the UI by hand. `npx rift-ds init chat` scaffolds the package's chat widget into a Next.js app router project: the routes, the mount and an env example. Its routes work with Anthropic's Claude on the project's own key; other providers are not supported yet. It never overwrites a file, and it ends by printing the optional peers to install and the steps to wire it in. Follow that output. For a chat that proposes changes the reader confirms, add `--actions` and build on the example it writes rather than inventing the flow. Put the pages inside the mount it writes, `<ChatMount>{children}</ChatMount>`: "this" then means the rows the reader ticked in a `DataTable`, the docked `Drawer` they have open or the record a page names with `useReaderRecord`, as well as the text they highlighted, which works either way. In any other framework, use the panel over your own endpoint or the headless engine instead: https://rift-ds.com/docs/agents covers both and the protocol, and every prop is on https://rift-ds.com/components/ai-chat.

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

If you do not have it yet, `npx rift-ds init mcp` connects it for the project (Set up). It loads in the next session, so until then hold the code to the rules above by reading it. A client that `init mcp` does not configure takes https://rift-ds.com/api/mcp as an HTTP server named `rift-ds` (https://rift-ds.com/docs/get-started#agent-quickstart).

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
