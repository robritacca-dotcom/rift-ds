"use client";

/**
 * The templates' top bar: the library's AppToolbar, handed to TemplateShell
 * as its `toolbar`, so AppLayout seats it as it seats any app's bar (the
 * flush app bar above the page, across the inset surface, at the top of the
 * floating column). One component, so every template's bar is the same bar,
 * in the order AppToolbar sets: the page's trail, space, the search (at
 * the start in floating), the icon controls and the AI button.
 *
 * The search opens the site's command palette; the bell opens a
 * notification panel whose See all goes to the notifications block, and the
 * gear goes to the settings block, so a template shows where those pages
 * land. A template passes how its AI button opens its chat, and
 * `searchGlass` when its stage runs under the bar (the analytics map).
 *
 * The trail is the template's `breadcrumb` on TemplateShell. In flush and inset
 * it leads the bar and moves into the page header when the bar is too tight to
 * show it whole (`leadingOverflow="page"`; the page header takes
 * `breadcrumbFromBar={useTrailInBar()}`). Floating keeps it in the page header.
 */

import { useContext, type MouseEventHandler, type ReactNode } from "react";
import Link from "next/link";
import { AppToolbar, type AppToolbarAction, type AppToolbarSecondaryAction } from "rift-ds/components/AppToolbar/AppToolbar";
import { Breadcrumb } from "rift-ds/components/Breadcrumb/Breadcrumb";
import type { AgentStatusState } from "rift-ds/components/AgentStatus/AgentStatusPatterns";
import { openSitePalette } from "@/components/SitePalette/palette-bus";
import { useDemoNotifications } from "@/components/AppToolbarDemo/useDemoNotifications";
import { TemplateShellContext, TemplateTrailContext } from "./context";

export default function TemplateToolbar({
  onChat,
  chatState,
  chatExpanded,
  chatLabel,
  chatIcon,
  searchGlass,
  onSearch = openSitePalette,
  actions,
  secondaryAction,
}: {
  /** Opens the screen's chat. A screen with no assistant yet passes none, and the bar draws no AI button. */
  onChat?: MouseEventHandler<HTMLButtonElement>;
  /** What the template's agent is doing, shown on the AI button. */
  chatState?: AgentStatusState;
  /** Whether the template's chat is open. */
  chatExpanded?: boolean;
  /** The AI button's label, when it is not the default. */
  chatLabel?: string;
  /** The AI button's glyph or mark, when it is not the default. */
  chatIcon?: ReactNode;
  /** Frosts the search, for a template whose stage runs under the bar. */
  searchGlass?: boolean;
  /** Opens the screen's search: the site's command palette by default. */
  onSearch?: () => void;
  /** The icon controls, when the screen has its own: the notifications, help and settings otherwise. */
  actions?: AppToolbarAction[];
  /** A secondary button before the AI button, such as the Rift demo's MCP. */
  secondaryAction?: AppToolbarSecondaryAction;
}) {
  const notifications = useDemoNotifications({ seeAllHref: "/blocks/notifications/preview" });
  const trail = useContext(TemplateTrailContext);
  const layout = useContext(TemplateShellContext);
  /* Floating keeps the trail in the page header, with the search leading the bar. */
  const lead = layout !== "floating" ? trail : undefined;
  return (
    <AppToolbar
      leading={lead ? <Breadcrumb items={lead} linkComponent={Link} /> : undefined}
      leadingOverflow={lead ? "page" : undefined}
      /* Flush and inset carry the search at the end, beside the controls, as the site's header does; floating leads its bar with it. */
      searchPlacement={layout === "floating" ? "start" : "end"}
      onSearch={onSearch}
      searchGlass={searchGlass}
      actions={
        actions ?? [
          notifications.action,
          { id: "help", icon: "help", label: "Help" },
          { id: "settings", icon: "settings", label: "Settings", href: "/blocks/settings/preview" },
        ]
      }
      linkComponent={Link}
      secondaryAction={secondaryAction}
      onChat={onChat}
      chatLabel={chatLabel}
      chatIcon={chatIcon}
      chatState={chatState}
      chatExpanded={chatExpanded}
    />
  );
}
