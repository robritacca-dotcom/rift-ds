/* ============================================
   SHARED NAVIGATION CONFIG
   Single source of truth for all nav, sidebar,
   and subnav links across the site.
   ============================================ */

import type { Metadata } from "next";
import { COMPONENT_COUNT, componentCategoryMetadata, componentMetadata } from "rift-ds/components/registry";
import { componentPages } from "@/data/component-pages";
import { blockCategories, blockPath, catalogueBlocks } from "@/data/blocks";

/* The Components panel's featured page. A registry entry, so a rename or
   a retired component fails the build here rather than linking nowhere. */
const SHOWCASE_COMPONENT = (() => {
  const entry = componentMetadata.find((c) => c.name === "ShaderScene");
  if (!entry) throw new Error("navigation.ts: the Components showcase names ShaderScene, which is not in the registry");
  return entry;
})();

export interface NavLink {
  href: string;
  label: string;
  active?: boolean;
  disabled?: boolean;
  /**
   * The section's own index page, first in its list and above the sidebar's
   * groups. Every one is named "All <section>", and the surfaces that list a
   * section's pages under a heading that already links it leave it out.
   */
  index?: boolean;
  /** Optional logo path (e.g. "/logos/Intuit.svg") rendered to the left of the label in Sidebar */
  logo?: string;
  /** One-line summary — Sidebar's `searchable` filter matches against it too */
  description?: string;
}

/** A row in a mega menu — provide either an `icon` (Material Symbol) or a `logo` (image path) */
export interface MegaItem {
  href: string;
  label: string;
  description: string;
  icon?: string; // Material Symbols name
  logo?: string; // Path to logo SVG/image — rendered in the icon slot when set
  /**
   * The page needs a pointer and a wide viewport, so it stays out of the
   * mobile IA: the drawer never lists it, and the surfaces that render on
   * every viewport (the footer and the command palette) hide its link
   * below the nav's 959px breakpoint. The mega panels need no guard — they
   * only exist above it.
   */
  desktopOnly?: boolean;
}

/** One step in a breadcrumb trail; omit href for the current page (last item) */
export interface BreadcrumbItem {
  label: string;
  href?: string;
}

/* ============================================
   TOP NAV — the sections, each with its own mega panel
   ============================================ */

/** A titled column in a mega panel's link grid. */
export interface MegaGroup {
  id: string;
  /** Column header, set in the overline face. */
  label: string;
  items: MegaItem[];
}

/** The featured-page card rendered beside a panel's link grid. */
export interface MegaShowcase {
  href: string;
  overline: string;
  label: string;
  description: string;
  /** Which cover the card draws: a token-drawn vector or a live library scene, never a raster. */
  graphic: "themes" | "scene" | "figma" | "shell";
}

/**
 * One top-level nav section. Every section renders as a header trigger; a
 * section with a `mega` opens its own panel on hover or focus, and a click
 * on the trigger lands on `href`. Everything below (drawer, footer, palette,
 * breadcrumbs, sitemap) derives from this array — add a section here and it
 * appears everywhere at once.
 */
export interface NavSection {
  id: string;
  label: string;
  href: string;
  /** Trigger icon — reused wherever the section renders as a row. */
  icon: string;
  /** One-line summary for panels, the footer and the palette. */
  description: string;
  mega?: {
    groups: MegaGroup[];
    showcase?: MegaShowcase;
    /**
     * The section's rows in the mobile drawer, when the grid alone would
     * leave a page out. A showcase lifted out of the grid is still a page
     * of the section, and the drawer has no card to show it in, so it goes
     * back in its place here. Omit it when the showcase is a sub-page the
     * grid's rows already lead to. Defaults to the groups' items.
     */
    drawerItems?: MegaItem[];
  };
  /** Opens in a new tab from the header: a page people keep beside the docs. */
  external?: boolean;
  isActive: (path: string) => boolean;
}

