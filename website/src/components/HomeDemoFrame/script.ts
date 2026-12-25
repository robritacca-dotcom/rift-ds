/**
 * What the home page's recording says and picks, apart from the component that
 * plays it so lib/demos/reel.test.ts can hold it, and every saved reply, to the
 * demo. The four messages go in this order. What the person types says what they
 * want and names no order: Rift AI works out which orders matter and what to do
 * with each (owner, 2026-12-25), which a button could not. Both were asked of the
 * live assistant, and its choices are the ones shown. A vaguer ask ("Sort these
 * out for me") gets a question back, as spec.md's Q1 says, so it is not used.
 */

/** Asked from the Dashboard, on the Friday the demo is set on. */
export const HOME_QUESTION = "What could go wrong with the orders we still have to ship by Monday? Chart it";
/** What the demo sends for a press on the chart's Show orders: written here so the home page carries none of the demo, and held to the demo's own words by the test. */
export const SHOW_SAYS = "Show me the orders behind that chart";
/** Asked with every one of those orders ticked. */
export const PICKED_ASK = "Ship what is safe, cancel the likely fraud and hold anything unpaid";
/** What the demo sends for Allow once on the two changes, held the same way. */
export const ALLOW_SAYS = "Yes, mark 11 orders fulfilled, then cancel 2 orders";

/** How many orders it ticks, and how many of them end each way. The rest wait. */
export const PICKED = 17;
export const SHIPS = 11;
export const CANCELS = 2;
