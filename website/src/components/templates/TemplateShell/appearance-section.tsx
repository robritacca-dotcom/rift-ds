"use client";

import { useSyncExternalStore } from "react";
import type { AppSidebarSection } from "rift-ds/components/AppSidebar/AppSidebar";
import { themeSegments, useThemeSetting } from "@/components/ThemeToggle/ThemeToggle";
import { themeTiles } from "@/lib/theme/theme-tiles.generated";
import { useSiteTheme } from "@/lib/theme/use-theme-overrides";
import {
  applyBrand,
  readBrand,
  SERVED_THEME_ID,
  STAGED_CUSTOM_THEME_ATTR,
  subscribeBrand,
} from "@/lib/theme/brand";
import type { ChatBackdrop } from "rift-ds/chat";
import {
  CHAT_BACKDROPS,
  TEMPLATE_DENSITIES,
  TEMPLATE_LAYOUTS,
  TEMPLATE_WIDTHS,
  setChatBackdrop,
  setTemplateDensity,
  setTemplateLayout,
  setTemplateWidth,
  type TemplateDensity,
  type TemplateLayout,
  type TemplateLayoutScope,
  type TemplateWidth,
} from "@/lib/templateLayout";
import { useChatBackdrop, useTemplateDensity, useTemplateLayout, useTemplateWidth } from "./useTemplateLayout";
import styles from "./TemplateShell.module.css";

/* The playground marks a custom mix in its levers on the staged frame's root. */
const subscribeCustom = (callback: () => void) => {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: [STAGED_CUSTOM_THEME_ATTR] });
  return () => observer.disconnect();
};
const readCustom = () => document.documentElement.hasAttribute(STAGED_CUSTOM_THEME_ATTR);

const swatch = (color: string, radius?: string) => (
  <span className={styles.railSwatch} style={{ backgroundColor: color, borderRadius: radius }} />
);

/* The template column's contained width: read after the next frame, once
   the column has mounted, as a string so the snapshot stays stable. */
function subscribeColumn(onChange: () => void) {
  const frame = requestAnimationFrame(onChange);
  return () => cancelAnimationFrame(frame);
}

function readContainedWidth() {
  const column = document.querySelector<HTMLElement>("[data-template-content]");
  return column ? getComputedStyle(column).getPropertyValue("--ds-shell-contained-width").trim() : "";
}

/**
 * The templates' Appearance section: Theme, Mode and Layout as rows that
 * each show their current value and open their choices (Layout's in three
 * groups, the shell mode, the density and the content width), where
 * the chosen one carries the mark and a pick applies at once. The template
 * rail opens them in its side panel and its phone drawer drills into
 * them; the chat home's history rail, an AppSidebar too, takes the same
 * section. Every row stays on a phone, though there every mode gives way
 * to the plain page: no control goes missing at any width, so a choice made
 * there holds when the window widens.
 *
 * `scope` names whose layout the rows write: every template's (the
 * default), or the chat home's, which keeps its own, has no density or
 * content width (a chat is its own page) and adds the Backdrop a flush
 * chat carries.
 */
