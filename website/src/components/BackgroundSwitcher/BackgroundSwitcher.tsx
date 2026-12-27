"use client";

import { useRouter } from "next/navigation";
import { useAppControl } from "rift-ds/behaviors/AppControls";
import type { DropdownMenuEntry } from "rift-ds/components/DropdownMenu/DropdownMenu";
import HeaderSwitcher from "../HeaderSwitcher/HeaderSwitcher";
import { loadShaderScene } from "@/lib/shaders/lazy-scene";
import {
  SITE_BACKGROUNDS,
  backgroundEntry,
  setSiteBackground,
  useBackgroundsShown,
  useSiteBackground,
} from "@/lib/shaders/background";

/* A scene's code is not on the page until it is wanted (lib/shaders/
   lazy-scene): a hover or a focus on the trigger starts the load, so a
   pick in the menu rarely waits on it. */
const preloadScenes = () => {
  loadShaderScene().catch(() => {});
};

/**
 * The header's background switcher, a HeaderSwitcher beside the theme
 * switcher: a menu of
 * every background in SITE_BACKGROUNDS, each row its icon, its name and a
 * line on it, the active one marked, in the form the theme menu's rows
 * take. The trigger wears the active background's icon on the same
 * circular track the theme switcher's trigger wears, with a tooltip naming
 * it, so the two read as a pair. The home hero's scene row and the
 * playground's scene picks set the same background, and the playground
 * opens on it. Selection applies through the shared helper, and
 * every instance (the bar's and the drawer's) stays in sync by subscribing
 * to the attribute itself. The menu ends with
 * a row that opens the playground's Shaders view, where a visitor tunes a
 * scene of their own. In light mode, where no background paints, the
 * trigger is disabled and its tooltip says backgrounds are dark-mode only.
 */
export default function BackgroundSwitcher({
  className,
  align = "end",
  size = "default",
}: {
  className?: string;
  /** The trigger's size: `compact` for a seat with less room. */
  size?: "default" | "compact";
  /** Which trigger edge the menu hugs. */
  align?: "start" | "end";
}) {
  const active = useSiteBackground();
  const router = useRouter();
  const current = backgroundEntry(active) ?? SITE_BACKGROUNDS[0];
  const shown = useBackgroundsShown();
  /* Registered for the site chat (rift-ds/behaviors/AppControls), through the same setter a press on a row calls. Only where it can be set: no background paints in light mode. */
  useAppControl(
    shown
      ? {
          id: "appearance.background",
          label: "Background",
          does: "Picks the animated background painted behind every page, in dark mode.",
          values: SITE_BACKGROUNDS.map((entry) => entry.id),
          value: current.id,
          set: (next) => setSiteBackground(next as (typeof SITE_BACKGROUNDS)[number]["id"]),
          valueLabel: (one) => backgroundEntry(one as (typeof SITE_BACKGROUNDS)[number]["id"])?.label ?? one,
        }
      : null,
  );

  const items: DropdownMenuEntry[] = [
    ...SITE_BACKGROUNDS.map((entry) => ({
      label: entry.label,
      description: entry.description,
      icon: entry.icon,
      selected: entry.id === current.id,
      onClick: () => setSiteBackground(entry.id),
    })),
    { type: "separator" as const },
    {
      label: "Tune a scene",
      description: "Opens the playground",
      icon: "tune",
      onClick: () => router.push("/playground?view=shaders"),
    },
  ];

  return (
    <HeaderSwitcher
      className={className}
      size={size}
      align={align}
      items={items}
      icon={current.icon}
      label={shown ? `Background: ${current.label}` : "Backgrounds show in dark mode"}
      onIntent={shown ? preloadScenes : undefined}
      disabled={!shown}
    />
  );
}
