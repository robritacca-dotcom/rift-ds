/**
 * The template screens' shell layout, one of the three app shell modes
 * (rift-ds's shell recipe): `flush`, the rail on the shell colour behind a
 * hairline with the content crisp beside it; `floating`, the rail a card
 * on the shell colour with the content centred on the crisp surface; `inset`, the flush rail with the content in a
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
 * between screens of its kind and survives a reload.
 */
import type { AppSidebarLayout } from "rift-ds/components/AppSidebar/AppSidebar";
import type { ChatBackdrop } from "rift-ds/chat";
import { readStoredChoice as read, subscribeStoredChoice, writeStoredChoice } from "./storedChoice";

export type TemplateLayout = AppSidebarLayout;
export type TemplateLayoutScope = "templates" | "chat";

export const TEMPLATE_LAYOUTS: readonly { value: TemplateLayout; label: string; icon: string; description: string }[] = [
  { value: "flush", label: "Flush", icon: "vertical_split", description: "Edge to edge behind a hairline" },
  { value: "floating", label: "Floating", icon: "view_sidebar", description: "The rail as a card beside the page" },
  { value: "inset", label: "Inset", icon: "space_dashboard", description: "The page in a raised surface" },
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

/** The content widths. Contained's description is the template's own
    width, read off the page where it shows (the Layout panel); this one is
    its fallback before the page has mounted. */
export const TEMPLATE_WIDTHS: readonly { value: TemplateWidth; label: string; icon: string; description: string }[] = [
  { value: "narrow", label: "Narrow", icon: "width_normal", description: `Up to ${TEMPLATE_NARROW_WIDTH_PX}px` },
  { value: "contained", label: "Default", icon: "width_wide", description: "Up to the screen's own width" },
  { value: "full", label: "Full width", icon: "width_full", description: "100%" },
];

export const DEFAULT_TEMPLATE_WIDTH: TemplateWidth = "contained";

/**
 * How dense a template's chrome is, the size the rail, its side panel, the
 * entity switcher, the bar and the docked assistant take: `default` draws
 * rows and controls at 40px, `compact` at 32px on a narrower rail with no
 * labels under the collapsed icons.
 */
export type TemplateDensity = "default" | "compact";

export const TEMPLATE_DENSITIES: readonly { value: TemplateDensity; label: string; icon: string; description: string }[] = [
  { value: "compact", label: "Compact", icon: "density_small", description: "Rows and controls at 32px, a narrower rail" },
  { value: "default", label: "Default", icon: "density_medium", description: "Rows and controls at 40px" },
];

export const DEFAULT_TEMPLATE_DENSITY: TemplateDensity = "default";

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
/**
 * The mark the root layout's pre-paint script sets on <html> when the
 * stored density is compact, so a template paints its loading rail and bar
 * at the stored size before it hydrates (TemplateShell.module.css), rather
 * than at the default and then shrinking. Kept in step on every change.
 */
export const TEMPLATE_COMPACT_ATTR = "data-template-compact";
const CHANGE_EVENT = "template-layout-change";

const isLayout = (value: string | null): value is TemplateLayout =>
  TEMPLATE_LAYOUTS.some((layout) => layout.value === value);

const isWidth = (value: string | null): value is TemplateWidth =>
  TEMPLATE_WIDTHS.some((width) => width.value === value);

const isDensity = (value: string | null): value is TemplateDensity =>
  TEMPLATE_DENSITIES.some((density) => density.value === value);

const isBackdrop = (value: string | null): value is ChatBackdrop =>
  CHAT_BACKDROPS.some((backdrop) => backdrop.value === value);

/** The scope's stored layout, or its default when none (or an unknown one) is kept. */
export function readTemplateLayout(scope: TemplateLayoutScope = "templates"): TemplateLayout {
  return read(LAYOUT_KEYS[scope], isLayout, DEFAULT_LAYOUTS[scope]);
}

export function setTemplateLayout(layout: TemplateLayout, scope: TemplateLayoutScope = "templates") {
  writeStoredChoice(LAYOUT_KEYS[scope], layout, CHANGE_EVENT);
}

/** The templates' stored page width, or the default when none (or an unknown one) is kept. */
export function readTemplateWidth(): TemplateWidth {
  return read(WIDTH_KEY, isWidth, DEFAULT_TEMPLATE_WIDTH);
}

export function setTemplateWidth(width: TemplateWidth) {
  writeStoredChoice(WIDTH_KEY, width, CHANGE_EVENT);
}

/** The templates' stored density, or the default when none (or an unknown one) is kept. */
export function readTemplateDensity(): TemplateDensity {
  return read(DENSITY_KEY, isDensity, DEFAULT_TEMPLATE_DENSITY);
}

export function setTemplateDensity(density: TemplateDensity) {
  document.documentElement.toggleAttribute(TEMPLATE_COMPACT_ATTR, density === "compact");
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
