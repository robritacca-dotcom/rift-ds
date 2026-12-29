"use client";

import { useSyncExternalStore } from "react";
import { useAppControl } from "rift-ds/behaviors/AppControls";
import type { AppSidebarSection } from "rift-ds/components/AppSidebar/AppSidebar";
import { themeSegments, useThemeSetting } from "@/components/ThemeToggle/ThemeToggle";
import { themeTiles } from "@/lib/theme/theme-tiles.generated";
import { useSiteTheme } from "@/lib/theme/use-theme-overrides";
import { DESIGN_MD_SAMPLES, isDesignMdSample } from "@/lib/theme/design-md-sample-list";
import { wearDesignMdSample } from "@/lib/theme/design-md-samples";
import { useImportedTheme, wearImportedTheme, useImportedThemePaint } from "@/lib/theme/imported-theme";
import {
  applyBrand,
  readBrand,
  SERVED_THEME_ID,
  STAGED_CUSTOM_THEME_ATTR,
  subscribeBrand,
} from "@/lib/theme/brand";
import { DEMO_BACKGROUND, NO_BACKGROUND, setSiteBackground, useBackgroundsShown, useSiteBackground } from "@/lib/shaders/background";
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
import { AGENT_STARTER_FILE } from "@/config/brand.generated";
import { downloadFile } from "@/lib/download-file";
import { asMenus } from "./menu-rows";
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

/* The scene behind a demo's Home, on or off. */
const SCENE_CHOICES = [
  { value: "on", label: "On", description: "Light through a cut stone", icon: "diamond" },
  { value: "off", label: "Off", description: "The plain page", icon: "block" },
] as const;
const setScene = (value: string) => setSiteBackground(value === "off" ? NO_BACKGROUND : DEMO_BACKGROUND);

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
 * the chosen one carries the mark and a pick applies at once. The section
 * sits at the rail's foot (`placement: 'end'`). With `menus`, as the
 * template rail and the chat home's history rail (an AppSidebar too) both
 * pass it, every row opens its choices as a dropdown from the row and
 * Layout breaks into one row per group (`menu-rows.ts`); without it the
 * choices open in the rail's side panel. The phone drawer drills in either
 * way. Every row stays on a phone, though there every mode gives way
 * to the plain page: no control goes missing at any width, so a choice made
 * there holds when the window widens.
 *
 * `scope` names whose layout the rows write: every template's (the
 * default), or the chat home's, which keeps its own, has no density or
 * content width (a chat is its own page) and adds the Backdrop a flush
 * chat carries.
 *
 * `background` adds the scene behind the page, On or Off, for an app that
 * draws it: the Rift demo, behind its Home. There is one scene (Prism,
 * DEMO_BACKGROUND in lib/shaders/background-storage), kept as the site's own
 * background pick, so Off here is None in the site's header, and any scene
 * picked there is On here. It shows in dark mode only: in light mode the row
 * is disabled and says so, and the pick is kept.
 *
 * The Rift demo draws the same rows on its Appearance pages instead of the rail
 * (components/demos/RiftAppearance.tsx), read with `registered` off.
 */
