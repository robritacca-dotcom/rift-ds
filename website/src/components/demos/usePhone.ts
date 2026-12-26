"use client";

import { useSyncExternalStore } from "react";
import { BREAKPOINT_PHONE_PX, mediaBelow } from "rift-ds/tokens/breakpoints";

const PHONE = mediaBelow(BREAKPOINT_PHONE_PX);
const watch = (onChange: () => void) => {
  const media = window.matchMedia(PHONE);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};

/** Whether the page is at a phone's width, for what a demo draws differently there: a row of buttons folded to their icons, a list a few at a time. False on the server. */
export const usePhone = () => useSyncExternalStore(watch, () => window.matchMedia(PHONE).matches, () => false);
