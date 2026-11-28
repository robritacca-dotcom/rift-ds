/**
 * The brand mark's geometry, in one place, read by the BrandMark component.
 * The mark is the brand kit's: a slanted stem between two arms that break
 * away at 45°, drawn whole in one tone.
 *
 * Two copies are hand-mirrored and must move with it:
 * website/public/logos/mark.svg (the static file a lab loads by URL) and
 * the DefaultLogo in the library's AppSidebar, which cannot import from
 * the website. The favicon, the app icon and the share cards are the
 * brand kit's own renders (website/src/app/icon2.svg, apple-icon.png and
 * the opengraph images), so they always show the kit's dark tile.
 */

/** The two arms and the stem, on the kit's 96-unit grid. */
export const BRAND_MARK_PATH =
  "M20.5 31L31.5 25L31.5 50.28L17.78 64L2.22 64L20.5 45.72ZM64.5 31L75.5 25L75.5 45.72L93.78 64L78.22 64L64.5 50.28ZM42 11L54 5L54 85L42 91Z";

/**
 * The view box: a square around the drawing with the margin an icon
 * font's glyph keeps inside its box, so the mark sits in the same bounding
 * box as every icon beside it and never spills past it. The drawing spans
 * 92 by 86 units and is centred in the 104-unit square, which leaves it
 * about 83% of the box, as a Material Symbol fills its own.
 */
export const BRAND_MARK_VIEW_BOX = "-4 -4 104 104";
