"use client";

/**
 * Whether the visitor's device is touch-first, a phone or a tablet, which is
 * where a tab's memory is tight. A live preview is a whole second app beside
 * the page being read, and a few of them run iOS Safari's tab out of memory:
 * it reloads, runs out again and leaves "A problem repeatedly occurred" in the
 * page's place. So on these devices a preview is a picture where one is kept
 * (scripts/template-thumbnails.mjs), and a live frame runs only while it is on
 * screen. False on the server and through hydration.
 */
import { useSyncExternalStore } from "react";

const TOUCH_FIRST = "(hover: none)";

const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(TOUCH_FIRST);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

export const isTouchFirst = () => window.matchMedia(TOUCH_FIRST).matches;

/**
 * The IntersectionObserver margin a touch-first device mounts a live frame by:
 * the frame that crosses the middle of the screen runs, so two in view never
 * run together. scripts/validate-phone-frames.mjs holds every page to it.
 */
export const TOUCH_FRAME_MARGIN = "-50% 0px";

export const useTouchFirst = () => useSyncExternalStore(subscribe, isTouchFirst, () => false);
