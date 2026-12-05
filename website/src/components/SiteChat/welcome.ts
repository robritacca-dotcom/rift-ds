/**
 * The site chat's welcome screen, as one setting: the heading's mark,
 * greeting, tagline and paragraph, their alignment, and how the starters
 * are laid out. `SITE_WELCOME` is what ships; useSiteWidgetProps turns it
 * into ChatWidget props.
 *
 * On the dev server the Welcome lab (WelcomeLab.tsx) can override it for
 * the session, kept in localStorage under `WELCOME_LAB_KEY`, so combinations
 * can be tried on the real chat before one is written back here. A
 * production build never reads the override.
 */

export interface SiteWelcome {
  /** The heading's alignment over the composer. */
  align: "start" | "center";
  /** The brand mark over the greeting. */
  logo: boolean;
  /** The time-of-day greeting over the tagline. */
  greeting: boolean;
  /** The large line: the written text, the time-of-day greeting, or none. */
  tagline: "text" | "greeting" | "off";
  /** The written tagline, used when `tagline` is `text`. */
  taglineText: string;
  /** A paragraph under the tagline; empty for none. */
  description: string;
  /** The starters: the widget's chips, or a list of rows (one line, or the label stacked over its description). */
  starters: "chips" | "list" | "list-stacked";
  /** A line over a starters list; empty for none. Chips take no title. */
  startersTitle: string;
  /** Number a starters list's rows, each with its digit as a keycap that picks it from outside a text field. */
  startersNumbered: boolean;
}

export const SITE_WELCOME: SiteWelcome = {
  align: "start",
  logo: false,
  greeting: true,
  tagline: "text",
  /* The last pair is tied: "AI" alone on a line is a widow at the docked
     panel's width. */
  taglineText: "Ask about the system, the tokens, design, or AI",
  description: "",
  starters: "chips",
  startersTitle: "",
  startersNumbered: false,
};

export const WELCOME_LAB_KEY = "rift-chat-welcome-lab";

/* The dev override as a tiny external store: the lab writes, the chat's
   props hook reads, and both follow a change at once. */
const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedValue: SiteWelcome = SITE_WELCOME;

export function subscribeWelcomeLab(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

export function readWelcomeLab(): SiteWelcome {
  if (process.env.NODE_ENV !== "development") return SITE_WELCOME;
  const raw = window.localStorage.getItem(WELCOME_LAB_KEY);
  if (raw === cachedRaw) return cachedValue;
  cachedRaw = raw;
  try {
    cachedValue = raw ? { ...SITE_WELCOME, ...(JSON.parse(raw) as Partial<SiteWelcome>) } : SITE_WELCOME;
  } catch {
    cachedValue = SITE_WELCOME;
  }
  return cachedValue;
}

export const serverWelcome = () => SITE_WELCOME;

export function writeWelcomeLab(next: SiteWelcome | null) {
  if (next) window.localStorage.setItem(WELCOME_LAB_KEY, JSON.stringify(next));
  else window.localStorage.removeItem(WELCOME_LAB_KEY);
  listeners.forEach((l) => l());
}
