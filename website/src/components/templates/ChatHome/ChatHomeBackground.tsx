"use client";

/**
 * The live chat home's ground and its rail row, both on the site's own
 * background pick (lib/shaders/background): the same list the header's
 * background menu offers, the same stored pick, so choosing one here
 * changes it across the site and back. A scene paints with its tall-band
 * tuning (the chat home is a tall band, end to end), the field is the
 * site's own ShaderField, and None paints nothing: the chat stands on its
 * own surface.
 */

import type { AppSidebarSection } from "rift-ds/components/AppSidebar/AppSidebar";
import { ShaderField } from "rift-ds/components/ShaderField/ShaderField";
import { ShaderScene } from "rift-ds/components/ShaderScene/ShaderScene";
import { shaderBackground } from "@/data/shader-background";
import { SITE_BACKGROUNDS, backgroundEntry, setSiteBackground, useSiteBackground } from "@/lib/shaders/background";

type RailItem = AppSidebarSection["items"][number];

/** The picked background's entry, and whether it paints anything. */
export function useChatHomeBackground() {
  const entry = backgroundEntry(useSiteBackground()) ?? SITE_BACKGROUNDS[0];
  return { entry, painted: !entry.off };
}

/** The ground itself: the picked scene, the field, or nothing for None. */
export function ChatHomeShader() {
  const { entry } = useChatHomeBackground();
  if (entry.off) return null;
  if (entry.scene) {
    return <ShaderScene scene={entry.scene} params={entry.home?.params} passes={entry.home?.passes} />;
  }
  return <ShaderField params={shaderBackground.params} blobs={shaderBackground.blobs} />;
}

/** The rail's Background row: every background the site offers, the picked one marked. */
export function useBackgroundRailItem(): RailItem {
  const { entry } = useChatHomeBackground();
  return {
    key: "appearance-background",
    label: "Background",
    icon: entry.icon,
    value: entry.label,
    children: SITE_BACKGROUNDS.map((option) => ({
      key: `background-${option.id}`,
      label: option.label,
      description: option.description,
      icon: option.icon,
      selected: option.id === entry.id,
      onClick: () => setSiteBackground(option.id),
    })),
  };
}
