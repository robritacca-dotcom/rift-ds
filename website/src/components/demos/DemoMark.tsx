/**
 * A demo's own mark: its icon on its colour, the tile its row wears in the
 * rail's switcher (demoSwitcher.ts owns both). It stands where the assistant
 * is named in a demo (the welcome's crest, the Agent button, the chat's
 * opener), so the demos read apart from page to page. It sizes as an icon
 * does, from its slot's --icon-size, and the rail keeps the Rift mark, since
 * every demo is part of the Rift demo.
 */
import type { CSSProperties } from "react";
import { Icon } from "rift-ds/components/Icon/Icon";
import { DEMO_ROWS, type DemoRowId } from "./demoSwitcher";

/* The slot's size, and the glyph a step larger in the tile than a small mark's, to be read at a button's size. */
const SEAT = { "--ds-icon-tile-size": "var(--icon-size, var(--icon-size-600))", "--ds-icon-glyph-share": "0.75" };

export function DemoMark({ demo }: { demo: DemoRowId }) {
  const row = DEMO_ROWS.find(({ id }) => id === demo)!;
  /* The switcher tile's own pair: the avatar fill its row names, and that fill's ink. */
  const style = { ...SEAT, backgroundColor: `var(--color-avatar-bg-${row.fill})`, color: `var(--color-avatar-text-${row.fill})` } as CSSProperties;
  return <Icon name={row.icon} tile inline style={style} />;
}
