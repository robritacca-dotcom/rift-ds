import { useSyncExternalStore } from "react";
import { BREAKPOINT_MOBILE_PX, mediaAbove } from "rift-ds/tokens/breakpoints";

/* The page's margin reaches the 40px a frameless table's hanging checkbox takes
   only above the mobile step, so below it the checkbox is an ordinary first
   column rather than hung off the screen's edge. */
const ROOMY_QUERY = mediaAbove(BREAKPOINT_MOBILE_PX);
const subscribe = (change: () => void) => {
  const media = window.matchMedia(ROOMY_QUERY);
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
};

/** Whether the page has room for a frameless table's `outerControl`. */
export const useRoomForOuterControl = () => useSyncExternalStore(subscribe, () => window.matchMedia(ROOMY_QUERY).matches, () => true);
