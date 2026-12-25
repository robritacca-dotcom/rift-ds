/**
 * The site frame: how every page with the site's chrome is laid out, the
 * library's SiteLayout hosted by website/src/components/SiteFrame and
 * mounted once from the root layout (SiteFrameMount), so the header, the
 * sidebar, the on-this-page rail and the footer persist across navigation
 * while each page renders only its article. A chromeless route
 * (src/config/chromeless.ts) gets none of it.
 *
 * The frame reads everything from config: each route's sidebar is the nav
 * list that holds it (siteFrameNavFor), its rail follows
 * src/config/anchor-nav.ts (siteFrameRailFor), and SITE_FRAME below sets
 * how it lays out, the same for every reader, bar the few routes that run
 * the window's width (siteFrameSettingsFor).
 * /labs/site-frame hosts three pages with a lever panel over every setting.
 */

import { isChromeless } from "./chromeless";
import { ANCHOR_NAV_EXCLUDED_ROUTES, ANCHOR_NAV_SELF_MANAGED_ROUTES } from "./anchor-nav";
import {
  blocksSidebarGroups,
  componentsSidebarGroups,
  docsSidebarGroups,
  blocksSidebarLinks,
  componentsSidebarLinks,
  docsSidebarLinks,
  foundationsSidebarGroups,
  foundationsSidebarLinks,
  type NavLink,
  type SidebarGroup,
} from "./navigation";

export type SiteFrameSettings = {
  /** How wide the page runs: contained at `containedWidth`, or the window's width. */
  width: "contained" | "full";
  /** The contained width's step: narrow 1200px, default 1440px, wide 1680px. */
  containedWidth: "narrow" | "default" | "wide";
  /**
   * The header, the sidebar and the footer, which move as one: `content`
   * keeps the sidebar beside the article with the header and footer at the
   * page's width; `edge` docks the sidebar to the window's edge and runs
   * the header and footer full width.
   */
  sidebarDock: "content" | "edge";
  /** The on-this-page rail: floating at the window's end edge, or a column. */
  asidePlacement: "edge" | "column";
  /** The sidebar: the site's own pill list, or the library's SideNav. */
  sidebar: "site" | "side-nav";
};

/**
 * The settings the frame draws with: the header, the sidebar and the footer
 * edge to edge, the article in the narrow step's 1080px reading column, the
 * library's SideNav as the sidebar, the rail floating at the edge.
 */
export const SITE_FRAME: SiteFrameSettings = {
  width: "contained",
  containedWidth: "narrow",
  sidebarDock: "edge",
  asidePlacement: "edge",
  sidebar: "side-nav",
};

/**
 * Routes whose article runs the window's width, its left edge under the
 * header's logo at every size. The demo's landing page is one: its screens
 * already run edge to edge, so its words start where they do.
 */
const FULL_WIDTH_ROUTES = new Set(["/demo"]);

/** The settings a route is drawn with: the site's own, at full width where the route asks for it. */
export const siteFrameSettingsFor = (pathname: string): SiteFrameSettings =>
  FULL_WIDTH_ROUTES.has(pathname) ? { ...SITE_FRAME, width: "full" } : SITE_FRAME;

/** Whether a route is laid out by the frame: every route with the site's chrome. */
export const isFramed = (pathname: string) => !isChromeless(pathname);

/** A section's pages, in the shape the frame's sidebar reads. */
export type SiteFrameNavSource = {
  /** Links above the groups, such as the section's overview. */
  links: NavLink[];
  /** Titled groups of pages. */
  groups: SidebarGroup[];
  /** The row to mark current, when it is not the route itself (a page under a listed one). */
  current?: string;
};

/**
 * The sidebar for a route: the components section's grouped list under
 * /components and the blocks section's under /blocks, otherwise the list (foundations, or the docs cluster, in its
 * groups) that holds the route, or, for a page under a listed one (a theme's
 * specimen), its parent's list with the parent marked current. A route in
 * no list (the home page, privacy, the demo's landing page) has no sidebar.
 */
export function siteFrameNavFor(pathname: string): SiteFrameNavSource | undefined {
  if (pathname === "/components" || pathname.startsWith("/components/")) {
    return { links: componentsSidebarLinks.slice(0, 1), groups: componentsSidebarGroups };
  }
  if (pathname === "/blocks" || pathname.startsWith("/blocks/")) {
    return { links: blocksSidebarLinks.slice(0, 1), groups: blocksSidebarGroups };
  }
  /* Each list draws its groups under its index link. */
  const sections = [
    { list: foundationsSidebarLinks, groups: foundationsSidebarGroups },
    { list: docsSidebarLinks, groups: docsSidebarGroups },
  ];
  for (const { list, groups } of sections) {
    if (list.some((link) => link.href === pathname)) return { links: list.slice(0, 1), groups };
  }
  // A page under a listed one (a theme's specimen under the themes
  // gallery) takes its parent's section, the parent marked current.
  for (const { list, groups } of sections) {
    const parent = list
      .filter((link) => pathname.startsWith(`${link.href}/`))
      .sort((a, b) => b.href.length - a.href.length)[0];
    if (parent) return { links: list.slice(0, 1), groups, current: parent.href };
  }
  return undefined;
}

/**
 * Whether a route carries the floating on-this-page rail: every framed
 * route except the doors anchor-nav.ts excludes and the pages that mount
 * their own rail from server-derived items.
 */
export const siteFrameRailFor = (pathname: string) =>
  !ANCHOR_NAV_EXCLUDED_ROUTES.has(pathname) && !ANCHOR_NAV_SELF_MANAGED_ROUTES.has(pathname);
