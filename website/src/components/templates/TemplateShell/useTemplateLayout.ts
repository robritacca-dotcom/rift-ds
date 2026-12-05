"use client";

import { useSyncExternalStore } from "react";
import type { ChatBackdrop } from "rift-ds/chat";
import {
  DEFAULT_CHAT_BACKDROP,
  DEFAULT_LAYOUTS,
  DEFAULT_TEMPLATE_DENSITY,
  DEFAULT_TEMPLATE_WIDTH,
  readChatBackdrop,
  readTemplateDensity,
  readTemplateWidth,
  readTemplateLayout,
  subscribeTemplateLayout,
  type TemplateDensity,
  type TemplateLayout,
  type TemplateLayoutScope,
  type TemplateWidth,
} from "@/lib/templateLayout";

/** The visitor's layout for a scope of screens; the scope's default on the server and first paint. */
export function useTemplateLayout(scope: TemplateLayoutScope = "templates"): TemplateLayout {
  return useSyncExternalStore(
    subscribeTemplateLayout,
    () => readTemplateLayout(scope),
    () => DEFAULT_LAYOUTS[scope],
  );
}

/** The chat home's flush backdrop; the default on the server and first paint. */
export function useChatBackdrop(): ChatBackdrop {
  return useSyncExternalStore(subscribeTemplateLayout, readChatBackdrop, () => DEFAULT_CHAT_BACKDROP);
}

/** The templates' density, the size the rail, its panel and the bar draw at; the default on the server and first paint. */
export function useTemplateDensity(): TemplateDensity {
  return useSyncExternalStore(subscribeTemplateLayout, readTemplateDensity, () => DEFAULT_TEMPLATE_DENSITY);
}

const subscribeNothing = () => () => {};

/**
 * Whether the screen has hydrated: false on the server and the first paint,
 * true on every client render after. A template draws its rail and bar as
 * placeholders until then, since only the client knows the stored density.
 */
export function useShellHydrated(): boolean {
  return useSyncExternalStore(subscribeNothing, () => true, () => false);
}

/** The templates' page width; the default on the server and first paint. */
export function useTemplateWidth(): TemplateWidth {
  return useSyncExternalStore(subscribeTemplateLayout, readTemplateWidth, () => DEFAULT_TEMPLATE_WIDTH);
}
