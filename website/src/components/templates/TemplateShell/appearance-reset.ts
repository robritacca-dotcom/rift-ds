import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useThemeSetting } from "@/components/ThemeToggle/ThemeToggle";
import { DEFAULT_BACKGROUND, setSiteBackground, useSiteBackground } from "@/lib/shaders/background";
import {
  defaultTemplateLayout,
  DEFAULT_TEMPLATE_DENSITY,
  DEFAULT_TEMPLATE_WIDTH,
  setTemplateDensity,
  setTemplateLayout,
  setTemplateWidth,
} from "@/lib/templateLayout";
import { applyBrand, defaultBrand, readBrand, SERVED_THEME_ID, subscribeBrand } from "@/lib/theme/brand";
import { forgetImportedTheme, useImportedTheme } from "@/lib/theme/imported-theme";
import { useTemplateDensity, useTemplateLayout, useTemplateWidth } from "./useTemplateLayout";

/**
 * Puts every Appearance setting back to what a first visit opens on: the theme (a demo's own where it has one; a look
 * read from a DESIGN.md is forgotten), the background, the mode, the shell, the density
 * and the content width. `changed` is whether any of them has moved, and `imported`
 * whether a DESIGN.md of the
 * visitor's own would go with them. A setting added to appearance-section.tsx is
 * reset here too.
 */
export function useAppearanceReset() {
  const brand = useSyncExternalStore(subscribeBrand, readBrand, () => SERVED_THEME_ID);
  const kept = useImportedTheme();
  const imported = Boolean(kept?.own);
  const [mode, setMode] = useThemeSetting();
  const background = useSiteBackground();
  const layout = useTemplateLayout();
  const density = useTemplateDensity();
  const width = useTemplateWidth();
  const pathname = usePathname();
  return {
    imported,
    changed:
      imported ||
      Boolean(kept?.on) ||
      brand !== defaultBrand() ||
      mode !== "system" ||
      background !== DEFAULT_BACKGROUND ||
      layout !== defaultTemplateLayout(pathname) ||
      density !== DEFAULT_TEMPLATE_DENSITY ||
      width !== DEFAULT_TEMPLATE_WIDTH,
    reset: () => {
      forgetImportedTheme(true);
      applyBrand(defaultBrand());
      setMode("system");
      setSiteBackground(DEFAULT_BACKGROUND);
      setTemplateLayout(defaultTemplateLayout(pathname));
      setTemplateDensity(DEFAULT_TEMPLATE_DENSITY);
      setTemplateWidth(DEFAULT_TEMPLATE_WIDTH);
    },
  };
}
