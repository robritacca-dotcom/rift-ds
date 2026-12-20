/**
 * Fernwork Studio's clients' marks: a fictional logo for each fictional client
 * (data/studio-ledger.ts), drawn here as a small SVG. Real companies' logos do
 * not match each other, so these do not share a tile: each brings its own
 * outline (a crest, a roundel, a label, initials, a bare symbol), colours and
 * weight, and leaves the rest of its box clear. One drawn without a ground uses
 * mid tones that read on a light page and a dark one. Each is its own subject, a
 * company's mark, not a stand-in photograph, so it is sanctioned in
 * scripts/validate-demo-images.mjs. Shown through ClientMark, which draws no box
 * behind it. Every name and mark is invented.
 */

import type { IconAccent } from "rift-ds/components/Icon/Icon";

const mark = (drawing: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">${drawing}</svg>`)}`;

/* Letters are set in faces every system has, since an image cannot load the page's fonts. */
const SERIF = `font-family="Georgia,'Times New Roman',serif" text-anchor="middle"`;
const SANS = `font-family="Arial,Helvetica,sans-serif" text-anchor="middle"`;

/** Each client's mark, by its id; a business that may become one (STUDIO_PROSPECTS), by its name, since it has no id until it does. */
export const STUDIO_LOGOS: Readonly<Record<string, string>> = {
  /* Harbour & Pine: its initials in a serif on a cream card. */
  "CL-01": mark(`<rect x="1" y="5" width="38" height="30" fill="#F3EBDD"/><text x="20" y="25" font-size="14" font-weight="700" fill="#1F3A5F" ${SERIF}>H&amp;P</text>`),
  /* Lumen Bakery Co.: a sunburst seal. */
  "CL-02": mark(`<path fill="#E0982F" d="M20 0l4 6 6.5-3.2 .8 7.2 7.2.8L35.5 17 40 20l-4.5 4 3 5.2-7.2 1.6-.8 7.200L24 35l-4 5-4-5-6.5 3-.8-7.2-7.2-1.600L4.5 24 0 20l4.5-3-3-6.2 7.2-.8.8-7.200L16 6z"/><circle cx="20" cy="20" r="10.5" fill="#FFF6E3"/><path fill="#B4661A" d="M12 23a8 8 0 0 1 16 0z"/>`),
  /* Northvale Rowing Club: a crest with crossed oars. */
  "CL-03": mark(`<path fill="#1D3F73" stroke="#C9D6E8" stroke-width="1.6" d="M5 2h30v18c0 9-7 14-15 18C12 34 5 29 5 20z"/><path fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" d="M13 11l15 17M27 11L12 28"/><ellipse cx="13" cy="11" rx="2.4" ry="4.2" fill="#E5484D" transform="rotate(-41 13 11)"/><ellipse cx="27" cy="11" rx="2.4" ry="4.2" fill="#E5484D" transform="rotate(41 27 11)"/>`),
  /* Tinder Lane Books: a bookmark with its T. */
  "CL-04": mark(`<path fill="#C2402F" d="M9 1h22v38l-11-8-11 8z"/><text x="20" y="23" font-size="20" font-weight="700" fill="#fff" ${SERIF}>T</text>`),
  /* Saltmarsh Coffee: a roundel with an off-centre bean. */
  "CL-05": mark(`<circle cx="20" cy="20" r="19" fill="#6B4A35"/><circle cx="20" cy="20" r="15.5" fill="none" stroke="#E9D8C3" stroke-width="1.2"/><ellipse cx="20" cy="20" rx="6.5" ry="10" fill="#E9D8C3" transform="rotate(35 20 20)"/><path fill="none" stroke="#6B4A35" stroke-width="1.8" d="M25 13c-1 6-8 7-10 14"/>`),
  /* Bramble Learning: a lowercase b whose bowl holds a berry. */
  "CL-06": mark(`<path fill="none" stroke="#B5479B" stroke-width="6.5" stroke-linecap="round" d="M11 5v21"/><circle cx="21" cy="25" r="10" fill="none" stroke="#B5479B" stroke-width="6.5"/><circle cx="21" cy="25" r="3.4" fill="#F0883E"/>`),
  /* Quillfern Press: an italic wordmark cut to its initials, on a narrow label. */
  "CL-07": mark(`<rect y="9" width="40" height="22" rx="2" fill="#24594B"/><text x="19.5" y="26" font-size="19" font-style="italic" fill="#E6F0DC" ${SERIF}>Qf</text>`),
  /* Riverstone Physio: three river stones, none quite centred. */
  "CL-08": mark(`<ellipse cx="19" cy="31" rx="17" ry="7" fill="#2F8296"/><ellipse cx="23" cy="20" rx="12" ry="5.5" fill="#4FA9B8"/><ellipse cx="18" cy="10.5" rx="8" ry="4.5" fill="#8CCBD1"/>`),
  /* Atlas Trailworks: a trail-marker hexagon with a lit peak. */
  "CL-09": mark(`<path fill="#3F5A2A" d="M20 0l17.3 10v20L20 40 2.7 30V10z"/><circle cx="27" cy="13" r="3.5" fill="#F2C14E"/><path fill="#DDE5CF" d="M6 29l11-17 11 17z"/><path fill="#9DB27F" d="M17 12l11 17H17zM22 29l6-9 6 9z"/>`),
  /* Wren & Willow Florals: a loose bloom on a stem. */
  "CL-10": mark(`<path fill="none" stroke="#5C9A61" stroke-width="2.4" stroke-linecap="round" d="M19 18c2 8 1 14-3 21"/><path fill="#5C9A61" d="M19 31c3-6 8-8 14-7-2 6-8 9-14 7z"/><g fill="#E37FA3"><ellipse cx="19" cy="6.5" rx="4.5" ry="6"/><ellipse cx="27.5" cy="12.5" rx="4.5" ry="6" transform="rotate(72 27.5 12.5)"/><ellipse cx="24" cy="22" rx="4.5" ry="6" transform="rotate(144 24 22)"/><ellipse cx="14" cy="22" rx="4.5" ry="6" transform="rotate(216 14 22)"/><ellipse cx="10.5" cy="12.5" rx="4.5" ry="6" transform="rotate(288 10.5 12.5)"/></g><circle cx="19" cy="14.5" r="3.8" fill="#F6C453"/>`),
  /* Cobalt Harbour Clinic: a cross of two overlapping bars. */
  "CL-11": mark(`<rect x="13" y="2" width="14" height="36" rx="7" fill="#2F6BDB"/><rect x="2" y="13" width="36" height="14" rx="7" fill="#6FB1F5"/><rect x="13" y="13" width="14" height="14" fill="#1B479E"/>`),
  /* Meadowlark Theatre: a poster M that runs off its edges. */
  "CL-12": mark(`<rect width="40" height="40" fill="#8E2436"/><path fill="#F4C430" d="M-2 42V4h10l12 18L32 4h10v38h-9V19L22 35h-4L7 19v23z"/>`),
  /* Fieldnote Cartography: a compass, its needle off north. */
  "CL-13": mark(`<circle cx="20" cy="20" r="17.5" fill="none" stroke="#A98A55" stroke-width="2.2"/><g transform="rotate(32 20 20)"><path fill="#D9573F" d="M20 5l5 15H15z"/><path fill="#A98A55" d="M20 35l5-15H15z"/></g><circle cx="20" cy="20" r="2" fill="#fff"/>`),
  /* Copperkettle Brewing: an oval bottle label. */
  "CL-14": mark(`<ellipse cx="20" cy="20" rx="20" ry="14" fill="#B5652B"/><ellipse cx="20" cy="20" rx="17" ry="11" fill="none" stroke="#FBE7CF" stroke-width="1.2"/><text x="20" y="25.5" font-size="15" font-weight="700" fill="#FBE7CF" ${SERIF}>CK</text>`),
  /* Juniper Row Interiors: light initials in a thin frame. */
  "Juniper Row Interiors": mark(`<rect x="4" y="1.5" width="32" height="37" fill="none" stroke="#7F8FA9" stroke-width="2"/><text x="20" y="26" font-size="17" fill="#7F8FA9" ${SANS}>JR</text>`),
  /* Foxglove Veterinary: a paw on its own. */
  "Foxglove Veterinary": mark(`<g fill="#A95CA0"><path d="M20 19c6 0 12 7 12 13 0 5-6 5-12 4-6 1-12 1-12-4 0-6 6-13 12-13z"/><ellipse cx="6" cy="18" rx="4" ry="5.5" transform="rotate(-25 6 18)"/><ellipse cx="14.5" cy="9" rx="4" ry="6"/><ellipse cx="25.5" cy="9" rx="4" ry="6"/><ellipse cx="34" cy="18" rx="4" ry="5.5" transform="rotate(25 34 18)"/></g>`),
  /* Kettleby Cycles: a bicycle in one line. */
  "Kettleby Cycles": mark(`<g fill="none" stroke="#2C9A7E" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="26" r="7.5"/><circle cx="31" cy="26" r="7.5"/><path d="M9 26l6-13h12l4 13M15 13l5 13h-11M20 26l7-13M25 8h5"/></g>`),
  /* Marrow & Thyme: a lowercase lockup on a pill. */
  "Marrow & Thyme": mark(`<rect y="10" width="40" height="20" rx="10" fill="#A8482E"/><text x="20" y="24.5" font-size="14" font-weight="700" fill="#FFF1E2" ${SANS}>m&amp;t</text>`),
  /* Paper Lantern Films: a ribbed lantern. */
  "Paper Lantern Films": mark(`<path fill="none" stroke="#C9973F" stroke-width="2.4" stroke-linecap="round" d="M20 1v5M20 33v6M14 6h12M14 33h12"/><ellipse cx="20" cy="19.5" rx="16" ry="12.5" fill="#D0404F"/><path fill="none" stroke="#F7B5A6" stroke-width="1.4" d="M20 7v25M13 8.500c-5 7-5 15 0 22M27 8.500c5 7 5 15 0 22"/>`),
  /* Stonecrop Gardens: two leaves in two greens. */
  "Stonecrop Gardens": mark(`<path fill="#5E9A3A" d="M19 27C7 27 1 19 1 6c12 0 18 8 18 21z"/><path fill="#9CC25B" d="M21 32c0-10 6-17 18-17 0 11-7 17-18 17z"/><path fill="none" stroke="#5E9A3A" stroke-width="3" stroke-linecap="round" d="M20 26v12"/>`),
};

/** A client's mark, or undefined for one without a drawn mark (its initials stand in). */
export const studioLogo = (client: string): string | undefined => STUDIO_LOGOS[client];

/**
 * A client's row in the rail: AppSidebar's accent tile, as the analytics
 * template lists its sites. A logo is drawn for a table or a page; at the
 * rail's icon size a tile is what stays readable.
 */
const CLIENT_TILES: Readonly<Record<string, { icon: string; accent: IconAccent }>> = {
  "CL-01": { icon: "chair", accent: "cobalt" },
  "CL-02": { icon: "bakery_dining", accent: "gold" },
  "CL-03": { icon: "rowing", accent: "coral" },
  "CL-04": { icon: "menu_book", accent: "violet" },
  "CL-05": { icon: "local_cafe", accent: "amber" },
  "CL-06": { icon: "school", accent: "violet" },
  "CL-07": { icon: "edit_note", accent: "mint" },
  "CL-08": { icon: "self_improvement", accent: "mint" },
  "CL-09": { icon: "hiking", accent: "gold" },
  "CL-10": { icon: "local_florist", accent: "coral" },
  "CL-11": { icon: "medical_services", accent: "cobalt" },
  "CL-12": { icon: "theater_comedy", accent: "coral" },
  "CL-13": { icon: "map", accent: "cobalt" },
  "CL-14": { icon: "sports_bar", accent: "amber" },
};

/** One a visit added has no tile of its own yet. */
export const clientTile = (client: string) => CLIENT_TILES[client] ?? { icon: "storefront", accent: "cobalt" as const };
