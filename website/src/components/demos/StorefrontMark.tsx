/**
 * A storefront's mark for the rail: the company's own logo in the seat and the soft
 * tile an AppSidebar row's `accent` draws, in its brand colour (the page's ink for a
 * black-and-white brand), or a globe for the business's own website. The logos are
 * Simple Icons' (CC0) and the companies' trademarks, shown only beside their names.
 */
import type { CSSProperties } from "react";
import { siEbay, siInstagram, siShopify, siTiktok } from "simple-icons";
import { Icon } from "rift-ds/components/Icon/Icon";
import styles from "./StorefrontMark.module.css";

const LOGOS: Record<string, { path: string; colour: string; wordmark?: true }> = {
  Shopify: { path: siShopify.path, colour: `#${siShopify.hex}` },
  "TikTok Shop": { path: siTiktok.path, colour: "var(--color-text-primary)" },
  Instagram: { path: siInstagram.path, colour: `#${siInstagram.hex}` },
  eBay: { path: siEbay.path, colour: `#${siEbay.hex}`, wordmark: true },
};

export function StorefrontMark({ name }: { name: string }) {
  const logo = LOGOS[name];
  if (!logo) return <Icon name="language" tile inline accent="cobalt" className={styles.globe} />;
  return (
    <span className={styles.tile} style={{ "--storefront": logo.colour } as CSSProperties} aria-hidden="true">
      <svg viewBox="0 0 24 24" className={logo.wordmark ? `${styles.logo} ${styles.wordmark}` : styles.logo}>
        <path d={logo.path} />
      </svg>
    </span>
  );
}
