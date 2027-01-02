"use client";

import { useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import type { ChatBackdrop } from "rift-ds/chat";
import {
  DEFAULT_CHAT_BACKDROP,
  DEFAULT_LAYOUTS,
  DEFAULT_TEMPLATE_DENSITY,
  DEFAULT_TEMPLATE_WIDTH,
  readChatBackdrop,
  readTemplateDensity,
  readTemplateWidth,
  defaultTemplateLayout,
  readTemplateLayout,
  subscribeTemplateLayout,
  type TemplateDensity,
  type TemplateLayout,
  type TemplateLayoutScope,
  type TemplateWidth,
} from "@/lib/templateLayout";

/** The visitor's layout for a scope of screens; the scope's default on the server and first paint. */
export function useTemplateLayout(scope: TemplateLayoutScope = "templates"): TemplateLayout {
  /* A demo opens on a shell of its own, which the server draws too: it knows the page's path, never the stored pick. */
  const pathname = usePathname();
  return useSyncExternalStore(
    subscribeTemplateLayout,
    () => readTemplateLayout(scope),
    () => (scope === "templates" ? defaultTemplateLayout(pathname) : DEFAULT_LAYOUTS[scope]),
  );
}

/** The chat home's flush backdrop; the default on the server and first paint. */
export function useChatBackdrop(): ChatBackdrop {
  return useSyncExternalStore(subscribeTemplateLayout, readChatBackdrop, () => DEFAULT_CHAT_BACKDROP);
}

/**
 * The templates' density, the size the rail, its panel and the bar draw
 * at, and every control on the page with a `size` (agent-ready.md, The
 * demo's screens rule 10): a screen passes it as `size={density}` to each one
 * not compact by design. The default on the server and first paint.
 */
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

/**
 * A DataTable's density on a template: the Density row's, until the
 * reader flips the table's own switch (its TableToolbar's), which holds
 * until the row changes again. Pass the pair as the table's `size` and
 * `onSizeChange`; its TableToolbar follows the table and takes no size.
 */
export function useTemplateTableSize(): [TemplateDensity, (size: TemplateDensity) => void] {
  const density = useTemplateDensity();
  const [own, setOwn] = useState<{ from: TemplateDensity; size: TemplateDensity } | null>(null);
  const size = own && own.from === density ? own.size : density;
  return [size, (next) => setOwn({ from: density, size: next })];
}
