import type { AppToolbarAction } from "rift-ds/components/AppToolbar/AppToolbar";
import type { AppSidebarItem } from "rift-ds/components/AppSidebar/AppSidebar";
import { useAppearanceRailSection } from "./appearance-section";

type Choice = NonNullable<AppSidebarItem["children"]>[number];

/* A choice that leads elsewhere (the playground) opens in a new tab, so the app stays where it was. */
const entryOf = (choice: Choice) => ({
  label: choice.label,
  description: choice.description,
  icon: choice.icon,
  selected: choice.selected,
  onClick: choice.href ? () => window.open(choice.href, "_blank", "noopener") : choice.onClick,
  ...(choice.href ? { iconRight: "open_in_new" } : {}),
});

/** The choices in the order they come, those with a group under its name. */
function menuOf(choices: Choice[]): AppToolbarAction["menu"] {
  const groups = [...new Set(choices.map((choice) => choice.group).filter((group) => group !== undefined))];
  return [
    ...choices.filter((choice) => choice.group === undefined).map(entryOf),
    ...groups.map((group) => ({ type: "group" as const, label: group, items: choices.filter((choice) => choice.group === group).map(entryOf) })),
  ];
}

/**
 * The Appearance rows as the top bar's icon menus, one a row (theme, background, mode,
 * shell, density and content width), as the site's header keeps its own: each wears its
 * current choice's icon and is named for it. Read from the rail section's own rows, so a
 * choice added there is here too. It registers nothing: the shell's reading already hands
 * these settings to the app's assistant and an agent.
 */
export function useAppearanceMenus(options: { background?: boolean; importedTheme?: boolean } = {}): AppToolbarAction[] {
  const { items } = useAppearanceRailSection({ ...options, menus: true, registered: false });
  return items.map((row) => ({
    id: row.key ?? row.label,
    icon: row.icon,
    label: row.value ? `${row.label}: ${row.value}` : row.label,
    disabled: row.disabled,
    menu: menuOf(row.children ?? []),
  }));
}
