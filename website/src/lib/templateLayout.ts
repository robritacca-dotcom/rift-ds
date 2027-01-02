/**
 * The template screens' shell layout, one of the three app shell modes
 * (rift-ds's shell recipe): `flush`, the rail on the shell colour behind a
 * hairline with the content crisp beside it; `floating`, the rail a card
 * of the app surface with the content centred on the same surface; `inset`, the flush rail with the content in a
 * raised inset surface.
 *
 * Two scopes, each its own choice with its own default, because the two
 * kinds of screen open best in different modes: `templates`, every
 * app-shell template (TemplateShell reads it), inset by default; and
 * `chat`, the chat home, flush by default. The chat home alone carries a
 * backdrop for its flush layout, blur by default (the live site chat's
 * look) or solid: blur says a chat rests above something, and a template is
 * always the floor of its page, so it has none. The template rail's Layout
 * row (and the chat home's footer switch) writes its screen's scope.
 * The page width (TemplateWidth) is a choice of its own for the templates,
 * set beside the layout and independent of it, and so is the density
 * (TemplateDensity), the size the rail, its side panel and the bar draw at.
 * Each is a stored choice (lib/storedChoice), so it follows the visitor
 * between screens of its kind and survives a reload; the layout alone is
 * kept for each demo apart, which opens on a shell of its own (DEMO_LAYOUTS).
 */
import type { AppSidebarLayout } from "rift-ds/components/AppSidebar/AppSidebar";
import type { ChatBackdrop } from "rift-ds/chat";
import { inReel } from "./demos/reel";
import { demoScopeAt, type BrandScope } from "./theme/brand";
import { readStoredChoice as read, subscribeStoredChoice, writeStoredChoice } from "./storedChoice";

export type TemplateLayout = AppSidebarLayout;
export type TemplateLayoutScope = "templates" | "chat";

export const TEMPLATE_LAYOUTS: readonly { value: TemplateLayout; label: string; icon: string; description: string }[] = [
  { value: "flush", label: "Classic", icon: "vertical_split", description: "Edge to edge" },
  { value: "inset", label: "Modern", icon: "space_dashboard", description: "A raised page" },
  { value: "floating", label: "Floating", icon: "view_sidebar", description: "A floating rail" },
];

/**
 * How wide a template's page runs, an axis apart from the layout (the shell
 * recipe's width axis): `narrow` centres the content in a slim 960px
 * column, `contained` at the screen's own width, and `full` runs it the
 * whole column, in any of the three layouts.
 */
export type TemplateWidth = "narrow" | "contained" | "full";

/* Narrow is a fixed reading width well under any screen's own, so the step
   shows at every window: a dashboard restacks into fewer columns. The
   screens' own contained widths (1440 to 1680px) only part from full on a
   window wider than that. */
/** The Narrow width's cap, in pixels: TemplateShell writes it to the page
    as --template-narrow-width, and the Layout panel prints it. */
export const TEMPLATE_NARROW_WIDTH_PX = 960;

/** The content widths. Wide (contained, where a first visit starts)'s description is the template's own
    width, read off the page where it shows (the Layout panel); this one is
    its fallback before the page has mounted. */
export const TEMPLATE_WIDTHS: readonly { value: TemplateWidth; label: string; icon: string; description: string }[] = [
  { value: "narrow", label: "Narrow", icon: "width_normal", description: `Up to ${TEMPLATE_NARROW_WIDTH_PX}px` },
  { value: "contained", label: "Wide", icon: "width_wide", description: "Up to the screen's own width" },
  { value: "full", label: "Full width", icon: "width_full", description: "100%" },
];

/* Narrow and compact are where both demos start (owner, 2026-12-26). */
export const DEFAULT_TEMPLATE_WIDTH: TemplateWidth = "narrow";

/**
 * How dense a template's chrome is, the size the rail, its side panel, the
 * entity switcher, the bar and the docked assistant take: `default`, named
 * Comfortable on screen, draws rows and controls at 40px, and `compact`,
 * where a first visit starts, at 32px on a narrower rail with no labels
 * under the collapsed icons.
 */
export type TemplateDensity = "default" | "compact";

export const TEMPLATE_DENSITIES: readonly { value: TemplateDensity; label: string; icon: string; description: string }[] = [
  { value: "compact", label: "Compact", icon: "density_small", description: "32px rows" },
  { value: "default", label: "Comfortable", icon: "density_medium", description: "40px rows" },
];

export const DEFAULT_TEMPLATE_DENSITY: TemplateDensity = "compact";

/** The chat home's flush backdrops. */
export const CHAT_BACKDROPS: readonly { value: ChatBackdrop; label: string; icon: string; description: string }[] = [
  { value: "solid", label: "Solid", icon: "rectangle", description: "The chat on a floor of its own" },
  { value: "blur", label: "Blur", icon: "blur_on", description: "Glass over what lies behind" },
];

/** Each scope's opening mode, before the visitor picks one. */
export const DEFAULT_LAYOUTS: Record<TemplateLayoutScope, TemplateLayout> = {
  templates: "inset",
  chat: "flush",
};

