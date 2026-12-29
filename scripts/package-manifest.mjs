#!/usr/bin/env node
/**
 * PACKAGE MANIFEST — the single source of truth for the published
 * package's identity and public import surface.
 *
 * The exports map exists in two forms derived from SUBPATHS below:
 *   - source form: targets under ./src, mirrored by hand into the root
 *     package.json so the website workspace (and Storybook) consume the
 *     exact specifiers a consumer would, resolved against live source.
 *   - dist form: targets under the built output, written into
 *     dist/package.json by build-package.mjs — that manifest is what
 *     actually ships to npm.
 *
 * A subpath has three homes: SUBPATHS here, the root package.json
 * exports (copy sourceExports() in after editing SUBPATHS), and the lib
 * entry list in vite.lib.config.ts, which decides what the dist build
 * emits. scripts/validate-package-exports.mjs (validate-registry chain)
 * fails the build if any of the three disagree or a target is missing,
 * so SUBPATHS is the one to edit and the other two are checked copies.
 */

// Identity lives in scripts/brand.mjs — the one home for brand facts —
// re-exported here so the manifest stays the package's single import for
// the scripts that predate the brand module.
import {
  AUTHOR_NAME,
  AUTHOR_URL,
  BIN_NAME,
  PACKAGE_NAME,
  REPOSITORY_URL,
  SITE_URL,
} from './brand.mjs';

export { PACKAGE_NAME, REPOSITORY_URL };
// Authoritative for what ships. The version has two mirrors that must move
// with it: the root package.json's `version` (by hand; that manifest stays
// private forever and never publishes) and package-lock.json (refresh with
// `npm install --package-lock-only`). validate-package-exports.mjs fails the
// build when the three disagree; the release skill owns the bump procedure.
export const PACKAGE_VERSION = '1.71.1';
export const PACKAGE_DESCRIPTION =
  'An open-source, AI-native React design system: accessible components on composable tokens, light/dark theming, and CSS-variable overrides.';

/**
 * Public subpaths. `srcJs` entries get types+import conditions in the
 * dist form; `asset` entries map through verbatim (CSS, fonts).
 * Wildcards (*) match multi-segment paths, so
 * "rift-ds/components/Button/Button" resolves deep imports.
 */
