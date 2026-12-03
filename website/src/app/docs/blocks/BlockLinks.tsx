"use client";

/* A block's links are written for the app it lands in: the docs index
   block's Installation card goes to /guide, the docs block's breadcrumb to
   /docs. On the site those paths are other pages, so a block's preview
   route hands its library components a link that sends each block's route
   to that block's preview instead (read from the blocks registry), and
   leaves every other href alone. Relative and hash links pass through. */

import Link from "next/link";
import { forwardRef } from "react";
import { LinkProvider, type LinkComponentProps } from "rift-ds/behaviors/LinkProvider";
import { blockPreviewPath, blocks } from "@/data/blocks";

const PREVIEW_BY_ROUTE = new Map(blocks.map((block) => [block.route, blockPreviewPath(block.name)]));

const PreviewLink = forwardRef<HTMLAnchorElement, LinkComponentProps>(function PreviewLink({ href, ...rest }, ref) {
  return <Link ref={ref} href={PREVIEW_BY_ROUTE.get(href) ?? href} {...rest} />;
});

export function BlockLinks({ children }: { children: React.ReactNode }) {
  return <LinkProvider linkComponent={PreviewLink}>{children}</LinkProvider>;
}
