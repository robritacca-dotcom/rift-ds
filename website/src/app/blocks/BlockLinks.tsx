"use client";

/* A block's links are written for the app it lands in: the docs block's
   Installation card goes to /guide, its breadcrumb to /docs, the app
   shell's bell to `notifications` beside whatever page it is on. On the
   site those paths are other pages, or none, so a block's preview hands its
   library components a link that sends each block's route, written either
   way and with its hash kept, to that page's preview, and leaves every
   other href alone. */

import Link from "next/link";
import { forwardRef } from "react";
import { LinkProvider, type LinkComponentProps } from "rift-ds/behaviors/LinkProvider";
import { blockPages, blockPreviewPath, blocks } from "@/data/blocks";

const PREVIEW_BY_ROUTE = new Map(blocks.flatMap((block) => blockPages(block).map(({ route }) => [route.slice(1), blockPreviewPath(block.name, route)])));

const previewOf = (href: string) => {
  const [path, hash] = href.split("#");
  const preview = PREVIEW_BY_ROUTE.get(path.replace(/^\//, ""));
  return preview ? `${preview}${hash ? `#${hash}` : ""}` : href;
};

const PreviewLink = forwardRef<HTMLAnchorElement, LinkComponentProps>(function PreviewLink({ href, ...rest }, ref) {
  return <Link ref={ref} href={previewOf(href)} {...rest} />;
});

export function BlockLinks({ children }: { children: React.ReactNode }) {
  return <LinkProvider linkComponent={PreviewLink}>{children}</LinkProvider>;
}