const SUBPATHS = [
  { key: '.', srcJs: './src/index.ts', dist: './index' },
  { key: './charts', srcJs: './src/charts.ts', dist: './charts' },
  { key: './components/registry', srcJs: './src/components/registry.ts', dist: './components/registry' },
  // Demo data for the Avatar docs (a .ts module, so the *.tsx wildcard
  // below can't serve it — it needs its own subpath).
  { key: './components/Avatar/demoAvatars', srcJs: './src/components/Avatar/demoAvatars.ts', dist: './components/Avatar/demoAvatars' },
  // The attachment family's two headless modules: the file-type model
  // (kind detection, labels, byte formatting — no React, so a server or a
  // route handler can import it without a component) and the list-state
  // hook behind Composer's file tray. Both .ts modules, so the *.tsx
  // wildcard below can't serve them.
  { key: './components/Attachment/fileTypes', srcJs: './src/components/Attachment/fileTypes.ts', dist: './components/Attachment/fileTypes' },
  { key: './components/Mention/mentions', srcJs: './src/components/Mention/mentions.ts', dist: './components/Mention/mentions' },
  { key: './components/DataTable/filters', srcJs: './src/components/DataTable/filters.ts', dist: './components/DataTable/filters' },
  { key: './components/Attachment/useAttachments', srcJs: './src/components/Attachment/useAttachments.ts', dist: './components/Attachment/useAttachments' },
  // ShaderField's headless renderer, for a consumer who wants the WebGL
  // lifetime without the component's canvas. A .ts module, so the *.tsx
  // wildcard below can't serve it either.
  { key: './components/ShaderField/useShaderField', srcJs: './src/components/ShaderField/useShaderField.ts', dist: './components/ShaderField/useShaderField' },
  // StreamingText's headless pacing engine, for a consumer whose streamed
  // text needs its own renderer (markdown, a highlighter). A .ts module,
  // so the *.tsx wildcard below can't serve it either.
  { key: './components/StreamingText/useStreamReveal', srcJs: './src/components/StreamingText/useStreamReveal.ts', dist: './components/StreamingText/useStreamReveal' },
  // A published behavior: the shared page scroll lock. Host chrome
  // with its own overlays must join the modal components' counter, or two
  // locks fight over document.body — the rest of src/behaviors stays
  // internal (design.md's Components intro owns the contract).
  { key: './behaviors/useScrollLock', srcJs: './src/behaviors/useScrollLock.ts', dist: './behaviors/useScrollLock' },
  // The router link setting: LinkProvider hands every client-rendered
  // component that takes an href the app's link component (Next.js's
  // `Link`), so links navigate without a reload. Consumers mount it, so it
  // is published; design.md's Components intro owns the contract.
  { key: './behaviors/LinkProvider', srcJs: './src/behaviors/LinkProvider.tsx', dist: './behaviors/LinkProvider' },
  // The locale setting: LocaleProvider hands every client-rendered component
  // that formats a number or a date, or lays out a calendar, the app's
  // locale, so nothing falls back to the runtime's default (which the
  // server and the browser can disagree on). Consumers mount it, so it is
  // published; design.md's Components intro owns the contract.
  { key: './behaviors/LocaleProvider', srcJs: './src/behaviors/LocaleProvider.tsx', dist: './behaviors/LocaleProvider' },
  // Keyboard shortcuts: useShortcut and useRegisteredShortcuts over the one
  // document key listener, so an app's own bindings follow the same rules as
  // the library's (scoped to the surface in front, quiet in text fields,
  // never stealing Escape from an open overlay). Consumers bind keys with
  // it, so it is published; design.md's Components intro owns the contract.
  { key: './behaviors/shortcuts', srcJs: './src/behaviors/shortcuts.ts', dist: './behaviors/shortcuts' },
  // Deferred surfaces: deferComponent and usePreloadWhenIdle, so a panel a
  // person has to ask for (a chat, an editor behind a menu, a drawing inside a menu)
  // loads when it is first wanted and is preloaded ahead of the press. The
  // library's own ChatLauncher uses it, and an app's own panels follow the
  // same rule with it, so it is published; design.md's Performance section
  // owns the contract.
  { key: './behaviors/deferComponent', srcJs: './src/behaviors/deferComponent.ts', dist: './behaviors/deferComponent' },
  // The visually-hidden helper: VisuallyHidden renders text that is read
  // but not seen, in the one recipe every component uses, so an app's own
  // hidden labels and live-region statuses never write the clip recipe a
  // second time. Consumers need it for exactly that, so it is published;
  // design.md's Components intro owns the contract.
  { key: './behaviors/VisuallyHidden', srcJs: './src/behaviors/VisuallyHidden.tsx', dist: './behaviors/VisuallyHidden' },
  // The app shell's density: AppShellSizeProvider hands one size to every
  // piece of shell chrome under it (AppSidebar, SubNavPanel, AppToolbar,
  // ChatWidget), so the rail, the bar and a docked chat are never at two
  // densities. AppLayout mounts it from its own `size`; an app that
  // composes the parts itself mounts it, so it is published; design.md's
  // AppLayout / AppSidebar spec owns the contract.
  { key: './behaviors/AppShellSize', srcJs: './src/behaviors/AppShellSize.tsx', dist: './behaviors/AppShellSize' },
  // App controls: every control on an app's screen registered by what draws
  // it (the library's own components register themselves inside the
  // provider), so an app's assistant and an agent read and set anything a
  // person can. The provider and hook are a client module; the values and
  // their check are a plain one a route imports too. Published, since an
  // app mounts the provider and registers its own controls; design.md's
  // App controls paragraph owns the contract.
  { key: './behaviors/AppControls', srcJs: './src/behaviors/AppControls.tsx', dist: './behaviors/AppControls' },
  { key: './behaviors/appControlValues', srcJs: './src/behaviors/appControlValues.ts', dist: './behaviors/appControlValues' },
  // The trail through a panel: what a reader opened from inside a panel
  // whose content links on (a client, then one of its invoices), kept in
  // order so Drawer's `breadcrumb` can show the way back. An app's own
  // record panel keeps the same rule with it, so it is published;
  // design.md's Drawer spec owns the contract.
  { key: './behaviors/useTrail', srcJs: './src/behaviors/useTrail.ts', dist: './behaviors/useTrail' },
  // The chat widget: the composed chat as one installable thing, in five
  // subpaths so the main barrel never pulls a peer a consumer did not ask
  // for. `./chat` needs react-markdown and remark-gfm, `./chat/server` the
  // Anthropic SDK, `./chat/actions` nothing (the action definitions a page and its
  // route share, so neither drags in the other's dependencies), `./chat/upstash` the two Upstash packages, and
  // `./chat/demo` recharts (every one an optional peer). The stylesheet is
  // an asset like the token files. src/chat/registry.json names the same
  // subpaths, and scripts/validate-chat-widget.mjs holds the two together.
  { key: './chat', srcJs: './src/chat/index.ts', dist: './chat/index' },
  { key: './chat/server', srcJs: './src/chat/server.ts', dist: './chat/server' },
  { key: './chat/actions', srcJs: './src/chat/actions.ts', dist: './chat/actions' },
  { key: './chat/upstash', srcJs: './src/chat/upstash.ts', dist: './chat/upstash' },
  { key: './chat/demo', srcJs: './src/chat/demo.ts', dist: './chat/demo' },
  { key: './chat/charts', srcJs: './src/chat/charts.tsx', dist: './chat/charts' },
  { key: './chat/chat.css', asset: './src/chat/ChatWidget.css', dist: './chat/ChatWidget.css' },
  // The app: features declared once (their records and what can be done to
  // them), from which the chat, MCP, permissions and the activity log all
  // follow. `./app` is the definition, pure, so a page and its server share
  // it; `./app/server` is the one path every change takes, web standard and
  // free of dependencies; `./app/upstash` is its store over Redis (an
  // optional peer); `./app/client` is the hooks and controls a page uses.
  { key: './app', srcJs: './src/app/index.ts', dist: './app/index' },
  { key: './app/server', srcJs: './src/app/server.ts', dist: './app/server' },
  { key: './app/client', srcJs: './src/app/client.ts', dist: './app/client' },
  { key: './app/upstash', srcJs: './src/app/upstash.ts', dist: './app/upstash' },
  // Charts on the fly: the plan that turns an ask (measures, groups, rows)
  // into a chart spec from the records, pure, so a server plans one and a
  // page draws it. The drawing is `./chat/charts`, which needs recharts.
  { key: './app/chart', srcJs: './src/app/chart.ts', dist: './app/chart' },
  // The pure formatting helpers: money as a decimal string (parsed,
  // formatted and added on integers, never a float) and dates read against
  // now or in a named zone. No React, so a server or a route handler can
  // import it; the components that format money and deadlines read it too.
  { key: './format', srcJs: './src/format/index.ts', dist: './format/index' },
  // The scheduling engine the Scheduler components share: wall-clock time
  // in minute stamps, the event model, the overlap layout, free and busy,
  // the locale's schedule words and iCalendar feeds. No React, so a server
  // can lay out or parse a feed as the client views do.
  { key: './schedule', srcJs: './src/schedule/index.ts', dist: './schedule/index' },
  // Code display helpers: the package-manager tabs a CodeBlock shows (no
  // dependencies), and apart from them the highlighter, which needs the
  // optional shiki peer and so has a subpath of its own, never pulled in by
  // the helpers or the barrel.
  { key: './code', srcJs: './src/code/index.ts', dist: './code/index' },
  { key: './code/highlight', srcJs: './src/code/highlight.ts', dist: './code/highlight' },
  // The two elements a markdown renderer has to map for its output to be
  // drawn by the system inside Prose: a fenced block as CodeBlock and a
  // focusable table. No dependencies and no renderer; the chat's replies
  // read the same two.
  { key: './markdown', srcJs: './src/markdown/index.ts', dist: './markdown/index' },
  { key: './tokens/registry', srcJs: './src/tokens/registry.ts', dist: './tokens/registry' },
  // The resolved token values, per theme and mode (generated by
  // scripts/generate-token-values.mjs), for a consumer or an agent that
  // needs what a token is worth without parsing the CSS.
  { key: './tokens/values', srcJs: './src/tokens/values.ts', dist: './tokens/values' },
  // The JS-timing constants — the TypeScript side of the motion tokens,
  // for timers a CSS variable cannot reach.
  { key: './tokens/motion', srcJs: './src/tokens/motion.ts', dist: './tokens/motion' },
  // The viewport breakpoints: the widths every media query is held to
  // (scripts/validate-breakpoints.mjs), and the queries JS reads.
  { key: './tokens/breakpoints', srcJs: './src/tokens/breakpoints.ts', dist: './tokens/breakpoints' },
  { key: './components/*', srcJs: './src/components/*.tsx', dist: './components/*' },
  { key: './tokens/*.css', asset: './src/tokens/*.css', dist: './tokens/*.css' },
  // The generated data-brand preset stylesheets (see
  // scripts/generate-preset-stylesheets.mjs). Already reachable through
  // the ./tokens/*.css pattern above (Node wildcards span slashes), but
  // declared explicitly so the surface is visible in the exports map and
  // validate-package-exports holds the folder's existence on its own.
  { key: './tokens/presets/*.css', asset: './src/tokens/presets/*.css', dist: './tokens/presets/*.css' },
  { key: './fonts/*', asset: './src/fonts/*', dist: './fonts/*' },
  { key: './package.json', asset: './package.json', dist: './package.json' },
];

