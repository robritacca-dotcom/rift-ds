/**
 * Gives a page framed inside this one stylesheets of its own.
 *
 * A same-origin frame loads the same stylesheet files as the page around it,
 * and Chrome keeps one parsed copy of a file for both documents. The two are
 * different widths, so as the window is dragged each document's look at that
 * shared copy throws away what the other had worked out, and both are laid out
 * whole on every step: the homepage, with the Rift demo framed in it, spent
 * about 93ms a step on that, and 18ms without it (2026-12-25).
 *
 * Chrome makes a copy the first time a document changes a sheet, so adding an
 * empty rule and taking it away again is enough, and it changes nothing that
 * is drawn. Sheets that arrive with a later chunk are given the same as they
 * load. scripts/validate-resize-rules.mjs holds every frame the site draws to
 * this.
 */
const owned = new WeakSet<CSSStyleSheet>();
const watched = new WeakSet<Document>();

function own(sheet: CSSStyleSheet | null) {
  if (!sheet || owned.has(sheet)) return;
  owned.add(sheet);
  try {
    sheet.deleteRule(sheet.insertRule("x-own-sheet {}", sheet.cssRules.length));
  } catch {
    /* A sheet from another origin cannot be read or changed, and is left shared. */
  }
}

/** Call it once a frame has loaded; calling it again costs nothing. */
export function ownFrameSheets(doc: Document) {
  for (const sheet of doc.styleSheets) own(sheet);
  if (watched.has(doc)) return;
  watched.add(doc);
  /* A stylesheet's load does not bubble, so it is heard on the way down. */
  doc.addEventListener("load", (event) => own((event.target as Partial<HTMLLinkElement> | null)?.sheet ?? null), true);
}
