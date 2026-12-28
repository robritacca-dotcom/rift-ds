/**
 * A block full screen, rendered from the file the init bin ships, at
 * /blocks/<name>/preview, and a block's second page at its route under that
 * (/blocks/sign-in/preview/sign-up). Chromeless (isChromeless in
 * src/config/chromeless.ts), so the block is the whole page, as it is in the
 * app it lands in. It shows placeholder data in a fictional product, so it
 * is kept out of search and out of the chat corpus: the block's own page is
 * the indexed one.
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HiddenBackground } from "@/components/BlurBackground/BlurBackground";
import { TITLE_TEMPLATE } from "@/config/navigation";
import { BlockPage } from "@/data/block-previews";
import { blockPages, blocks } from "@/data/blocks";
import { BlockLinks } from "../../../BlockLinks";
import { BlockPhone } from "../../../BlockPhone";
import { SampleApp } from "../../../SampleApp";
import s from "../../../preview.module.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return blocks.flatMap((block) =>
    blockPages(block).map(({ route }) => ({ name: block.name, page: route === block.route ? [] : [route.slice(1)] }))
  );
}

type Params = { params: Promise<{ name: string; page?: string[] }> };

async function find({ params }: Params) {
  const { name, page } = await params;
  const block = blocks.find((entry) => entry.name === name);
  const route = page ? `/${page.join("/")}` : block?.route;
  const found = block && blockPages(block).find((entry) => entry.route === route);
  return found ? { block, page: found } : undefined;
}

export async function generateMetadata(props: Params): Promise<Metadata> {
  const found = await find(props);
  if (!found) return {};
  return {
    title: { absolute: TITLE_TEMPLATE.replace("%s", `${found.page.label} preview`) },
    description: found.block.description,
    robots: { index: false, follow: false },
  };
}

/** The blocks that read an app of yours (rift-ds/app) preview over the sample one. */
const READS_AN_APP = new Set(["permissions", "activity"]);

/** The shell's navigation item each block built on it is, for its phone preview's tab bar. */
const SHELL_ITEM: Record<string, string> = {
  "app-shell": "home",
  dashboard: "dashboard",
  notifications: "inbox",
  settings: "settings",
  permissions: "permissions",
  activity: "activity",
};

export default async function BlockPreviewPage(props: Params) {
  const found = await find(props);
  if (!found) notFound();
  const shellItem = SHELL_ITEM[found.block.name];
  let content = <BlockPage pageKey={found.page.key} />;
  if (READS_AN_APP.has(found.block.name)) content = <SampleApp>{content}</SampleApp>;
  if (shellItem) content = <BlockPhone activeKey={shellItem}>{content}</BlockPhone>;
  return (
    <>
      <HiddenBackground />
      {/* data-chat-host: a block with a chat (the dashboard) seats its panel in here, so the site's takeover rule leaves this standing (globals.css). */}
      <div className={s.stage} data-chat-host="">
        <BlockLinks>{content}</BlockLinks>
      </div>
    </>
  );
}