/**
 * Parts of a component that live in a .tsx of their own and are not public:
 * the ./components/* wildcard would serve them, so each gets a null export
 * (Node's way to close one path under a wildcard), and the barrel generator
 * leaves them out. The component that composes the part is the public
 * surface; publishing a part later is additive, withdrawing one is a break.
 */
export const INTERNAL_PARTS = [
  { file: 'Breadcrumb/BreadcrumbTrail', reason: "the one-line trail Breadcrumb draws with overflow=\"collapse\", the client island of a server component; Breadcrumb is the public surface" },
  { file: 'Breadcrumb/CrumbIcon', reason: 'the mark before a level, drawn by Breadcrumb and by its one-line trail; Breadcrumb is the public surface' },
  { file: 'Table/TableLinkRow', reason: "the row Table draws with rowLinks, the client island of a server component; Table is the public surface" },
  { file: 'Table/TablePageSticky', reason: "what holds a Table against the page with stickyToPage, the client island of a server component; Table is the public surface" },
  { file: 'DatePicker/MonthGrid', reason: 'the month grid DatePicker and DateRangePicker share; the pickers are the public surface' },
  { file: 'Widget/WidgetDisclosure', reason: "Widget's disclosure toggle; Widget is the public surface" },
  { file: 'DescriptionList/DescriptionListCopy', reason: "the copy button a DescriptionList row carries, the client island of a server component; DescriptionList is the public surface" },
  { file: 'Chart/ActiveReporter', reason: "reports the active point from inside each cartesian chart's tooltip content; the charts are the public surface, through onActiveChange and the ChartActiveHandler type" },
  { file: 'GanttChart/GanttTodayRule', reason: "GanttChart's today rule when no day is pinned, the client island that reads the device's date after hydration; GanttChart is the public surface" },
  { file: 'Chart/ChartState', reason: "the empty and failed bodies each recharts chart shows in place of its drawing; the charts are the public surface, through error, onRetry, emptyState and stateLabels, and the ChartStateLabels type" },
  { file: 'Chart/ChartFrame', reason: "the measured box every recharts chart is drawn in, which redraws one chart a frame while a page is resized; the charts are the public surface" },
  { file: 'Chart/ChartSkeleton', reason: "the placeholder each recharts chart draws in its body until its marks exist; the charts are the public surface, through loading and loadingLabel" },
];