/* Category icons for the Components panel, keyed by registry category id. */
const CATEGORY_ICONS: Record<string, string> = {
  actions: "touch_app",
  ai: "smart_toy",
  charts: "bar_chart",
  "data-display": "table_chart",
  deprecated: "archive",
  effects: "blur_on",
  feedback: "notifications",
  forms: "edit_note",
  layout: "space_dashboard",
  maps: "public",
  navigation: "explore",
  overlays: "picture_in_picture",
};

/* The Components panel: category anchors on the index, derived from the
   registry — never a hand list, and never all the components (the sidebar
   accordions own that depth). Two balanced columns. */
/* Panel rows keep to a line or two: a registry description that elaborates
   after a colon or a ", from" clause is cut at the boundary for display —
   derived from the registry, never restated, and the full sentence still
   serves the corpus and MCP. */
const trimForPanel = (description: string): string => {
  const cut = description.split(/: |, from /)[0].replace(/[,.]$/, "");
  // A lead-in this short says nothing alone ("Page scaffolding.") — keep
  // the whole sentence and let the panel's two-line clamp bound it.
  if (cut.length < 40) return description;
  return `${cut}.`;
};

const componentCategoryItems: MegaItem[] = componentCategoryMetadata.map(
  (cat) => ({
    href: `/components#${cat.id}`,
    label: cat.label,
    description: trimForPanel(cat.description),
    icon: CATEGORY_ICONS[cat.id] ?? "widgets",
  })
);

/* The Foundations and Templates panels derive from the sidebar arrays below
   (declared before them in file order, so these builders run lazily). */
const FOUNDATION_ICONS: Record<string, string> = {
  "/foundations/accessibility": "accessibility_new",
  "/foundations/brand": "verified",
  "/foundations/elevation": "layers",
  "/foundations/icons": "apps",
  "/foundations/layout": "responsive_layout",
  "/foundations/logos": "diamond",
  "/foundations/motion": "animation",
  "/foundations/colour-primitives": "palette",
  "/foundations/colour-mode": "invert_colors",
  "/foundations/spatial": "straighten",
  "/foundations/themes": "palette",
  "/foundations/typography": "text_fields",
};

export const DOC_ITEM_ICONS: Record<string, string> = {
  "/overview": "account_tree",
  "/docs/get-started": "rocket_launch",
  "/docs/chat": "forum",
  "/docs/ai-actions": "verified_user",
  "/docs/shaders": "landscape",
  "/docs/schemas": "data_object",
  "/docs/figma": "draw",
  "/blueprints/claude": "description",
  "/blueprints/design": "description",
  "/blueprints/content-design": "description",
  "/skills": "construction",
  "/releases": "new_releases",
};

/* A glyph for each block, keyed by name, for the Blocks panel. */
export const BLOCK_ICONS: Record<string, string> = {
  "app-shell": "view_sidebar",
  dashboard: "dashboard",
  notifications: "notifications",
  settings: "settings",
  "sign-in": "login",
  "sign-in-split": "vertical_split",
  landing: "web",
  pricing: "sell",
  docs: "menu_book",
};

/* The page each panel lifts out of its grid into its showcase card. */
const DOCS_SHOWCASE_HREF = "/docs/figma";
/* The Blocks panel's featured page: the block every other app block is built in. */
const SHOWCASE_BLOCK = (() => {
  const block = catalogueBlocks.find((entry) => entry.name === "app-shell");
  if (!block) throw new Error("navigation.ts: the Blocks showcase names app-shell, which is not in the catalogue");
  return block;
})();
const FOUNDATIONS_SHOWCASE_HREF = "/foundations/themes";

const linksToMegaItems = (
  links: NavLink[],
  icons: Record<string, string>
): MegaItem[] =>
  links
    .filter((l) => !l.index)
    .map((l) => ({
      href: l.href,
      label: l.label,
      description: l.description ?? "",
      icon: icons[l.href] ?? "description",
    }));

