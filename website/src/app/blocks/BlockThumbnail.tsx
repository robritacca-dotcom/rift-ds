"use client";

/* A block's card picture: the block itself, live and still. It frames the
   block's own preview at a desktop width and scales it to the card, so the
   picture follows the visitor's theme and can never go out of date. The
   frame loads as the card nears the screen, takes no pointer and no focus.
   A touch-first device shows the block's still instead, the one the
   playground's rail shows: a frame for every card is more than a phone's tab
   can hold (lib/use-touch-first.ts). */

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { FrameShimmer } from "@/components/FrameShimmer/FrameShimmer";
import { syncTemplateFrame } from "@/components/TemplateFrame/TemplateFrame";
import { blockPreviewPath } from "@/data/blocks";
import { useSiteTheme } from "@/lib/theme/use-theme-overrides";
import { useTouchFirst } from "@/lib/use-touch-first";
import s from "./BlockCardGrid.module.css";

const PAGE_WIDTH = 1280;

export function BlockThumbnail({ name }: { name: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setBox({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const touch = useTouchFirst();
  const mode = useSiteTheme();
  const scale = box.width / PAGE_WIDTH;
  const pageHeight = scale > 0 ? Math.round(box.height / scale) : 0;
  /* The picture follows the site's theme and preset, live, and shows no scrollbar. */
  const dress = useCallback(() => {
    const doc = frameRef.current?.contentDocument;
    if (doc) syncTemplateFrame(doc, pageHeight, false);
  }, [pageHeight]);
  useEffect(() => {
    const observer = new MutationObserver(dress);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-brand"] });
    return () => observer.disconnect();
  }, [dress]);
  return (
    <span ref={ref} className={s.frame}>
      {touch && (
        <Image
          src={`/images/templates/${name}-${mode === "light" ? "light" : "dark"}.jpg`}
          alt=""
          fill
          sizes="100vw"
          className={s.still}
          onLoad={() => setLoaded(true)}
        />
      )}
      {!touch && pageHeight > 0 && (
        <iframe
          ref={frameRef}
          onLoad={() => {
            dress();
            setLoaded(true);
          }}
          src={blockPreviewPath(name)}
          title=""
          tabIndex={-1}
          loading="lazy"
          className={s.frameDoc}
          style={{ width: PAGE_WIDTH, height: pageHeight, transform: `scale(${scale})` }}
        />
      )}
      <FrameShimmer loading={!loaded} />
    </span>
  );
}
