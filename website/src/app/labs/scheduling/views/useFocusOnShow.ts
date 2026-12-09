"use client";

/**
 * Focuses the first text field in a form once its Popover can take focus.
 * A Popover opened by state (a draft drawn, Create pressed) mounts its
 * content in the same commit as it starts to show, while its panel is still
 * fading in and not yet focusable, so `autoFocus` lands nowhere and the
 * reader's typing goes to the page. This tries each frame until focus sticks,
 * for at most a second, and gives up if the reader has focused something
 * else in the meantime.
 */

import { useEffect, type RefObject } from "react";

export function useFocusOnShow(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const before = document.activeElement;
    let frame = 0;
    let tries = 0;
    const attempt = () => {
      const field = ref.current?.querySelector<HTMLElement>("input:not([type=checkbox]), textarea");
      if (!field || document.activeElement === field) return;
      // The reader moved focus themselves: leave it where they put it.
      if (document.activeElement !== before && document.activeElement !== document.body) return;
      field.focus();
      if (document.activeElement !== field && ++tries < 60) frame = requestAnimationFrame(attempt);
    };
    attempt();
    return () => cancelAnimationFrame(frame);
  }, [ref]);
}