/** Exports map pointing at ./src — lives in the root package.json. */
export function sourceExports() {
  const map = {};
  for (const { key, srcJs, asset } of SUBPATHS) {
    map[key] = srcJs ?? asset;
  }
  for (const { file } of INTERNAL_PARTS) map[`./components/${file}`] = null;
  return map;
}

/** Exports map for dist/package.json — paths relative to dist/. */
export function distExports() {
  const map = {};
  for (const { key, srcJs, dist } of SUBPATHS) {
    map[key] = srcJs
      ? { types: `${dist}.d.ts`, import: `${dist}.js` }
      : dist;
  }
  for (const { file } of INTERNAL_PARTS) map[`./components/${file}`] = null;
  return map;
}

/** The manifest that ships to npm (written to dist/package.json). */
export function distManifest(rootPkg) {
  return {
    name: PACKAGE_NAME,
    version: PACKAGE_VERSION,
    description: PACKAGE_DESCRIPTION,
    // No email: the npm page publishes whatever is here, and the author's
    // name and site are the credit — a mailbox is not.
    author: { name: AUTHOR_NAME, url: AUTHOR_URL },
    license: rootPkg.license,
    repository: { type: 'git', url: `git+${REPOSITORY_URL}.git` },
    homepage: SITE_URL,
    keywords: [
      'react',
      'design-system',
      'component-library',
      'design-tokens',
      'css-variables',
      'dark-mode',
      'typescript',
      'ai-native',
      'ai-ready',
      'ai-agents',
      'claude-code',
      'composable',
    ],
    type: 'module',
    sideEffects: ['**/*.css'],
    // The one command: `npx <package> init` (a single bin, so bare npx
    // resolves it). Source lives at src/cli/init.mjs; build-package.mjs
    // stamps the brand facts in and sets the executable bit. The bin's
    // name and filename both come from BIN_NAME in scripts/brand.mjs.
    bin: { [BIN_NAME]: `./bin/${BIN_NAME}.mjs` },
    exports: distExports(),
    // The runtime dependencies the shipped code imports (TanStack Table and
    // TanStack Virtual, the engine and the windowing under DataTable), mirrored from the root package.json so the
    // install a consumer runs resolves them; the build leaves them external.
    dependencies: rootPkg.dependencies,
    peerDependencies: rootPkg.peerDependencies,
    peerDependenciesMeta: rootPkg.peerDependenciesMeta,
  };
}
