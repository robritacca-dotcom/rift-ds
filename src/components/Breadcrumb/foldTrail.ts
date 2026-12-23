/* The least room the current page keeps before the first level gives way to it too: about eight letters. */
const CURRENT_MIN_WIDTH = 96;

/**
 * How many levels to fold, counted from the second one on, so the trail fits
 * one line. The middle folds first, nearest the start first. The first level
 * goes last of all (`first`): to its icon alone when it has one (`icon`), as
 * soon as its label would cost the current page any of its own, or behind the
 * ellipsis with the rest when it has none, and only when keeping it would
 * leave the current page too little room to be read. Past that the current
 * page is cut with an ellipsis, never wrapped.
 */
export function foldTrail(widths: readonly number[], more: number, room: number, least = 0, icon = false): { count: number; first: boolean } {
  const middle = Math.max(0, widths.length - 2);
  const last = widths[widths.length - 1] ?? 0;
  const total = (count: number) => widths.reduce((sum, width, i) => (i > 0 && i <= count ? sum : sum + width), count > 0 ? more : 0);
  let count = Math.min(least, middle);
  while (count < middle && total(count) > room) count += 1;
  const left = room - (total(count) - last);
  return { count, first: widths.length > 1 && left < (icon ? last : Math.min(last, CURRENT_MIN_WIDTH)) };
}