/** The top-level sections, in header order. Built lazily (see navSections). */
function buildNavSections(): NavSection[] {
  return [
    {
      id: "components",
      label: "Components",
      href: "/components",
      icon: "widgets",
      description: `${COMPONENT_COUNT} React components, each with live examples and Storybook docs`,
      mega: {
        groups: [
          {
            id: "categories",
            label: "Categories",
            items: componentCategoryItems,
          },
        ],
        // The panel's showcase is the shader scene, the most visual page
        // under /components; its card plays the scene live while the panel
        // is open (ShowcaseCover). Label and description come from the
        // component registry.
        showcase: {
          href: `/components/${SHOWCASE_COMPONENT.slug}`,
          overline: "In motion",
          label: SHOWCASE_COMPONENT.label,
          description: SHOWCASE_COMPONENT.description,
          graphic: "scene",
        },
      },
      isActive: (path) => path.startsWith("/components"),
    },
    {
      id: "foundations",
      label: "Foundations",
      href: "/foundations",
      icon: "category",
      description:
        "Colours, type, spacing, motion, and icons, defined once as tokens",
      mega: {
        groups: foundationsSidebarGroups.map(({ id, label, links }) => ({
          id,
          label,
          // Themes leaves the grid: it is the panel's showcase.
          items: linksToMegaItems(links.filter((l) => l.href !== FOUNDATIONS_SHOWCASE_HREF), FOUNDATION_ICONS),
        })),
        // The drawer has no showcase card, so Themes keeps its row there.
        drawerItems: linksToMegaItems(foundationsSidebarLinks, FOUNDATION_ICONS),
        showcase: {
          href: FOUNDATIONS_SHOWCASE_HREF,
          overline: "Every look",
          label: "Themes",
          description:
            "Whole looks the system wears through its tokens alone, each in light and dark, in its own colours and faces.",
          graphic: "themes",
        },
      },
      isActive: (path) => path.startsWith("/foundations"),
    },
    {
      id: "blocks",
      label: "Blocks",
      href: "/blocks",
      icon: "view_quilt",
      description: "Whole starting pages, added with one command",
      mega: {
        groups: blocksSidebarGroups.map(({ id, label, links }) => ({
          id,
          label,
          items: links.filter((link) => link.href !== blockPath(SHOWCASE_BLOCK.name)).map((link) => ({
            href: link.href,
            label: link.label,
            description: trimForPanel(link.description ?? ""),
            icon: BLOCK_ICONS[link.href.slice("/blocks/".length)] ?? "view_quilt",
          })),
        })),
        showcase: {
          href: blockPath(SHOWCASE_BLOCK.name),
          overline: "Start here",
          label: SHOWCASE_BLOCK.label,
          description: SHOWCASE_BLOCK.description,
          graphic: "shell",
        },
      },
      isActive: (path) => path.startsWith("/blocks"),
    },
    {
      id: "docs",
      label: "Docs",
      href: "/docs",
      icon: "menu_book",
      description:
        "How the system works, what you can reuse, and where to start",
      mega: {
        groups: docsSidebarGroups.map(({ id, label, links }) => ({
          id,
          label,
          // The Figma kit leaves the grid: it is the panel's showcase.
          items: linksToMegaItems(links.filter((l) => l.href !== DOCS_SHOWCASE_HREF), DOC_ITEM_ICONS),
        })),
        // The drawer has no showcase card, so the Figma kit keeps its row there.
        drawerItems: linksToMegaItems(docsSidebarGroups.flatMap((group) => group.links), DOC_ITEM_ICONS),
        showcase: {
          href: DOCS_SHOWCASE_HREF,
          overline: "For designers",
          label: "Figma kit",
          description:
            "Every component in Figma, on variables named after the tokens, with themes and light and dark as modes.",
          graphic: "figma",
        },
      },
      isActive: (path) =>
        path.startsWith("/docs") ||
        path === "/overview" ||
        path.startsWith("/blueprints") ||
        path.startsWith("/skills") ||
        path.startsWith("/releases"),
    },
    {
      id: "demo",
      label: "Demo",
      href: "/demo",
      icon: "play_circle",
      description: "A working app that you, its assistant and your own agent can all change",
      // Deliberately no mega: the landing page is the menu.
      isActive: (path) => path === "/demo" || path.startsWith("/demo/"),
    },
    {
      id: "playground",
      label: "Playground",
      href: "/playground",
      icon: "tune",
      description: "Re-theme the whole system live: components, type, chat and a dashboard",
      // Deliberately no mega: the trigger is the destination.
      external: true,
      isActive: (path) => path === "/playground" || path === "/graph",
    },
  ];
}

