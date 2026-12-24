import type { AppSidebarSection } from "rift-ds/components/AppSidebar/AppSidebar";

/** A group's name as a row's, where the row says it shorter. */
const ROW_LABELS: Record<string, string> = { "Content width": "Content" };

/**
 * The section with every row a menu (AppSidebar's item `subNav: 'menu'`): each opens its
 * choices as a dropdown from the row, on the expanded and collapsed rail,
 * and the phone drawer drills in. A row whose choices come in groups
 * alone (Layout's shell, density and content width) breaks into one row per
 * group, named for it and showing its chosen value and icon.
 */
export function asMenus(section: AppSidebarSection): AppSidebarSection {
  return {
    ...section,
    items: section.items.flatMap((item): AppSidebarSection["items"] => {
      const children = item.children ?? [];
      const groups = [...new Set(children.map((child) => child.group).filter(Boolean))] as string[];
      /* A list with choices outside any group (the themes) is one list with some of it named, not several settings. */
      if (groups.length < 2 || children.some((child) => !child.group)) return [{ ...item, subNav: "menu" as const }];
      return groups.map((group) => {
        const choices = children.filter((child) => child.group === group).map((child) => ({ ...child, group: undefined }));
        const chosen = choices.find((child) => child.selected);
        return { key: `${item.key}-${group}`, label: ROW_LABELS[group] ?? group, icon: chosen?.icon ?? item.icon, value: chosen?.label, children: choices, subNav: "menu" as const };
      });
    }),
  };
}
