/**
 * The one place a theme pick is applied. Every selector surface (the hero
 * row, the header switcher, the playground's apply) calls this rather than
 * touching the attribute itself, so the persistence contract (the pick
 * holds across every page until the visitor changes it or clears storage,
 * read back by the layout's pre-paint script; a demo keeps a pick of its
 * own, BRAND_SCOPES below) has a single home.
 */

/** The localStorage key the layout's pre-paint script reads. */
export const BRAND_STORAGE_KEY = "brand";

/** The base theme's selector id: the look the raw token files carry, applied
    by removing the data-brand attribute rather than setting one. */
export const BASE_THEME_ID = "tide";

/** The id the base theme went by until 2026-10-02. Still accepted from a
    returning visitor's storage and from old ?preset= links, and read as the
    base theme; nothing writes it any more. */
export const LEGACY_BASE_THEME_ID = "default";

/** The served theme: the preset the root layout renders on <html> for a
    visitor with no stored pick, which Storybook's toolbar also opens on. The
    one home for that fact — change it here and every surface follows
    (THEME_SELECTOR_ORDER should lead with it, so the row opens on the look
    the visitor is already seeing). */
export const SERVED_THEME_ID = "mono";

/**
 * A demo's own theme. Inside a demo the pick is the demo's: it opens on the
 * theme named here, a pick made there is kept under the demo's own key, and
 * the rest of the site keeps the visitor's site-wide pick, put back on the
 * way out. The path table is what the layout's pre-paint script reads, so a
 * demo opened cold paints its theme first; the first match wins. A demo
 * framed inside another page (the home page's preview, the playground's
 * stage) wears that page's theme, so nothing is scoped there.
 */
export const BRAND_SCOPES = { shop: "contrast", family: "forest", hospital: "coral" } as const;
export type BrandScope = keyof typeof BRAND_SCOPES;
export const BRAND_SCOPE_PATHS: readonly (readonly [string, BrandScope])[] = [
  ["/demo/family", "family"],
  ["/demo/hospital", "hospital"],
  ["/demo/", "shop"],
];

/** The demo a path is in, by the table above; none outside the demos. */
export const demoScopeAt = (pathname: string): BrandScope | null => BRAND_SCOPE_PATHS.find(([prefix]) => pathname.startsWith(prefix))?.[1] ?? null;

/** The scope the page is in; none outside a demo. */
let scope: BrandScope | null = null;
const storageKey = () => (scope ? `${BRAND_STORAGE_KEY}:${scope}` : BRAND_STORAGE_KEY);

/** What a first visit opens on where the page is: the demo's theme inside a demo, else the served theme. */
export const defaultBrand = (): string => (scope ? BRAND_SCOPES[scope] : SERVED_THEME_ID);

/** Where a look read from a DESIGN.md is kept on the Rift demo (imported-theme.ts), and the id of the style element that paints it. */
export const IMPORTED_THEME_KEY = "imported-theme";
/** Marks the font links that look brings. */
export const IMPORTED_FONT_ATTR = "data-imported-font";
/** Set while the demo wears it. Any theme pick clears it. */
export const IMPORTED_THEME_ON_KEY = "imported-theme-on";

/** Whether a theme id names the base theme (current or legacy id). */
export function isBaseTheme(id: string | null | undefined): boolean {
  return id === BASE_THEME_ID || id === LEGACY_BASE_THEME_ID;
}

/** Apply a theme id (the base theme removes the attribute — the raw token files). */
export function applyBrand(id: string) {
  /* setAttribute/removeAttribute rather than the dataset proxy: the hooks
     lint reads a dataset assignment as mutating shared state. */
  if (isBaseTheme(id)) {
    id = BASE_THEME_ID;
    document.documentElement.removeAttribute("data-brand");
  } else {
    document.documentElement.setAttribute("data-brand", id);
  }
  try {
    localStorage.setItem(storageKey(), id);
    localStorage.removeItem(IMPORTED_THEME_ON_KEY);
  } catch {
    /* private mode: the pick still applies for this page's lifetime */
  }
  /* A template staged in the playground's frame tells the playground, which
     loads the pick into its levers. Even a pick the store already holds
     counts: it takes the playground off a custom mix. */
  try {
    if (window.parent !== window) {
      window.parent.dispatchEvent(new CustomEvent(BRAND_PICK_EVENT, { detail: id }));
    }
  } catch {
    /* a cross-origin parent is not the playground */
  }
}

/** Fired on the playground's window when a staged template picks a theme;
    the event's detail is the theme id. */
export const BRAND_PICK_EVENT = "brandpick";

/** Set on the playground's root (and mirrored onto a staged template's)
    while its levers hold a custom mix rather than a named theme, so the
    template's Theme menu says Custom. */
export const STAGED_CUSTOM_THEME_ATTR = "data-staged-custom-theme";

/** Same-tab change event for storeBrand, which sets no attribute. */
const BRAND_CHANGE_EVENT = "brandchange";

/** The stored pick, or null when none is kept (or storage is blocked). Inside a demo it is the demo's own pick, and the demo's theme when none is kept. */
export function readStoredBrand(): string | null {
  try {
    const stored = localStorage.getItem(storageKey());
    return isBaseTheme(stored) ? BASE_THEME_ID : (stored ?? (scope ? BRAND_SCOPES[scope] : null));
  } catch {
    return scope ? BRAND_SCOPES[scope] : null;
  }
}

/** Tells every reader in this tab that what is kept has changed. */
export const notifyBrandChange = () => window.dispatchEvent(new Event(BRAND_CHANGE_EVENT));

/** Put the stored pick, or the served theme, back on the page: for what painted another over it. */
export function applyStoredBrand() {
  const id = readStoredBrand() ?? SERVED_THEME_ID;
  if (isBaseTheme(id)) document.documentElement.removeAttribute("data-brand");
  else document.documentElement.setAttribute("data-brand", id);
}

/** Enters a demo's scope and paints its pick; the function returned leaves it and puts the site's pick back. */
export function enterBrandScope(next: BrandScope): () => void {
  let framed = false;
  try {
    framed = window.parent !== window;
  } catch {
    framed = true;
  }
  if (framed) return () => {};
  scope = next;
  applyStoredBrand();
  notifyBrandChange();
  return () => {
    if (scope !== next) return;
    scope = null;
    applyStoredBrand();
    notifyBrandChange();
  };
}

/** Keep a pick without painting it: the playground's picker, which suspends
    the attribute while it is mounted and paints the theme through its own
    levers, so a template and the next page still open on it. */
export function storeBrand(id: string) {
  try {
    localStorage.setItem(storageKey(), isBaseTheme(id) ? BASE_THEME_ID : id);
  } catch {
    /* private mode: the pick lasts only as long as the page */
  }
  window.dispatchEvent(new Event(BRAND_CHANGE_EVENT));
}

/** The active theme id: the stored pick, which every surface writes, then
    the attribute (no pick kept, or storage blocked). The stored pick comes
    first because the playground suspends the attribute, and a template
    staged in its frame must still show the playground's pick. */
export function readBrand(): string {
  return (
    readStoredBrand() ??
    document.documentElement.getAttribute("data-brand") ??
    BASE_THEME_ID
  );
}

/** Subscribe to brand changes from any surface (MutationObserver + storage). */
export function subscribeBrand(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-brand"],
  });
  window.addEventListener("storage", callback);
  window.addEventListener(BRAND_CHANGE_EVENT, callback);
  return () => {
    observer.disconnect();
    window.removeEventListener("storage", callback);
    window.removeEventListener(BRAND_CHANGE_EVENT, callback);
  };
}
