/**
 * Focus a script moved, as opposed to focus a person moved.
 *
 * When a modal opens, the focus scope puts focus on its first control, and
 * when it closes, back on the control that opened it. Neither is someone
 * arriving at that control to learn what it is, so a hint that shows on
 * focus (a Tooltip) stays down for it: otherwise a drawer opens with its
 * close button's tooltip already up, and that tooltip, being the top layer,
 * takes the Escape meant for the drawer. `focusQuietly` marks the element
 * for as long as that focus lasts (the mark goes when it blurs, so a later
 * Tab onto it shows the hint as usual); `isQuietFocus` is the reader's side.
 * Hover is unaffected.
 */
const quiet = new WeakSet<Element>();

/** Focus `element` on a script's behalf: a hint that opens on focus stays closed for it. */
export function focusQuietly(element: HTMLElement, options?: FocusOptions): void {
  if (document.activeElement !== element) {
    quiet.add(element);
    element.addEventListener('blur', () => quiet.delete(element), { once: true });
  }
  element.focus(options);
  // The focus did not take (a hidden or disabled element): no blur will come.
  if (document.activeElement !== element) quiet.delete(element);
}

/** Whether `element` holds focus a script gave it through `focusQuietly`. */
export const isQuietFocus = (element: Element | null): boolean => element !== null && quiet.has(element);
