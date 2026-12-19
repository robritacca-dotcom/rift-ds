/**
 * Each block's own page, imported straight from the files the init bin
 * ships, so the preview on the site and the file a consumer gets are the
 * same file. Keyed by block name; scripts/validate-blocks.mjs holds the
 * keys to the registry in both directions.
 */

import type { ComponentType } from "react";
import AppShellBlock from "../../../src/cli/templates/blocks/app/starter/page";
import DashboardBlock from "../../../src/cli/templates/blocks/app/dashboard/page";
import SettingsBlock from "../../../src/cli/templates/blocks/app/settings/page";
import PlannerBlock from "../../../src/cli/templates/blocks/app/planner/page";
import NotificationsBlock from "../../../src/cli/templates/blocks/app/notifications/page";
import PermissionsBlock from "../../../src/cli/templates/blocks/app/permissions/page";
import ActivityBlock from "../../../src/cli/templates/blocks/app/activity/page";
import SignInBlock from "../../../src/cli/templates/blocks/app/sign-in/page";
import SignUpBlock from "../../../src/cli/templates/blocks/app/sign-up/page";
import ShaderSceneBlock from "../../../src/cli/templates/blocks/app/shader/page";
import DocsBlock from "../../../src/cli/templates/blocks/app/guide/page";
import DocsIndexBlock from "../../../src/cli/templates/blocks/app/docs/page";
import LandingBlock from "../../../src/cli/templates/blocks/app/landing/page";
import PricingBlock from "../../../src/cli/templates/blocks/app/pricing/page";

export const BLOCK_PREVIEWS: Record<string, ComponentType> = {
  "app-shell": AppShellBlock,
  dashboard: DashboardBlock,
  settings: SettingsBlock,
  planner: PlannerBlock,
  notifications: NotificationsBlock,
  permissions: PermissionsBlock,
  activity: ActivityBlock,
  "sign-in": SignInBlock,
  "sign-up": SignUpBlock,
  "shader-scene": ShaderSceneBlock,
  docs: DocsBlock,
  "docs-index": DocsIndexBlock,
  landing: LandingBlock,
  pricing: PricingBlock,
};
