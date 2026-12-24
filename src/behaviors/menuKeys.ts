/**
 * Where the keyboard is in a menu with sub-menus, and where a key takes it,
 * shared by DropdownMenu and ContextMenu (the WAI-ARIA menu pattern).
 *
 * A path is one index for each open level, counted over that level's items
 * with its groups flattened: `[2]` is the third item, `[2, 0]` the first item
 * of the third item's sub-menu, and `[]` is nowhere yet. A sub-menu the
 * keyboard is inside is one whose row's path starts the current path, so
 * stepping back out closes it with nothing else to keep.
 *
 * `menuKey` answers a key with the next path, the item to activate, or null
 * for a key the menu's own handler keeps (Escape at the first level closes
 * the menu, Tab leaves it). An arrow is given as the reading direction means
 * it (`logicalArrowKey`).
 */

/** The parts of an entry the keys need, whichever menu's entry it is. */
interface MenuItemLike {
  type?: string;
  label: string;
  disabled?: boolean;
  children?: readonly unknown[];
}

/** A level's items in order, its groups flattened and its separators left out. */
export function menuItems<Item extends MenuItemLike>(entries: readonly unknown[]): Item[] {
  return (entries as ({ type?: string; items?: readonly unknown[] } & Item)[]).flatMap((entry) =>
    entry.type === 'separator' ? [] : entry.type === 'group' ? menuItems<Item>(entry.items ?? []) : [entry],
  );
}

/** The items of the level `path` is on. */
export function menuLevel<Item extends MenuItemLike>(entries: readonly unknown[], path: readonly number[]): Item[] {
  return path.slice(0, -1).reduce<Item[]>((level, index) => menuItems<Item>(level[index]?.children ?? []), menuItems<Item>(entries));
}

/** Whether `path` is inside the sub-menu of the row at `row`. */
export const insideSubMenu = (path: readonly number[], row: readonly number[]) =>
  path.length > row.length && row.every((index, depth) => path[depth] === index);

/** Whether `path` is the row at `row`. */
export const onMenuRow = (path: readonly number[], row: readonly number[]) =>
  path.length === row.length && row.every((index, depth) => path[depth] === index);

/** Where `key` leads from `path`: a new path, an item to activate, or null when the key is not the items'. */
export function menuKey<Item extends MenuItemLike>(
  key: string,
  entries: readonly unknown[],
  path: readonly number[],
): { path: number[] } | { activate: Item } | null {
  const level = menuLevel<Item>(entries, path);
  const at = path.at(-1) ?? -1;
  const outer = path.slice(0, -1);
  const to = (from: number, step: 1 | -1) => {
    let next = from;
    while (level[next]?.disabled) next += step;
    return { path: level[next] ? [...outer, next] : [...path] };
  };
  const item = level[at];
  const enter = () => {
    const first = menuItems<Item>(item.children ?? []).findIndex((child) => !child.disabled);
    return { path: first < 0 ? [...path] : [...path, first] };
  };
  const opens = item && !item.disabled && Boolean(item.children?.length);
  switch (key) {
    case 'ArrowDown':
      return to(at + 1, 1);
    case 'ArrowUp':
      return to(at < 0 ? level.length - 1 : at - 1, -1);
    case 'Home':
      return to(0, 1);
    case 'End':
      return to(level.length - 1, -1);
    case 'ArrowRight':
      return opens ? enter() : null;
    case 'ArrowLeft':
    case 'Escape':
      return outer.length ? { path: outer } : null;
    case 'Enter':
    case ' ':
      if (!item || item.disabled) return { path: [...path] };
      return opens ? enter() : { activate: item };
    default:
      return null;
  }
}
