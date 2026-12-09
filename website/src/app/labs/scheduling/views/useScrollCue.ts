"use client";

/**
 * The scroll treatment for a panel that scrolls on its own: a callback ref
 * that writes the cue attributes straight to the node, never through React
 * state.
 *
 *   - `data-scroll-start` / `data-scroll-end` while content is hidden above
 *     or below, which the stylesheet turns into an edge fade;
 *   - `data-scrolling` while the reader scrolls, settled by
 *     MOTION_SCROLL_SETTLE_MS, so the scroll bar shows only then (the chat
 *     thread's recipe);
 *   - `--lab-gutter`, the width the scroll bar's gutter takes (0 where the
 *     platform overlays it), so the stylesheet can tuck the bar into the
 *     popover's padding and keep the content's margins even.
 *
 * Pass a ref to have it filled as well, for a hook that needs the node.
 */

import { useCallback, type RefObject } from "react";
import { MOTION_SCROLL_SETTLE_MS } from "rift-ds/tokens/motion";

export function useScrollCue<T extends HTMLElement>(ref?: RefObject<T | null>) {
  return useCallback(
    (node: T | null) => {
      if (ref) ref.current = node;
      if (!node) return;
      let settle = 0;
      const mark = () => {
        const style = getComputedStyle(node);
        const borders = parseFloat(style.borderInlineStartWidth) + parseFloat(style.borderInlineEndWidth);
        node.style.setProperty("--lab-gutter", `${Math.max(0, node.offsetWidth - node.clientWidth - borders)}px`);
        const hidden = node.scrollHeight - node.clientHeight;
        node.toggleAttribute("data-scroll-start", hidden > 1 && node.scrollTop > 1);
        node.toggleAttribute("data-scroll-end", hidden > 1 && node.scrollTop < hidden - 1);
      };
      const onScroll = () => {
        mark();
        node.setAttribute("data-scrolling", "");
        window.clearTimeout(settle);
        settle = window.setTimeout(() => node.removeAttribute("data-scrolling"), MOTION_SCROLL_SETTLE_MS);
      };
      mark();
      const observer = new ResizeObserver(mark);
      observer.observe(node);
      for (const child of Array.from(node.children)) observer.observe(child);
      node.addEventListener("scroll", onScroll, { passive: true });
      return () => {
        observer.disconnect();
        node.removeEventListener("scroll", onScroll);
        window.clearTimeout(settle);
        if (ref) ref.current = null;
      };
    },
    [ref],
  );
}