export function useAppearanceRailSection({ scope = "templates", menus = false, background = false, importedTheme = false, registered = true }: { scope?: TemplateLayoutScope; menus?: boolean; background?: boolean; /** Adds the looks read from a DESIGN.md, the examples and the visitor's own once there is one, for an app that paints them (lib/theme/imported-theme.ts): the Rift demo. */ importedTheme?: boolean; /** Whether it registers its rows as controls: off for a second reading of them on a screen whose shell already does. */ registered?: boolean } = {}): AppSidebarSection {
  const brand = useSyncExternalStore(subscribeBrand, readBrand, () => SERVED_THEME_ID);
  const tiles = themeTiles(useSiteTheme() === "dark" ? "dark" : "light");
  const tile = tiles.find((t) => t.value === brand) ?? tiles[0];
  /* Staged in the playground with its levers off every named theme: the
     row says Custom and no theme carries the mark. */
  const custom = useSyncExternalStore(subscribeCustom, readCustom, () => false);
  const customColor = "var(--color-action-primary-bg)";
  const kept = useImportedTheme();
  /* Whoever offers a look read from a DESIGN.md wears it: the paint comes with the offer, in every demo. */
  useImportedThemePaint(importedTheme);
  const own = importedTheme ? (kept?.own ?? null) : null;
  const samples = importedTheme ? DESIGN_MD_SAMPLES : [];
  /* The look worn now, when it was read from a DESIGN.md. */
  const worn = importedTheme && kept?.on ? kept.theme : null;
  const [setting, setSetting] = useThemeSetting();
  const mode = themeSegments.find((segment) => segment.value === setting) ?? themeSegments[0];
  const layout = useTemplateLayout(scope);
  const width = useTemplateWidth();
  const density = useTemplateDensity();
  const backdrop = useChatBackdrop();
  const backdropNow = CHAT_BACKDROPS.find((option) => option.value === backdrop) ?? CHAT_BACKDROPS[0];
  const layoutNow = TEMPLATE_LAYOUTS.find((option) => option.value === layout) ?? TEMPLATE_LAYOUTS[0];
  const sceneOn = useSiteBackground() !== NO_BACKGROUND;
  const scenesShown = useBackgroundsShown();
  /* Wide (contained) is the open template's own width, read off its
     column (TemplateShell marks it), so the panel prints the number the
     page runs at. */
  const containedWidth = useSyncExternalStore(subscribeColumn, readContainedWidth, () => "");

  /* The rows as controls, registered for an app's assistant and an agent (rift-ds/behaviors/AppControls): the same setters the rows' picks call. */
  const label = (options: readonly { value: string; label: string }[]) => (value: string) => options.find((option) => option.value === value)?.label ?? value;
  useAppControl(!registered ? null : {
    id: "appearance.theme",
    label: "Theme",
    does: "Picks the app's theme, its colours and type.",
    values: [...tiles.map((t) => String(t.value)), ...samples.map((sample) => sample.id), ...(own ? ["imported"] : [])],
    value: worn ? (worn.sample ?? "imported") : custom ? "custom" : brand,
    set: (value) => {
      if (value === "imported") wearImportedTheme();
      else if (isDesignMdSample(value)) void wearDesignMdSample(value);
      else applyBrand(value);
    },
    /* A shipped theme's own colour, which the chat's receipt draws beside its name. */
    valueSwatch: (value) => tiles.find((t) => String(t.value) === value)?.color,
    /* Never the file's own name: what a control is called reaches the chat and an agent. */
    valueLabel: (value) => (value === "imported" ? "Your DESIGN.md" : value === "custom" ? "Custom" : label([...tiles.map((t) => ({ value: String(t.value), label: String(t.label) })), ...samples.map(({ id, label: name }) => ({ value: id, label: name }))])(value)),
  });
  /* The values of a look the visitor made, which live in this browser alone; the shipped themes' and the examples' are the server's to tell (lib/demos/rift-reading.ts). */
  useAppControl(
    registered && worn && !worn.sample && worn.values
      ? { id: "appearance.values", label: "Your DESIGN.md: values", does: "What the look read from the reader's own DESIGN.md sets, and how closely each part was matched, as the Theme page's table shows it.", values: { kind: "text", maxLength: 1000 }, value: worn.values }
      : null,
  );
  useAppControl(
    registered && worn
      ? {
          id: "appearance.export",
          label: "Theme: export",
          does: "Downloads the look on screen, one read from a DESIGN.md, as a file for a coding agent (AGENTS.md), to the reader's own device.",
          values: ["press"],
          value: "",
          set: () =>
            void import("@/lib/theme/import-design-md")
              .then(({ exportImportedTheme }) => exportImportedTheme(worn))
              .then((text) => downloadFile(text, AGENT_STARTER_FILE, "text/markdown")),
        }
      : null,
  );
  useAppControl(
    registered && background
      ? { id: "appearance.background", label: "Background", does: "Turns the light behind Home on or off. It shows in dark mode only.", values: SCENE_CHOICES.map((choice) => choice.value), value: sceneOn ? "on" : "off", set: scenesShown ? setScene : undefined, valueLabel: label(SCENE_CHOICES) }
      : null,
  );
  useAppControl(!registered ? null : { id: "appearance.mode", label: "Mode", does: "Picks light or dark, or follows the device.", values: themeSegments.map((segment) => segment.value), value: setting, set: setSetting, valueLabel: label(themeSegments) });
  useAppControl(!registered ? null : { id: "appearance.shell", label: "Shell", does: "Picks the app shell's layout: Classic edge to edge, Modern with a raised page, or Floating.", values: TEMPLATE_LAYOUTS.map((option) => option.value), value: layout, set: (value) => setTemplateLayout(value as TemplateLayout, scope), valueLabel: label(TEMPLATE_LAYOUTS) });
  useAppControl(
    registered && scope === "templates"
      ? { id: "appearance.density", label: "Density", does: "Sizes every control and table row in the app: Compact or Comfortable.", values: TEMPLATE_DENSITIES.map((option) => option.value), value: density, set: (value) => setTemplateDensity(value as TemplateDensity), valueLabel: label(TEMPLATE_DENSITIES) }
      : null,
  );
  useAppControl(
    registered && scope === "templates"
      ? { id: "appearance.content", label: "Content width", does: "Sets how wide the page's content runs.", values: TEMPLATE_WIDTHS.map((option) => option.value), value: width, set: (value) => setTemplateWidth(value as TemplateWidth), valueLabel: label(TEMPLATE_WIDTHS) }
      : null,
  );
  useAppControl(
    registered && scope !== "templates"
      ? { id: "appearance.backdrop", label: "Backdrop", does: "Sets what the chat sits on: solid, or glass over what lies behind.", values: CHAT_BACKDROPS.map((option) => option.value), value: backdrop, set: (value) => setChatBackdrop(value as ChatBackdrop), valueLabel: label(CHAT_BACKDROPS) }
      : null,
  );

  const section: AppSidebarSection = {
    category: "Appearance",
    /* Controls, not pages: at the rail's foot, apart from the pages. */
    placement: "end",
    items: [
      {
        key: "appearance-theme",
        label: "Theme",
        icon: custom || worn ? swatch(customColor) : swatch(tile.color ?? "currentColor", tile.swatchRadius),
        value: worn ? (samples.find((sample) => sample.id === worn.sample)?.label ?? worn.name) : custom ? "Custom" : tile.label,
        children: [
          ...tiles.map((t) => ({
            key: `theme-${t.value}`,
            label: t.label,
            description: t.description,
            icon: swatch(t.color ?? "currentColor", t.swatchRadius),
            selected: !custom && !worn && t.value === brand,
            onClick: () => applyBrand(t.value),
          })),
          ...samples.map((sample) => ({
            key: `theme-${sample.id}`,
            label: sample.label,
            description: "Read from an example DESIGN.md",
            icon: swatch(sample.swatch),
            selected: worn?.sample === sample.id,
            onClick: () => void wearDesignMdSample(sample.id),
            group: "Examples",
          })),
          ...(own ? [{ key: "theme-imported", label: own.name, description: "From your DESIGN.md", icon: swatch(own.swatch), selected: Boolean(worn && !worn.sample), onClick: wearImportedTheme, group: "Your own" }] : []),
          custom
            ? { key: "theme-custom", label: "Custom", description: "Made in the playground", icon: swatch(customColor), selected: true, group: "Your own" }
            : { key: "theme-playground", label: "Make your own", description: "Opens the playground", icon: "add", href: "/playground", group: "Your own" },
        ],
      },
      ...(background
        ? [
            {
              key: "appearance-background",
              label: "Background",
              icon: SCENE_CHOICES[sceneOn ? 0 : 1].icon,
              value: scenesShown ? SCENE_CHOICES[sceneOn ? 0 : 1].label : "Dark only",
              /* No scene paints in light mode; the pick is kept for dark. */
              disabled: !scenesShown,
              children: SCENE_CHOICES.map((choice) => ({
                key: `background-${choice.value}`,
                label: choice.label,
                description: choice.description,
                icon: choice.icon,
                selected: (choice.value === "on") === sceneOn,
                onClick: () => setScene(choice.value),
              })),
            },
          ]
        : []),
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
