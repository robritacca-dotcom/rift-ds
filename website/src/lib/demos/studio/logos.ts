/**
 * Fernwork Studio's clients' marks: a fictional logo for each fictional client
 * (data/studio-ledger.ts), drawn here as a small SVG, a coloured tile with one
 * simple glyph. Each is its own subject, a company's mark, not a stand-in
 * photograph, so it is sanctioned in scripts/validate-demo-images.mjs. Shown
 * through Avatar's square shape, the library's organisation mark. Every name and
 * mark is invented.
 */

const tile = (fill: string, glyph: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="${fill}"/><g fill="#fff" stroke="#fff" stroke-linecap="round" stroke-linejoin="round">${glyph}</g></svg>`)}`;

/** Each client's mark, by its id. */
export const STUDIO_LOGOS: Readonly<Record<string, string>> = {
  /* Harbour & Pine: a pine. */
  "CL-01": tile("#1F3A5F", `<path stroke="none" d="M20 7l8 11h-4l6 9H10l6-9h-4z"/><rect stroke="none" x="18.5" y="27" width="3" height="6"/>`),
  /* Lumen Bakery Co.: a rising sun. */
  "CL-02": tile("#C9822A", `<circle stroke="none" cx="20" cy="24" r="6"/><path fill="none" stroke-width="2.4" d="M20 11v4M11 15l3 3M29 15l-3 3M8 24h4M28 24h4M9 31h22"/>`),
  /* Northvale Rowing Club: two waves. */
  "CL-03": tile("#2B6CB0", `<path fill="none" stroke-width="2.6" d="M8 17c3-3 5-3 8 0s5 3 8 0 5-3 8 0M8 25c3-3 5-3 8 0s5 3 8 0 5-3 8 0"/>`),
  /* Tinder Lane Books: an open book. */
  "CL-04": tile("#8B3A2E", `<path fill="none" stroke-width="2.4" d="M20 13c-3-2-7-3-11-2v16c4-1 8 0 11 2 3-2 7-3 11-2V11c-4-1-8 0-11 2zM20 13v16"/>`),
  /* Saltmarsh Coffee: a bean. */
  "CL-05": tile("#5B4636", `<ellipse stroke="none" cx="20" cy="20" rx="8" ry="11" transform="rotate(30 20 20)"/><path fill="none" stroke="#5B4636" stroke-width="2" d="M15 12c6 5 0 11 10 16"/>`),
  /* Bramble Learning: a leaf. */
  "CL-06": tile("#6B2D5C", `<path stroke="none" d="M30 9C17 9 10 16 10 27c0 2 1 4 1 4 2-1 4-1 6-1 9 0 13-9 13-21z"/><path fill="none" stroke="#6B2D5C" stroke-width="1.8" d="M12 30c5-7 9-11 14-15"/>`),
  /* Quillfern Press: a quill. */
  "CL-07": tile("#2F5D50", `<path stroke="none" d="M31 8c-9 1-16 7-18 17l-1 5 3-1c9-3 15-11 16-21z"/><path fill="none" stroke-width="2" d="M9 33l9-9"/>`),
  /* Riverstone Physio: stacked stones. */
  "CL-08": tile("#3D7D8A", `<ellipse stroke="none" cx="20" cy="29" rx="10" ry="4"/><ellipse stroke="none" cx="20" cy="21" rx="7.5" ry="3.4"/><ellipse stroke="none" cx="20" cy="14" rx="5" ry="2.8"/>`),
  /* Atlas Trailworks: two peaks. */
  "CL-09": tile("#4A5D23", `<path stroke="none" d="M6 31l10-16 6 9 4-5 8 12z"/>`),
  /* Wren & Willow Florals: a flower. */
  "CL-10": tile("#B8577A", `<circle stroke="none" cx="20" cy="13" r="5"/><circle stroke="none" cx="27" cy="20" r="5"/><circle stroke="none" cx="20" cy="27" r="5"/><circle stroke="none" cx="13" cy="20" r="5"/><circle stroke="none" fill="#B8577A" cx="20" cy="20" r="3"/>`),
  /* Cobalt Harbour Clinic: a cross. */
  "CL-11": tile("#1E4FA3", `<path stroke="none" d="M16 9h8v7h7v8h-7v7h-8v-7H9v-8h7z"/>`),
  /* Meadowlark Theatre: an arch and its stage. */
  "CL-12": tile("#7A2E3A", `<path fill="none" stroke-width="2.6" d="M10 31V19a10 10 0 0 1 20 0v12M7 31h26"/><path stroke="none" d="M14 31V21a6 6 0 0 1 12 0v10z"/>`),
  /* Fieldnote Cartography: a compass star. */
  "CL-13": tile("#8A6D3B", `<path stroke="none" d="M20 7l3 10 10 3-10 3-3 10-3-10-10-3 10-3z"/>`),
  /* Copperkettle Brewing: a kettle. */
  "CL-14": tile("#A65A1C", `<path stroke="none" d="M12 18h16l-2 13H14z"/><path fill="none" stroke-width="2.4" d="M15 18c0-4 2-6 5-6s5 2 5 6M28 21c3 0 4 2 4 4s-2 3-4 3"/>`),
};

/** A client's mark, or undefined for one without a drawn mark (its initials stand in). */
export const studioLogo = (clientId: string): string | undefined => STUDIO_LOGOS[clientId];
