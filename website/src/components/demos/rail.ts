/**
 * A demo's rail, from its registry pages: the pages that name no `railGroup`
 * first, with no heading, then a section per heading in the order each is first
 * named. A heading whose pages are all blocked is not drawn. A page placed at the
 * `foot` closes the rail, under its heading when it names one.
 */

import type { AppSidebarItem, AppSidebarSection } from "rift-ds/components/AppSidebar/AppSidebar";
import type { DemoPage } from "@/data/demos";

export function railSections(pages: DemoPage[], itemOf: (page: DemoPage) => AppSidebarItem): AppSidebarSection[] {
  const groups = new Map<string | undefined, AppSidebarItem[]>([[undefined, []]]);
  for (const page of pages.filter((page) => !page.railPlace)) {
    const items = groups.get(page.railGroup) ?? [];
    items.push(itemOf(page));
    groups.set(page.railGroup, items);
  }
  const last = pages.filter((page) => page.railPlace === "foot");
  const foot = last.map(itemOf);
  return [...[...groups].filter(([, items]) => items.length > 0).map(([category, items]) => ({ category, items })), ...(foot.length ? [{ category: last[0].railGroup, items: foot, placement: "end" as const }] : [])];
}