/**
 * Each demo's opening shell, as each has a theme of its own (BRAND_SCOPES in
 * lib/theme/brand, whose path table says which demo a page is in): the Shop
 * Modern, the family's bank Floating, the hospital Classic. A demo keeps its
 * own pick under its own key, so the Layout row still changes it and a pick
 * made in one demo leaves the others as they open.
 */
export const DEMO_LAYOUTS: Record<BrandScope, TemplateLayout> = { shop: "inset", family: "floating", hospital: "flush" };

/** The templates' opening layout on a page: the demo's own where the page is in one. */
export const defaultTemplateLayout = (pathname: string): TemplateLayout => {
  const demo = demoScopeAt(pathname);
  return demo ? DEMO_LAYOUTS[demo] : DEFAULT_LAYOUTS.templates;
};

/** The key the templates' layout is kept under on a page: the demo's own where the page is in one. */
export const templateLayoutKey = (pathname: string): string => {
  const demo = demoScopeAt(pathname);
  return demo ? `${TEMPLATE_LAYOUT_KEY}:${demo}` : TEMPLATE_LAYOUT_KEY;
};

/** The chat home's opening flush backdrop. */
export const DEFAULT_CHAT_BACKDROP: ChatBackdrop = "blur";

/** The templates' layout and width keys, read before first paint by TemplateShell's pending script too. */
export const TEMPLATE_LAYOUT_KEY = "template-layout";
export const TEMPLATE_WIDTH_KEY = "template-width";

const LAYOUT_KEYS: Record<TemplateLayoutScope, string> = {
  templates: TEMPLATE_LAYOUT_KEY,
  chat: "chat-layout",
};
const CHAT_BACKDROP_KEY = "chat-backdrop";
const WIDTH_KEY = TEMPLATE_WIDTH_KEY;
/** The density key, read before first paint by the root layout's script too. */
export const TEMPLATE_DENSITY_KEY = "template-density";
const DENSITY_KEY = TEMPLATE_DENSITY_KEY;
const CHANGE_EVENT = "template-layout-change";

const isLayout = (value: string | null): value is TemplateLayout =>
  TEMPLATE_LAYOUTS.some((layout) => layout.value === value);

const isWidth = (value: string | null): value is TemplateWidth =>
  TEMPLATE_WIDTHS.some((width) => width.value === value);

const isDensity = (value: string | null): value is TemplateDensity =>
  TEMPLATE_DENSITIES.some((density) => density.value === value);

const isBackdrop = (value: string | null): value is ChatBackdrop =>
  CHAT_BACKDROPS.some((backdrop) => backdrop.value === value);

/** The scope's stored layout, or its default when none (or an unknown one) is kept. The templates' is the demo's own inside a demo. */
export function readTemplateLayout(scope: TemplateLayoutScope = "templates"): TemplateLayout {
  if (scope === "templates") return read(templateLayoutKey(location.pathname), isLayout, defaultTemplateLayout(location.pathname));
  return read(LAYOUT_KEYS[scope], isLayout, DEFAULT_LAYOUTS[scope]);
}

export function setTemplateLayout(layout: TemplateLayout, scope: TemplateLayoutScope = "templates") {
  writeStoredChoice(scope === "templates" ? templateLayoutKey(location.pathname) : LAYOUT_KEYS[scope], layout, CHANGE_EVENT);
}

/** Narrow in the home page's frame of the demo; otherwise the templates' stored page width, or the default when none (or an unknown one) is kept. */
export function readTemplateWidth(): TemplateWidth {
  if (inReel()) return "narrow";
  return read(WIDTH_KEY, isWidth, DEFAULT_TEMPLATE_WIDTH);
}

export function setTemplateWidth(width: TemplateWidth) {
  writeStoredChoice(WIDTH_KEY, width, CHANGE_EVENT);
}

/** Compact in the home page's frame of the demo; otherwise the templates' stored density, or the default when none (or an unknown one) is kept. */
export function readTemplateDensity(): TemplateDensity {
  if (inReel()) return "compact";
  return read(DENSITY_KEY, isDensity, DEFAULT_TEMPLATE_DENSITY);
}

export function setTemplateDensity(density: TemplateDensity) {
  writeStoredChoice(DENSITY_KEY, density, CHANGE_EVENT);
}

/** The chat home's stored flush backdrop, or the default when none (or an unknown one) is kept. */
export function readChatBackdrop(): ChatBackdrop {
  return read(CHAT_BACKDROP_KEY, isBackdrop, DEFAULT_CHAT_BACKDROP);
}

/** Stores the chat home's flush backdrop; readers hear it through the same change event as the layout. */
export function setChatBackdrop(backdrop: ChatBackdrop) {
  writeStoredChoice(CHAT_BACKDROP_KEY, backdrop, CHANGE_EVENT);
}

export const subscribeTemplateLayout = subscribeStoredChoice(CHANGE_EVENT);

/**
 * The chat seats an app-shell screen offers (ChatProvider's `placements`): a
 * chat docks on the right or floats, never on the left, which the shell's
 * rail and side panel hold. Full screen stays, as it is no seat.
 */
export const APP_SHELL_CHAT_PLACEMENTS: ("right" | "floating")[] = ["right", "floating"];