export function useAppearanceRailSection({ scope = "templates", menus = false }: { scope?: TemplateLayoutScope; menus?: boolean } = {}): AppSidebarSection {
  const brand = useSyncExternalStore(subscribeBrand, readBrand, () => SERVED_THEME_ID);
  const tiles = themeTiles(useSiteTheme() === "dark" ? "dark" : "light");
  const tile = tiles.find((t) => t.value === brand) ?? tiles[0];
  /* Staged in the playground with its levers off every named theme: the
     row says Custom and no theme carries the mark. */
  const custom = useSyncExternalStore(subscribeCustom, readCustom, () => false);
  const customColor = "var(--color-action-primary-bg)";
  const [setting, setSetting] = useThemeSetting();
  const mode = themeSegments.find((segment) => segment.value === setting) ?? themeSegments[0];
  const layout = useTemplateLayout(scope);
  const width = useTemplateWidth();
  const density = useTemplateDensity();
  const backdrop = useChatBackdrop();
  const backdropNow = CHAT_BACKDROPS.find((option) => option.value === backdrop) ?? CHAT_BACKDROPS[0];
  const layoutNow = TEMPLATE_LAYOUTS.find((option) => option.value === layout) ?? TEMPLATE_LAYOUTS[0];
  /* Default (contained) is the open template's own width, read off its
     column (TemplateShell marks it), so the panel prints the number the
     page runs at. */
  const containedWidth = useSyncExternalStore(subscribeColumn, readContainedWidth, () => "");

  const section: AppSidebarSection = {
    category: "Appearance",
    /* Controls, not pages: at the rail's foot, apart from the pages. */
    placement: "end",
    items: [
      {
        key: "appearance-theme",
        label: "Theme",
        icon: custom ? swatch(customColor) : swatch(tile.color ?? "currentColor", tile.swatchRadius),
        value: custom ? "Custom" : tile.label,
        children: [
          ...tiles.map((t) => ({
            key: `theme-${t.value}`,
            label: t.label,
            description: t.description,
            icon: swatch(t.color ?? "currentColor", t.swatchRadius),
            selected: !custom && t.value === brand,
            onClick: () => applyBrand(t.value),
          })),
          custom
            ? { key: "theme-custom", label: "Custom", description: "Made in the playground", icon: swatch(customColor), selected: true, group: "Your own" }
            : { key: "theme-playground", label: "Make your own", description: "Opens the playground", icon: "add", href: "/playground", group: "Your own" },
        ],
      },
      {
        key: "appearance-mode",
        label: "Mode",
        icon: mode.icon,
        value: mode.label,
        children: themeSegments.map((segment) => ({
          key: `mode-${segment.value}`,
          label: segment.label,
          description: segment.description,
          icon: segment.icon,
          selected: segment.value === setting,
          onClick: () => setSetting(segment.value),
        })),
      },
      ...[
            {
              key: "appearance-layout",
              label: "Layout",
              icon: layoutNow.icon,
              value: layoutNow.label,
              /* Three groups in one panel: the shell mode, then (for the
                 templates) the density, the size the rail, its panel and
                 the bar draw at, and the content width, how wide the page
                 runs inside the shell, since that is all either changes
                 too. */
              children: [
                ...TEMPLATE_LAYOUTS.map((option) => ({
                  key: `layout-${option.value}`,
                  label: option.label,
                  description: option.description,
                  icon: option.icon,
                  selected: option.value === layout,
                  group: scope === "chat" ? undefined : "Shell",
                  onClick: () => setTemplateLayout(option.value as TemplateLayout, scope),
                })),
                ...(scope === "chat"
                  ? []
                  : TEMPLATE_DENSITIES.map((option) => ({
                      key: `density-${option.value}`,
                      label: option.label,
                      description: option.description,
                      icon: option.icon,
                      selected: option.value === density,
                      group: "Density",
                      onClick: () => setTemplateDensity(option.value as TemplateDensity),
                    }))),
                ...(scope === "chat"
                  ? []
                  : TEMPLATE_WIDTHS.map((option) => ({
                      key: `width-${option.value}`,
                      label: option.label,
                      description:
                        option.value === "contained" && containedWidth !== ""
                          ? containedWidth === "100%" ? "100%" : `Up to ${containedWidth}`
                          : option.description,
                      icon: option.icon,
                      selected: option.value === width,
                      group: "Content width",
                      onClick: () => setTemplateWidth(option.value as TemplateWidth),
                    }))),
              ],
            },
            ...(scope === "chat"
              ? layout === "flush"
                ? [
                    {
                      key: "appearance-backdrop",
                      label: "Backdrop",
                      icon: backdropNow.icon,
                      value: backdropNow.label,
                      children: CHAT_BACKDROPS.map((option) => ({
                        key: `backdrop-${option.value}`,
                        label: option.label,
                        description: option.description,
                        icon: option.icon,
                        selected: option.value === backdrop,
                        onClick: () => setChatBackdrop(option.value as ChatBackdrop),
                      })),
                    },
                  ]
                : []
              : []),
          ],
    ],
  };
  return menus ? asMenus(section) : section;
}

/** A group's name as a row's, where the row says it shorter. */
const ROW_LABELS: Record<string, string> = { "Content width": "Content" };

/**
 * The section with every row a menu (AppSidebar's item `subNav: 'menu'`): each opens its
 * choices as a dropdown from the row, on the expanded and collapsed rail,
 * and the phone drawer drills in. A row whose choices come in groups
 * (Layout's shell, density and content width) breaks into one row per
 * group, named for it and showing its chosen value and icon.
 */
function asMenus(section: AppSidebarSection): AppSidebarSection {
  return {
    ...section,
    items: section.items.flatMap((item): AppSidebarSection["items"] => {
      const children = item.children ?? [];
      const groups = [...new Set(children.map((child) => child.group).filter(Boolean))] as string[];
      if (groups.length < 2) return [{ ...item, subNav: "menu" as const }];
      return groups.map((group) => {
        const choices = children.filter((child) => child.group === group).map((child) => ({ ...child, group: undefined }));
        const chosen = choices.find((child) => child.selected);
        return { key: `${item.key}-${group}`, label: ROW_LABELS[group] ?? group, icon: chosen?.icon ?? item.icon, value: chosen?.label, children: choices, subNav: "menu" as const };
      });
    }),
  };
}
