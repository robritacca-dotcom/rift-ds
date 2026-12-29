import type { NextConfig } from "next";
import path from "path";

const worktreeRoot = path.resolve(__dirname, '..');

// The GA tag and the inline theme-bootstrap script in layout.tsx require
// 'unsafe-inline'; tighten to nonces only if those become external scripts.
// React dev mode needs eval() for its debugging features; never allowed in prod.
const scriptEval =
  process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";

const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  `script-src 'self' 'unsafe-inline'${scriptEval} https://www.googletagmanager.com`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  // blob: is for the playground's image theming: a dropped picture is read
  // through an object URL, which is a handle to bytes this page itself
  // created and holds. It reaches no network and no other origin, and it is
  // a narrower source than the data: already allowed beside it.
  "img-src 'self' data: blob: https://www.googletagmanager.com https://*.google-analytics.com",
  // Google Analytics collects on its own hosts, the bare analytics.google.com
  // among them (a wildcard does not match the apex). Google's advertising
  // hosts (doubleclick, the google.<tld> audience pings) stay out: /privacy
  // promises no advertising, and the tag is configured not to call them.
  "connect-src 'self' https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://www.googletagmanager.com",
  "frame-src 'self'",
  // Same-origin only: the site may frame its own pages (the canvas board
  // pattern), and no other origin may, which is all the clickjacking
  // protection was ever for.
  "frame-ancestors 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  // The legacy form of frame-ancestors 'self' above, for the same reason.
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // No page uses the camera, microphone, or geolocation; deny them outright.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  // Don't advertise the framework in an X-Powered-By response header.
  poweredByHeader: false,
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  // Preserve inbound links after IA cleanups: the /design-md and bare
  // /blueprints stub pages were retired.
  // /design-system used to redirect to /foundations after its stub was retired;
  // that redirect is gone because the path is a real page again (the DS landing).
  async redirects() {
    return [
      // The DS landing was promoted to the home page when the site became
      // the design system's own; the old URL keeps resolving.
      { source: "/design-system", destination: "/", permanent: true },
      // The Dashboard moved from /demo when that became the demo's landing page. An
      // agent's link to the old home carries its store's code, and goes on to the app with it.
      { source: "/demo", has: [{ type: "query", key: "store" }], destination: "/demo/dashboard", permanent: false },
      // The Rift demo's Sales section was flattened: its dashboard is Home and its pages are top-level.
      // Temporary, since the demo's navigation may change again.
      { source: "/demo/sales", destination: "/demo/dashboard", permanent: false },
      { source: "/demo/sales/:page", destination: "/demo/:page", permanent: false },
      { source: "/demo/accounts/where-sales-go", destination: "/demo/accounts/payouts", permanent: false },
      { source: "/demo/permissions", destination: "/demo/settings/permissions", permanent: false },
      // How it works became one page for each demo. Its old pages land on the part of it that took their place,
      // and the build rules on the docs section that links the file (agent-ready.md, served at /agent-ready.md).
      { source: "/demo/how-it-works/behind-the-scenes", destination: "/demo/how-it-works#changes", permanent: false },
      { source: "/demo/how-it-works/how-changes-work", destination: "/demo/how-it-works#changes", permanent: false },
      { source: "/demo/how-it-works/connect", destination: "/demo/how-it-works#connect", permanent: false },
      { source: "/demo/how-it-works/ai-layer", destination: "/demo/how-it-works", permanent: false },
      { source: "/demo/how-it-works/design-system", destination: "/demo/how-it-works#built-with", permanent: false },
      { source: "/demo/how-it-works/build-rules", destination: "/docs/agents#rules", permanent: false },
      // CircularButton was renamed IconButton; its page, markdown, schema and
      // registry item keep resolving at the old URLs.
      { source: "/components/circular-button", destination: "/components/icon-button", permanent: true },
      { source: "/components/circular-button.md", destination: "/components/icon-button.md", permanent: true },
      { source: "/schema/components/circular-button.json", destination: "/schema/components/icon-button.json", permanent: true },
      { source: "/r/circular-button.json", destination: "/r/icon-button.json", permanent: true },
      // NavList was renamed SideNav; its page, markdown, schema and registry item keep resolving.
      { source: "/components/nav-list", destination: "/components/side-nav", permanent: true },
      { source: "/components/nav-list.md", destination: "/components/side-nav.md", permanent: true },
      { source: "/schema/components/nav-list.json", destination: "/schema/components/side-nav.json", permanent: true },
      { source: "/r/nav-list.json", destination: "/r/side-nav.json", permanent: true },
      // SidebarPanel was renamed SubNavPanel; its page, markdown, schema and registry item keep resolving.
      { source: "/components/sidebar-panel", destination: "/components/sub-nav-panel", permanent: true },
      { source: "/components/sidebar-panel.md", destination: "/components/sub-nav-panel.md", permanent: true },
      { source: "/schema/components/sidebar-panel.json", destination: "/schema/components/sub-nav-panel.json", permanent: true },
      { source: "/r/sidebar-panel.json", destination: "/r/sub-nav-panel.json", permanent: true },
      // NavStack was renamed DrillMenu before it shipped to npm, but its page was live, so its page, markdown, schema and registry item keep resolving.
      { source: "/components/nav-stack", destination: "/components/drill-menu", permanent: true },
      { source: "/components/nav-stack.md", destination: "/components/drill-menu.md", permanent: true },
      { source: "/schema/components/nav-stack.json", destination: "/schema/components/drill-menu.json", permanent: true },
      { source: "/r/nav-stack.json", destination: "/r/drill-menu.json", permanent: true },
      // Nav, the legacy top bar, was removed in favour of SiteHeader; its
      // page, markdown, schema and registry item resolve to Site header's.
      { source: "/components/nav", destination: "/components/site-header", permanent: true },
      { source: "/components/nav.md", destination: "/components/site-header.md", permanent: true },
      { source: "/schema/components/nav.json", destination: "/schema/components/site-header.json", permanent: true },
      { source: "/r/nav.json", destination: "/r/site-header.json", permanent: true },
      // The journal became the release log when entries moved to 1:1 with
      // npm releases; the old URL keeps resolving.
      { source: "/project-journal", destination: "/releases", permanent: true },
      // The theme gallery shipped top-level for a day before settling under
      // Foundations; the deployed URL keeps resolving.
      { source: "/themes", destination: "/foundations/themes", permanent: true },
      { source: "/design-md", destination: "/blueprints/design", permanent: true },
      // `npx rift-ds init chat` up to 1.12.0 printed /chat as the widget's
      // docs, a page that never existed; the bins already installed keep
      // pointing there, so the URL resolves to where it meant.
      { source: "/chat", destination: "/docs/agents#chat", permanent: true },
      // The two AI guides became one page; bins already installed print both.
      { source: "/docs/chat", destination: "/docs/agents#chat", permanent: true },
      { source: "/docs/ai-actions", destination: "/docs/agents#app", permanent: true },
      // Blocks became a section of its own, a page for each. A block merged into
      // another goes to that one's page of the preview; the ones documented
      // elsewhere go to their full-screen preview.
      { source: "/docs/blocks", destination: "/blocks", permanent: true },
      { source: "/docs/blocks/planner", destination: "/blocks", permanent: true },
      { source: "/docs/blocks/sign-up", destination: "/blocks/sign-in/preview/sign-up", permanent: true },
      { source: "/docs/blocks/docs-index", destination: "/blocks/docs/preview/docs", permanent: true },
      { source: "/docs/blocks/:name(permissions|activity|shader-scene)", destination: "/blocks/:name/preview", permanent: true },
      { source: "/docs/blocks/:name", destination: "/blocks/:name", permanent: true },
      // The studio demo was taken down; its pages and records go to the demo that stays.
      { source: "/demo/studio/:path*", destination: "/demo", permanent: true },
      // The templates became the blocks: the index goes to theirs.
      { source: "/templates", destination: "/blocks", permanent: true },
      // Each template went to the block that replaced it, and the ones with none
      // to the index. Some names are older still.
      { source: "/templates/:name(merchant-sales|sales-pipeline|marketing-dashboard)", destination: "/blocks/dashboard", permanent: true },
      { source: "/templates/:name(workspace|team-calendar)", destination: "/blocks/calendar", permanent: true },
      { source: "/templates/chat-home", destination: "/blocks/chat", permanent: true },
      { source: "/templates/roadmap-planner", destination: "/blocks/roadmap", permanent: true },
      { source: "/templates/sign-in", destination: "/blocks/sign-in-split", permanent: true },
      { source: "/templates/landing-page", destination: "/blocks/landing", permanent: true },
      { source: "/templates/docs", destination: "/blocks/docs", permanent: true },
      { source: "/templates/:name(analytics|relay-console)", destination: "/blocks/analytics", permanent: true },
      { source: "/templates/:name(mobile-dashboard|household-accounts|agent-workbench|profit-and-loss)", destination: "/blocks", permanent: true },
      // The per-skill walkthrough pages and the loops page were folded into
      // /skills in November 2026: a walkthrough lands on its skill's card,
      // and the loops page on the recurring skills.
      { source: "/skills/new-template", destination: "/skills#new-block", permanent: true },
      { source: "/skills/:slug", destination: "/skills#:slug", permanent: true },
      { source: "/loops", destination: "/skills#recurring-skills", permanent: true },
      { source: "/blueprints", destination: "/docs", permanent: true },
      // The porting guide was unpublished from /blueprints in August 2026 and
      // its source deleted from the repo soon after. The URL was public, so
      // the redirect outlives the page: straight to /docs, matching the bare
      // /blueprints redirect above, so no chain.
      { source: "/blueprints/porting-guide", destination: "/docs", permanent: true },
      // The Customization section became the top-level /playground, and its
      // install guide moved into the Docs cluster.
      { source: "/customization", destination: "/playground", permanent: true },
      { source: "/customization/playground", destination: "/playground", permanent: true },
      { source: "/customization/get-started", destination: "/docs/get-started", permanent: true },
      // The chat bench merged into the playground as its Chat view
      // (August 2026) — one tool, one link; the old QA URL lands there.
      { source: "/robr0-gpt", destination: "/playground?view=chat", permanent: true },
    ];
  },
  // The design system arrives as a real (workspace-linked) package whose
  // exports point at TypeScript source — Next compiles it like first-party
  // code. This keeps the website on the exact import surface consumers get.
  transpilePackages: ['rift-ds'],
  // The site chat searches and reads the repository from the snapshot of its
  // tracked files the build writes (scripts/snapshot-source.mjs); it is read
  // at runtime, so the route's bundle has to carry it.
  outputFileTracingIncludes: { "/api/chat": ["./.source/**/*"] },
  turbopack: {
    root: worktreeRoot,
    // xeokit's bundle (the raceway chat lab's 3D viewer) carries Emscripten's
    // Node file reader behind an environment check. The branch never runs
    // in a browser, but the bundler still has to resolve its require('fs')
    // and require('path'), so the browser target gets an empty module for
    // each; the server target keeps the real builtins.
    resolveAlias: {
      fs: { browser: "./src/lib/empty-module.ts" },
      path: { browser: "./src/lib/empty-module.ts" },
    },
  },
};

export default nextConfig;
