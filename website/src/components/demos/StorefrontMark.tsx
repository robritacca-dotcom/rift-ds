/**
 * A storefront's mark for the rail and its table: the company's own logo in the seat and the soft
 * tile an AppSidebar row's `accent` draws, in its brand colour (the page's ink for a
 * black-and-white brand), or a globe for the business's own website. The logos are
 * Simple Icons' (CC0) and the companies' trademarks, shown only beside their names.
 */
import type { CSSProperties } from "react";
import { siBigcommerce, siEbay, siEtsy, siFacebook, siInstagram, siPinterest, siShopify, siTiktok, siWoocommerce } from "simple-icons";
import { Icon } from "rift-ds/components/Icon/Icon";
import { DIRECT_SALES } from "@/lib/demos/rift-catalogue";

const LOGOS: Record<string, { path: string; colour: string; wordmark?: true }> = {
  Shopify: { path: siShopify.path, colour: `#${siShopify.hex}` },
  "TikTok Shop": { path: siTiktok.path, colour: "var(--color-text-primary)" },
  Instagram: { path: siInstagram.path, colour: `#${siInstagram.hex}` },
  Etsy: { path: siEtsy.path, colour: `#${siEtsy.hex}` },
  Pinterest: { path: siPinterest.path, colour: `#${siPinterest.hex}` },
  Facebook: { path: siFacebook.path, colour: `#${siFacebook.hex}` },
  WooCommerce: { path: siWoocommerce.path, colour: `#${siWoocommerce.hex}`, wordmark: true },
  BigCommerce: { path: siBigcommerce.path, colour: "var(--color-text-primary)" },
  eBay: { path: siEbay.path, colour: `#${siEbay.hex}`, wordmark: true },
};

/** Where no icon seat sizes it: `title` stands before a title and the line under it, `row` leads a table's row, `line` sits in a line of text. */
export type MarkSize = "title" | "row" | "line";
export const MARK_STEP = { title: "1200", row: "800", line: "500" } as const;

export function StorefrontMark({ name, size }: { name: string; size?: MarkSize }) {
  const logo = LOGOS[name];
  const seat = {
    ...(size ? {} : { "--ds-icon-tile-size": "var(--icon-size)" }),
    /* A wordmark takes more of the tile, to be read. */
    ...(logo?.wordmark ? { "--ds-icon-glyph-share": "0.86" } : {}),
  } as CSSProperties;
  const step = size && MARK_STEP[size];
  return logo ? (
    <Icon path={logo.path} tile inline tileColor={logo.colour} size={step} style={seat} />
  ) : (
    <Icon name={name === DIRECT_SALES ? "handshake" : "language"} tile inline accent="cobalt" size={step} style={seat} />
  );
}
