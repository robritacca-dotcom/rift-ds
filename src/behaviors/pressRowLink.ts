import type React from 'react';

/** The parts of a row that keep a press for themselves. */
const ROW_CONTROLS = 'a, button, input, select, textarea, label, [role="checkbox"], [role="switch"], [role="dialog"], [data-cell-control], [contenteditable="true"]';

/**
 * A press on a table row's empty space or plain text, passed on to the row's
 * own link or button (the first match for `control`), so the whole row reads as
 * one target: DataTable's `rowHref` and `onRowClick`, and Table's `rowLinks`.
 * The row's other controls and a text selection keep their presses, and so does
 * anything a cell opens over the page: React passes a press in a portal up to the
 * row it was rendered from, which is not a press on the row. The click
 * it forwards carries the modifier keys, so a Cmd or Ctrl click still opens a
 * new tab.
 */
export function pressRowLink(event: React.MouseEvent<HTMLTableRowElement>, control: string) {
  if (event.defaultPrevented) return;
  const target = event.target as HTMLElement;
  if (!event.currentTarget.contains(target)) return;
  if (target.closest(ROW_CONTROLS)) return;
  if (window.getSelection()?.toString()) return;
  event.currentTarget.querySelector<HTMLElement>(control)?.dispatchEvent(
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      shiftKey: event.shiftKey,
      altKey: event.altKey,
    }),
  );
}