let navSectionsCache: NavSection[] | undefined;
/** The top-level sections — lazy so the sidebar arrays below exist first. */
export function getNavSections(): NavSection[] {
  return (navSectionsCache ??= buildNavSections());
}

/**
 * The sections as flat rows — the footer's Design system column, the
 * palette's section group, and the landing page's section buttons all read
 * this one list.
 */
export function getSectionItems(): MegaItem[] {
  return getNavSections().map(({ href, label, description, icon }) => ({
    href,
    label,
    description,
    icon,
  }));
}

/* ============================================
   SECTION SIDEBAR LINKS
   ============================================ */

/**
 * Derived from the component registry — never hand-maintained.
 *
 * Every entry's label, slug and description live in
 * src/components/registry.json, so adding a component to the registry puts it
 * in the sidebar, the sitemap, the mega-nav and the breadcrumbs at once. The
 * alphabetical order and the nav entry itself used to be checked by
 * validate-website-surfaces.mjs; both are now structurally guaranteed.
 */
export const componentsSidebarLinks: NavLink[] = [
  { href: "/components", label: "All components", index: true },
  ...[...componentPages]
    .sort((a, b) => a.label.localeCompare(b.label))
    .map((c) => ({
      href: `/components/${c.slug}`,
      label: c.label,
      description: c.description,
    })),
];

/** A titled group of sidebar links (an accordion in the site's own Sidebar). */
export interface SidebarGroup {
  id: string;
  label: string;
  links: NavLink[];
}

/**
 * The components sidebar, grouped by category — one titled section per registry
 * category (an accordion in the site's own Sidebar), components alphabetical by label within each. Categories have no
 * page of their own; they are sections of the /components index (`#<id>`
 * anchors) and these sidebar groups.
 */
export const componentsSidebarGroups: SidebarGroup[] = componentCategoryMetadata.map(
  (cat) => ({
    id: cat.id,
    label: cat.label,
    links: [...componentPages]
      .filter((c) => c.category === cat.id)
      .sort((a, b) => a.label.localeCompare(b.label))
      .map((c) => ({
        href: `/components/${c.slug}`,
        label: c.label,
        description: c.description,
      })),
  })
);

/** The blocks: the index, then every block in the catalogue, in the registry's order (src/cli/templates/blocks/registry.json). */
export const blocksSidebarLinks: NavLink[] = [
  { href: "/blocks", label: "All blocks", index: true },
  ...catalogueBlocks.map((block) => ({ href: blockPath(block.name), label: block.label, description: block.description })),
];

/** The blocks sidebar and the header's Blocks panel, grouped the way /blocks groups them. */
export const blocksSidebarGroups: SidebarGroup[] = blockCategories.map((category) => ({
  id: category.id,
  label: category.label,
  links: catalogueBlocks
    .filter((block) => block.category === category.id)
    .map((block) => ({ href: blockPath(block.name), label: block.label, description: block.description })),
}));

/** Groups a section's pages under headings, in order. A page no group names joins the last, so none can go missing; the index link stays above them. */
const groupLinks = (links: NavLink[], groups: { id: string; label: string; hrefs: string[] }[]): SidebarGroup[] => {
  const named = new Set(groups.flatMap((group) => group.hrefs));
  return groups.map(({ id, label, hrefs }, i) => ({
    id,
    label,
    links: links.slice(1).filter((link) => hrefs.includes(link.href) || (i === groups.length - 1 && !named.has(link.href))),
  }));
};

