"use client";

/**
 * Each block's own page, imported straight from the files the init bin
 * ships, so the preview on the site and the file a consumer gets are the
 * same file. Keyed by block name, and a block's second page by its
 * key in the registry; scripts/validate-blocks.mjs
 * holds the keys to the registry in both directions.
 *
 * Each loads on its own, so one block's preview never downloads the others:
 * Next splits a dynamic import only inside a client component, which is why
 * the page asks for a block by key through BlockPage.
 */

import type { ComponentType } from "react";
import dynamic from "next/dynamic";

const BLOCK_PREVIEWS: Record<string, ComponentType> = {
  "app-shell": dynamic(() => import("../../../src/cli/templates/blocks/app/starter/page")),
  dashboard: dynamic(() => import("../../../src/cli/templates/blocks/app/dashboard/page")),
  analytics: dynamic(() => import("../../../src/cli/templates/blocks/app/analytics/page")),
  list: dynamic(() => import("../../../src/cli/templates/blocks/app/list/page")),
  calendar: dynamic(() => import("../../../src/cli/templates/blocks/app/calendar/page")),
  roadmap: dynamic(() => import("../../../src/cli/templates/blocks/app/roadmap/page")),
  chat: dynamic(() => import("../../../src/cli/templates/blocks/app/chat/page")),
  settings: dynamic(() => import("../../../src/cli/templates/blocks/app/settings/page")),
  notifications: dynamic(() => import("../../../src/cli/templates/blocks/app/notifications/page")),
  permissions: dynamic(() => import("../../../src/cli/templates/blocks/app/permissions/page")),
  activity: dynamic(() => import("../../../src/cli/templates/blocks/app/activity/page")),
  "sign-in": dynamic(() => import("../../../src/cli/templates/blocks/app/sign-in/page")),
  "sign-up": dynamic(() => import("../../../src/cli/templates/blocks/app/sign-up/page")),
  "sign-in-split": dynamic(() => import("../../../src/cli/templates/blocks/app/sign-in-split/page")),
  "shader-scene": dynamic(() => import("../../../src/cli/templates/blocks/app/shader/page")),
  docs: dynamic(() => import("../../../src/cli/templates/blocks/app/guide/page")),
  "docs-front": dynamic(() => import("../../../src/cli/templates/blocks/app/docs/page")),
  landing: dynamic(() => import("../../../src/cli/templates/blocks/app/landing/page")),
  pricing: dynamic(() => import("../../../src/cli/templates/blocks/app/pricing/page")),
};

/** One page of a block, by its key. */
export function BlockPage({ pageKey }: { pageKey: string }) {
  const Page = BLOCK_PREVIEWS[pageKey];
  return <Page />;
}
