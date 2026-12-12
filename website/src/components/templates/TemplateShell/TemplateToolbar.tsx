"use client";

/**
 * The app-shell templates' top bar: the library's AppToolbar inside the
 * templates' StickyTopBar, which keeps it pinned with its fill and blur, in
 * the floating and inset layouts (flush seats it in the shell's app bar;
 * see below).
 * One component, so every template's bar is the same bar, in the order
 * AppToolbar sets: the search, space, the icon controls and the AI button.
 *
 * The search opens the site's command palette; the bell opens a
 * notification panel whose See all goes to the notifications block, and
 * the gear goes to the settings block, so a template shows where those
 * pages land. A template passes how its AI button opens its chat, and
 * `searchGlass` when its stage runs under the bar (the analytics map).
 *
 * When the shell draws the bar above the page (the flush and inset
 * layouts' app bar), the shell hands it a seat and the bar portals there,
 * unpinned: the seat itself holds still while the page scrolls under it.
 * There the page's trail (the template's `breadcrumb` on TemplateShell)
 * leads the bar and the search holds the bar's middle; the page header's
 * own trail gives way to it (TemplateShell.module.css).
 */

import { useContext, type MouseEventHandler } from "react";
import { createPortal } from "react-dom";
import { AppToolbar } from "rift-ds/components/AppToolbar/AppToolbar";
import { Breadcrumb, type BreadcrumbItem } from "rift-ds/components/Breadcrumb/Breadcrumb";
import { useShellHydrated, useTemplateDensity } from "./useTemplateLayout";
import { TEMPLATE_DENSITIES } from "@/lib/templateLayout";
import type { AgentStatusState } from "rift-ds/components/AgentStatus/AgentStatusPatterns";
import { openSitePalette } from "@/components/SitePalette/palette-bus";
import { useDemoNotifications } from "@/components/AppToolbarDemo/useDemoNotifications";
import StickyTopBar from "./StickyTopBar";
import { TemplateAppBarSlotContext, TemplateTrailContext } from "./context";
import styles from "./TemplateShell.module.css";

/**
 * The bar as placeholders at both densities, for the moment before the
 * screen hydrates: the shell shows the one the root layout's pre-paint mark
 * names (TemplateShell.module.css). Its shape is the bar's own: the search,
 * the three icon controls and the AI button, led by the page's trail (drawn
 * as it is, from the first paint) when the bar sits above the page.
 */
export function TemplateToolbarSkeleton({ band = false, trail }: { band?: boolean; trail?: BreadcrumbItem[] }) {
  return (
    <div className={styles.templateToolbar}>
      {TEMPLATE_DENSITIES.map(({ value }) => (
        <AppToolbar
          key={value}
          loading
          size={value}
          className={value === "compact" ? styles.pendingCompact : styles.pendingDefault}
          leading={band && trail ? <Breadcrumb items={trail} /> : undefined}
          searchPlacement={band ? "center" : "start"}
          onSearch={noop}
          actions={SKELETON_ACTIONS}
          onChat={noop}
        />
      ))}
    </div>
  );
}

const noop = () => {};
const SKELETON_ACTIONS = [
  { id: "notifications", icon: "notifications", label: "Notifications" },
  { id: "help", icon: "help", label: "Help" },
  { id: "settings", icon: "settings", label: "Settings" },
];

export default function TemplateToolbar({
  onChat,
  chatState,
  chatExpanded,
  searchGlass,
  onSearch = openSitePalette,
}: {
  /** Opens the template's chat. */
  onChat: MouseEventHandler<HTMLButtonElement>;
  /** What the template's agent is doing, shown on the AI button. */
  chatState?: AgentStatusState;
  /** Whether the template's chat is open. */
  chatExpanded?: boolean;
  /** Frosts the search, for a template whose stage runs under the bar. */
  searchGlass?: boolean;
  /** Opens the screen's search: the site's command palette by default; the Rift demo opens its own. */
  onSearch?: () => void;
}) {
  const notifications = useDemoNotifications({ seeAllHref: "/docs/blocks/notifications" });
  const appBarSlot = useContext(TemplateAppBarSlotContext);
  const trail = useContext(TemplateTrailContext);
  /* Above the page the bar leads with the trail and centres its search; in
     the page the page header keeps its trail. */
  const inBand = Boolean(appBarSlot);
  const density = useTemplateDensity();
  const hydrated = useShellHydrated();
  /* Until the screen hydrates the stored density is unknown, so the bar is
     placeholders at both, as the rail is (TemplateShell), seated in the
     page; in a stored flush layout the shell hides this one and shows its
     own in the app bar band. */
  if (!hydrated) return <StickyTopBar><TemplateToolbarSkeleton /></StickyTopBar>;
  const bar = (
    <div className={styles.templateToolbar}>
      <AppToolbar
        leading={inBand && trail ? <Breadcrumb items={trail} /> : undefined}
        searchPlacement={inBand ? "center" : "start"}
        onSearch={onSearch}
        searchGlass={searchGlass}
        size={density}
        actions={[
          notifications.action,
          { id: "help", icon: "help", label: "Help" },
          { id: "settings", icon: "settings", label: "Settings", href: "/docs/blocks/settings" },
        ]}
        onChat={onChat}
        chatState={chatState}
        chatExpanded={chatExpanded}
      />
    </div>
  );
  if (appBarSlot) return createPortal(bar, appBarSlot);
  return <StickyTopBar>{bar}</StickyTopBar>;
}
