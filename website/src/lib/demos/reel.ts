/**
 * The home page's live frame of the Rift demo (components/HomeDemoFrame): the
 * demo's own page, driven by a script. The frame is named, and a page can read
 * its window's name before anything else runs, so the demo knows it is being
 * shown rather than used. It then keeps apart from the visitor's own demo,
 * with which it shares a tab's storage: it follows no store they paired, it is
 * drawn compact and narrow whatever they chose, and it paints no shader, since the
 * home page has one behind it.
 */
export const REEL_FRAME_NAME = "rift-demo-reel";

/** Whether this page is the home page's frame of the demo. */
export const inReel = () => typeof window !== "undefined" && window.name === REEL_FRAME_NAME;

/** What the script sends the frame's window once it is home again: the demo starts over at once, unasked, so the next time round opens on the page as it was. */
export const REEL_RESET_EVENT = "rift-demo-reel:reset";
