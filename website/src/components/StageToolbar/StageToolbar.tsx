"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Breadcrumb } from "rift-ds/components/Breadcrumb/Breadcrumb";
import { Button } from "rift-ds/components/Button/Button";
import { DropdownMenu } from "rift-ds/components/DropdownMenu/DropdownMenu";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import { Badge } from "rift-ds/components/Badge/Badge";
import { getBreadcrumbs } from "@/config/navigation";
import { buildBreadcrumbJsonLd } from "@/lib/structuredData";
import BrandMark from "@/components/BrandMark/BrandMark";
import styles from "./StageToolbar.module.css";

/** One view in the view switch. */
export interface StageToolbarView {
  value: string;
  label: string;
}

export interface StageToolbarProps {
  /** A name beside the brand mark, for a surface that sits in no section
      and so has no breadcrumb trail to name it. */
  title?: string;
  /** A short status word next to the title ("Alpha"), for a surface
      that is live but not finished. */
  badge?: string;
  /** How the surface is left. "close" is the return arrow (an X over an overlay), which goes back to
      wherever the visitor came from (or home, opened cold); "home" is a
      labelled way home for a surface reached by its address alone, where
      "back" would usually mean nowhere. */
  exit?: "close" | "home";
  /** View switch after the trail — omit to render a toolbar with no switch. */
  tabs?: StageToolbarView[];
  /** The active view's value. */
  activeTab?: string;
  /** Called with the picked view's value. */
  onTabChange?: (value: string) => void;
  /** Accessible label for the view switch's button group. */
  switchLabel?: string;
  /** Extra controls for the right side, rendered before the exit —
      the hosting page's own toolbar furniture (the inspect-mode switch). */
  actions?: React.ReactNode;
  /** An extra unlinked crumb after the trail, for an overlay within the
      page (an expanded map's name). Left out of the structured data,
      which describes real pages only. */
  append?: string;
  /** Overrides what the exit button does, and draws it as an X, for a toolbar heading an in-page overlay
      rather than a route: called instead of any navigation. */
  onExit?: () => void;
}

/**
 * The immersive surfaces' header: a slim floating glass pill carrying the
 * brand mark and breadcrumb trail, an optional view switch after the trail (the hosting
 * page decides what it toggles — views, surfaces), and the way out — a
 * full-screen view's toolbar, not the site's full navigation. Pages
 * beneath reserve --layout-stage-clearance (globals.css) of room for it.
 */
export default function StageToolbar({
  title,
  badge,
  exit = "close",
  tabs,
  activeTab,
  onTabChange,
  switchLabel,
  actions,
  append,
  onExit,
}: StageToolbarProps) {
  const pathname = usePathname() ?? "/";
  const items = getBreadcrumbs(pathname);
  const trail = append ? [...items, { label: append }] : items;

  const currentLabel = tabs?.find((tab) => tab.value === activeTab)?.label ?? "";

  const router = useRouter();
  /* The way back to wherever the visitor came from; opened cold
     (a shared link), it goes home. An overlay's toolbar closes the
     overlay instead. */
  const leave = () => {
    if (onExit) onExit();
    else if (window.history.length > 2) router.back();
    else router.push("/");
  };

  return (
    <>
      {/* The pill's twin of the control bar's fade: content scrolling up
          under the toolbar dims into the page floor instead of colliding
          with it. */}
      <div className={styles.fade} aria-hidden="true" />
      <header className={styles.toolbar}>
      <div className={styles.trail}>
        <Link href="/" className={styles.logo} aria-label="Home">
          {/* The inline mark, not the static file: its arms read the
              live brand mark tokens, so an immersive stage that re-themes the
              page (the playground) re-themes the mark with it. */}
          <BrandMark />
        </Link>
        {title && <span className={styles.title}>{title}</span>}
        {badge && <Badge label={badge} variant="info" />}
        {items.length > 0 && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(buildBreadcrumbJsonLd(items)),
            }}
          />
        )}
        {trail.length > 0 && (
          /* Phones lose the trail (the logo is the way up); the
             structured data above stays either way. */
          <span className={styles.crumb}>
            <Breadcrumb items={trail} />
          </span>
        )}
      </div>

      {/* The switch wears the site header's section pills (SiteHeader's
          pills): the passive hover wash, and the action pair on the
          current view, design.md's action selection convention. */}
      {tabs && activeTab && (
        <div className={styles.switch} role="group" aria-label={switchLabel}>
          {tabs.map((tab) => {
            const active = tab.value === activeTab;
            return (
              <button
                key={tab.value}
                type="button"
                className={`${styles.switchButton} ${active ? styles.switchButtonActive : ""}`}
                aria-pressed={active}
                onClick={() => onTabChange?.(tab.value)}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}
      {/* A phone has no room for the pills between the logo and the X (a
          row that scrolled cut its second pill mid-word and hid the rest),
          so there the switch is one menu: a button naming the current view,
          the views behind it. The sheet shows one or the other. */}
      {tabs && activeTab && (
        <DropdownMenu
          className={styles.switchMenu}
          size="compact"
          align="start"
          items={tabs.map((tab) => ({
            label: tab.label,
            selected: tab.value === activeTab,
            onClick: () => onTabChange?.(tab.value),
          }))}
          trigger={
            <Button
              variant="secondary"
              tone="neutral"
              size="compact"
              iconLeft="menu"
              label={currentLabel}
              /* The visible word stays in the name, after what the button is for. */
              aria-label={switchLabel ? `${switchLabel}: ${currentLabel}` : undefined}
            />
          }
        />
      )}

      <div className={styles.actions}>
        {actions}
        {exit === "home" ? (
          <Button
            href="/"
            variant="tertiary"
            size="compact"
            iconLeft="arrow_back"
            label="Back to home"
          />
        ) : (
          <IconButton
            icon={onExit ? "close" : "keyboard_return"}
            variant="tertiary"
            label={onExit ? "Close this view" : "Return to the site"}
            /* The toolbar hugs the viewport's top right corner: a top
               tooltip clips above, and the full label clips right. */
            tooltip={onExit ? "Close" : "Return"}
            tooltipPosition="bottom"
            onClick={leave}
          />
        )}
      </div>
    </header>
    </>
  );
}
