"use client";

/**
 * A demo's link. A link to a record (an order, a customer, an invoice, a
 * project) opens it in the panel beside the page, wherever the
 * link is drawn; the panel's own button goes on to the record's page. Its
 * address stays the page's, so a new tab, a copied link and a press with a
 * modifier all go there. Any other link is Next.js's.
 */

import * as React from "react";
import NextLink from "next/link";
import type { LinkComponentProps } from "rift-ds/behaviors/LinkProvider";

/** Opens the record an address names in the panel; false when it names none, or is the page already on screen. */
export const OpenRecordContext = React.createContext<(href: string) => boolean>(() => false);

export function RecordLink({ onClick, href, ...rest }: LinkComponentProps) {
  const openRecord = React.useContext(OpenRecordContext);
  return (
    <NextLink /* reach: control record.panel */
      {...rest}
      href={href}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (openRecord(href)) event.preventDefault();
      }}
    />
  );
}