export const foundationsSidebarLinks: NavLink[] = [
  { href: "/foundations", label: "All foundations", index: true },
  { href: "/foundations/themes", label: "Themes", description: "Every shipped look, applied live or copied into your app" },
  { href: "/foundations/colour-mode", label: "Semantic colours", description: "Every colour token in both themes" },
  { href: "/foundations/colour-primitives", label: "Primitive colours", description: "The raw values behind the colour tokens" },
  { href: "/foundations/typography", label: "Typography", description: "The type scale, weights, and faces" },
  { href: "/foundations/icons", label: "Icons", description: "The icon font and its size scale" },
  { href: "/foundations/layout", label: "Layout", description: "The breakpoints, the site frame and the three app shell modes" },
  { href: "/foundations/spatial", label: "Semantic spacing", description: "The spacing, radius, and border tokens" },
  { href: "/foundations/elevation", label: "Elevation", description: "The shadow and depth tokens" },
  { href: "/foundations/motion", label: "Motion", description: "The duration and easing tokens" },
  { href: "/foundations/accessibility", label: "Accessibility", description: "What the build enforces" },
  { href: "/foundations/brand", label: "Brand", description: "The logo, the mark, the icons and the share cards" },
  { href: "/foundations/logos", label: "Logos", description: "The brand marks and how they are used" },
];

/** The foundations pages in their groups: the sidebar, the header's panel and the /foundations contents page all draw these. */
export const foundationsSidebarGroups: SidebarGroup[] = groupLinks(foundationsSidebarLinks, [
  { id: "colour", label: "Colour", hrefs: ["/foundations/themes", "/foundations/colour-mode", "/foundations/colour-primitives"] },
  { id: "type", label: "Type and icons", hrefs: ["/foundations/typography", "/foundations/icons"] },
  { id: "space", label: "Space and motion", hrefs: ["/foundations/layout", "/foundations/spatial", "/foundations/elevation", "/foundations/motion"] },
  { id: "standards", label: "Standards", hrefs: ["/foundations/accessibility", "/foundations/brand", "/foundations/logos"] },
]);

/**
 * Sidebar for the Docs cluster — the /docs index page, the system overview,
 * and the artifacts visitors can take and reuse (the links array below is
 * the list). (Sub-pages keep their original URLs; /docs is the landing.)
 */
export const docsSidebarLinks: NavLink[] = [
  { href: "/docs", label: "All docs", index: true },
  { href: "/overview", label: "Overview", description: "How the system is built, tested, and shipped" },
  { href: "/docs/get-started", label: "Get started", description: "Install the package and theme it" },
  { href: "/docs/shaders", label: "Shaders", description: "A scene of your own, in your theme's colours" },
  { href: "/docs/figma", label: "Figma kit", description: "Every component in Figma, on the same tokens" },
  { href: "/docs/ai-actions", label: "AI actions", description: "Features that bring chat, MCP and permissions" },
  { href: "/docs/chat", label: "Add AI chat", description: "One command, the panel alone, or the engine" },
  { href: "/docs/schemas", label: "Schemas", description: "Component contracts and tokens as JSON" },
  { href: "/skills", label: "Skills", description: "The agent skills that maintain the site" },
  { href: "/blueprints/claude", label: "Claude MD", description: "The agent instructions behind this repo" },
  { href: "/blueprints/design", label: "Design MD", description: "The design spec behind the system" },
  { href: "/blueprints/content-design", label: "Content MD", description: "The style guide behind the words" },
  { href: "/releases", label: "Release log", description: "One entry per npm release" },
];

/** The docs pages in their groups: the sidebar, the header's Docs panel and the /docs contents page all draw these. */
export const docsSidebarGroups: SidebarGroup[] = groupLinks(docsSidebarLinks, [
  { id: "start", label: "Start", hrefs: ["/overview", "/docs/get-started"] },
  { id: "build", label: "Build", hrefs: ["/docs/shaders", "/docs/figma"] },
  { id: "ai", label: "Add AI", hrefs: ["/docs/ai-actions", "/docs/chat"] },
  {
    id: "reference",
    label: "Reference",
    hrefs: ["/docs/schemas", "/skills", "/blueprints/claude", "/blueprints/design", "/blueprints/content-design", "/releases"],
  },
]);

/* ============================================
   HELPERS
   ============================================ */

/**
 * Every sidebar array, in one place, so a page's canonical name can be looked
 * up from its href. This is the single source of truth for page titles — the
 * nav label, the breadcrumb, and the browser-tab title all resolve from here.
 */
const allSidebarLinks: NavLink[] = [
  ...componentsSidebarLinks,
  ...blocksSidebarLinks,
  ...foundationsSidebarLinks,
  ...docsSidebarLinks,
];

/** The canonical label for a route, taken from the nav config (or undefined). */
export function getNavLabel(href: string): string | undefined {
  return allSidebarLinks.find((link) => link.href === href)?.label;
}

/** The brand suffix appended to every page's browser-tab title. */
export { TITLE_SUFFIX } from "./brand.generated";
import { BRAND_NAME, TITLE_SUFFIX } from "./brand.generated";
/** Next.js title template — applied to child route segments' titles. */
export const TITLE_TEMPLATE = `%s · ${TITLE_SUFFIX}`;

/**
 * Sections whose layout segment ships its own `opengraph-image.tsx`. Sub-pages
 * of these sections use the section's card, not the root one — a segment that
 * declares `openGraph` replaces the inherited block wholesale (images
 * included), so the nearest ancestor card has to be re-stated per page rather
 * than inherited. Checked against the filesystem by
 * scripts/validate-website-surfaces.mjs, so an added or removed section image
 * can't leave this list stale.
 */
export const SECTION_OG_IMAGE_SEGMENTS = ["/components", "/foundations"];

/** The og:image for a page: its section's own card when one exists, else the root card. A section card is a generated route (opengraph-image.tsx); the root card is the brand kit's static file, served under its own name with the extension. */
function ogImageForPath(path?: string): string {
  const section = SECTION_OG_IMAGE_SEGMENTS.find((s) => path?.startsWith(`${s}/`));
  return section ? `${section}/opengraph-image` : "/opengraph-image.jpg";
}

/**
 * Open Graph block for one page, so shares and link unfurls carry the page's
 * own title and description. Without this, every page inherits the root
 * layout's `openGraph` wholesale (Next merges metadata per top-level key, not
 * per nested field) and unfurls as the homepage. The bare title is deliberate:
 * `og:site_name` carries the brand, so unfurlers don't render the suffix twice.
 * `path` is resolved against `metadataBase`; omit it on section layouts, where
 * an inherited `og:url` would mislabel every sub-page (same reasoning as the
 * canonical rule on `sectionMetadata`).
 */
export function pageOpenGraph(
  title: string,
  description?: string,
  path?: string,
  type: "website" | "article" = "website"
): NonNullable<Metadata["openGraph"]> {
  return {
    title,
    ...(description ? { description } : {}),
    ...(path ? { url: path } : {}),
    siteName: TITLE_SUFFIX,
    locale: "en_US",
    type,
    // Branded card fallback — without this, pages that declare `openGraph`
    // would render no og:image at all (see SECTION_OG_IMAGE_SEGMENTS). A
    // file-convention image in the page's own segment (a case study's
    // opengraph-image.tsx) still outranks this field.
    images: ogImageForPath(path),
  };
}

/**
 * Metadata for a section landing layout (Components, Foundations, Work). Sets
 * the section's own suffixed title AND re-declares the title template so the
 * suffix cascades to the section's sub-pages — Next only applies a template to
 * direct children, so intermediate layouts must carry it or grandchildren would
 * render bare, unsuffixed titles.
 *
 * Deliberately sets NO canonical: this layout wraps the section's sub-pages, and
 * `alternates` inherits, so a canonical here would make every sub-page that
 * doesn't override it self-canonicalise to the section landing. The landing
 * sets its own from its page.tsx via `sectionLandingMetadata`; leaf pages set
 * theirs via `pageMetadata` or directly.
 */
export function sectionMetadata(label: string, description?: string): Metadata {
  // `default` is the bare label — the root layout's template adds the suffix to
  // it once. `template` carries the suffix down to this section's sub-pages.
  const title = { default: label, template: TITLE_TEMPLATE };
  // No `url` in the Open Graph block — see pageOpenGraph. Sub-pages override
  // the whole block via pageMetadata, so this only renders on the landing.
  const openGraph = pageOpenGraph(label, description);
  return description ? { title, description, openGraph } : { title, openGraph };
}

/**
 * The page-level half of a section landing's metadata: its canonical and an
 * Open Graph block that carries its URL. Exported from the landing's own
 * page.tsx, never its layout: page metadata does not cascade, so the
 * section's sub-pages keep their own canonicals. Title and description still
 * come from `sectionMetadata` on the layout.
 */
export function sectionLandingMetadata(href: SectionLandingHref): Metadata {
  const { label, description } = SECTION_LANDINGS[href];
  return {
    alternates: { canonical: href },
    openGraph: pageOpenGraph(label, description, href),
  };
}

/** Each section landing's title and search description: the one home both
    its layout (`sectionMetadata`) and its page (`sectionLandingMetadata`)
    read, so the two halves can never disagree. */
export const SECTION_LANDINGS = {
  "/components": {
    label: "Components",
    description: `${COMPONENT_COUNT} React components that make up ${BRAND_NAME}, the design system behind this site.`,
  },
  "/foundations": {
    label: "Foundations",
    description:
      "Colours, typography, spacing, icons, and logos: the tokens behind every component on this site.",
  },
  "/blocks": {
    label: "Blocks",
    description:
      "Whole starting pages for a new app, such as an app shell, a dashboard or a settings page, each added with one command.",
  },
  "/demo": {
    label: "Demo",
    description:
      "A working app built from the design system, which you, its own assistant and your own agent can all change.",
  },
} as const;

export type SectionLandingHref = keyof typeof SECTION_LANDINGS;

/**
 * Builds a page's Next.js `Metadata` with its `title` derived from the nav
 * label for `href`, so the browser-tab title can never drift from the sidebar
 * label or breadcrumb. Pass a `description` to keep the page's bespoke SEO copy.
 * Self-canonicalizes to `href` (resolved against `metadataBase`) so the page
 * owns its own canonical instead of inheriting one from a parent layout.
 * Throws at build time if `href` has no nav label — that surfaces a page whose
 * title source is missing rather than silently falling back to the site default.
 */
export function pageMetadata(href: string, description?: string): Metadata {
  const title = getNavLabel(href);
  if (!title) {
    throw new Error(
      `pageMetadata: no nav label found for "${href}". Add it to a sidebar links array in navigation.ts.`
    );
  }
  const alternates = { canonical: href };
  const openGraph = pageOpenGraph(title, description, href);
  return description
    ? { title, description, alternates, openGraph }
    : { title, alternates, openGraph };
}

/**
 * Metadata for a component showcase page, resolved entirely from the registry.
 *
 * Replaces hand-writing the same one-line description in both registry.json and
 * the page's layout.tsx — the registry is the only place it lives now. Also
 * names the page's markdown contract as its `text/markdown` alternate.
 */
export function componentPageMetadata(slug: string): Metadata {
  const meta = componentPages.find((c) => c.slug === slug);
  if (!meta) {
    throw new Error(
      `componentPageMetadata: no component or widget registered with slug "${slug}". ` +
        `Add it to src/components/registry.json (or src/chat/registry.json for a widget).`
    );
  }
  const metadata = pageMetadata(`/components/${slug}`, searchDescription(meta.description));
  // The page's generated contract, announced in the head as its markdown
  // twin (scripts/generate-component-md.mjs writes one per component page),
  // so a reader that looks for an alternate finds it without the page body.
  return {
    ...metadata,
    alternates: {
      ...metadata.alternates,
      types: { "text/markdown": `/components/${slug}.md` },
    },
  };
}

/* Search results show roughly 70 to 160 characters. A registry description
   stays terse because the panels, chat and MCP read it too; one too short
   to stand alone in a result gets a derived second sentence here instead. */
const SEARCH_DESCRIPTION_MIN = 70;
function searchDescription(description: string): string {
  if (description.length >= SEARCH_DESCRIPTION_MIN) return description;
  return `${description} A ${BRAND_NAME} React component, with live examples and its props.`;
}

/* ============================================
   BREADCRUMBS
   Builds a trail based on pathname, walking the
   IA: <Section> > <Page>. Sections are top-level
   now, so a landing page needs no breadcrumb and
   a sub-page's trail is two items. The top-level
   exceptions are the immersive stages (the
   playground and the graph), whose trails lead
   back to the brand root.
   ============================================ */

interface SectionConfig {
  base: string;
  label: string;
  sidebar: NavLink[] | null;
}

const breadcrumbSections: SectionConfig[] = [
  // Docs cluster pages are handled directly in getBreadcrumbs (driven by
  // docsSidebarLinks) since their URLs don't share a /docs prefix.
  { base: "/foundations", label: "Foundations", sidebar: foundationsSidebarLinks },
  { base: "/components", label: "Components", sidebar: componentsSidebarLinks },
  { base: "/blocks", label: "Blocks", sidebar: blocksSidebarLinks },
];

function slugToTitle(slug: string): string {
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function getBreadcrumbs(pathname: string): BreadcrumbItem[] {
  // Strip trailing slash (but keep "/")
  const path = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;

  // Top-level pages carry no breadcrumb — the home page IS the landing.
  if (path === "/" || path === "/docs" || path === "/demo") {
    return [];
  }

  // The playground and graph are immersive surfaces: their slim StageToolbar
  // renders this trail (they live in no sidebar array, so the generic
  // section loop can't resolve them). Both hang off the brand root, so their
  // trails lead home the way a section's leads to its landing.
  if (path === "/playground") {
    return [{ label: BRAND_NAME, href: "/" }, { label: "Playground" }];
  }
  if (path === "/graph") {
    return [{ label: BRAND_NAME, href: "/" }, { label: "System graph" }];
  }
  // Docs cluster — the landing lives at /docs but sub-pages keep their
  // original URLs, so match against the sidebar links (no shared prefix).
  const docsLink = docsSidebarLinks.find((l) => l.href === path && l.href !== "/docs");
  if (docsLink) {
    return [{ label: "Docs", href: "/docs" }, { label: docsLink.label }];
  }
  // A page beneath a docs page (a sub-route of one of the docs links) keeps its parent
  // in the trail, the way a section sub-page does below.
  const docsParent = docsSidebarLinks.find(
    (l) => l.href !== "/docs" && path.startsWith(l.href + "/")
  );
  if (docsParent) {
    return [
      { label: "Docs", href: "/docs" },
      { label: docsParent.label, href: docsParent.href },
      { label: path.slice(docsParent.href.length + 1) },
    ];
  }

  for (const section of breadcrumbSections) {
    // Section landing (e.g. /components) — top-level, no trail.
    if (path === section.base) {
      return [];
    }

    // Sub-page within a section (e.g. /components/button)
    if (path.startsWith(section.base + "/")) {
      const subLink = section.sidebar?.find((l) => l.href === path);
      // A page beneath a sidebar page (e.g. /foundations/themes/<id>) keeps
      // its parent in the trail.
      const parent = subLink
        ? undefined
        : section.sidebar?.find(
            (l) => l.href !== section.base && path.startsWith(l.href + "/")
          );
      if (parent) {
        return [
          { label: section.label, href: section.base },
          { label: parent.label, href: parent.href },
          { label: slugToTitle(path.slice(parent.href.length + 1)) },
        ];
      }
      const subLabel = subLink?.label ?? slugToTitle(path.slice(section.base.length + 1));
      return [{ label: section.label, href: section.base }, { label: subLabel }];
    }
  }

  return [];
}
