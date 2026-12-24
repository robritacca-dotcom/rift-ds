"use client";

/* One block's live preview: its chromeless route in a frame, at a desktop,
   tablet or phone width the reader picks, with a choice of page for a block
   that writes several and a link to the one shown at full screen. The frame
   renders the page at the device's real width and scales it down to the
   column, so a desktop preview shows the desktop layout rather than whatever
   fits the column. A tablet and a phone stand on the dotted ground every
   device stage on the site uses. The phone is drawn as one (PhoneMock), and a block built on
   the app shell wears the iOS dressing in it (BlockPhone). The scale follows
   the stage's width through a ResizeObserver: one state update per resize,
   never per pointer move. A touch-first device runs the page only while the
   stage crosses the middle of the screen (lib/use-touch-first.ts). */

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "rift-ds/components/Button/Button";
import { SegmentedControl } from "rift-ds/components/SegmentedControl/SegmentedControl";
import DotBackground from "@/components/DotBackground/DotBackground";
import { FrameShimmer } from "@/components/FrameShimmer/FrameShimmer";
import { PHONE_SCREEN, PhoneMock } from "@/components/PhoneMock/PhoneMock";
import { syncFrameTheme } from "@/components/TemplateFrame/TemplateFrame";
import { APP_FRAME_ATTR } from "@/components/templates/AppFrame/AppFrame";
import { TOUCH_FRAME_MARGIN, useTouchFirst } from "@/lib/use-touch-first";
import s from "./page.module.css";

const DEVICES = [
  { value: "desktop", label: "Desktop", icon: "desktop_windows", width: 1440 },
  { value: "tablet", label: "Tablet", icon: "tablet", width: 820 },
  { value: "phone", label: "Phone", icon: "smartphone", width: PHONE_SCREEN.w },
] as const;

type Device = (typeof DEVICES)[number]["value"];

/** The height of the visible frame, in the column's pixels. */
const FRAME_HEIGHT = 640;

/** The phone, a little under life size, so the whole of it is in view. */
const PHONE_SCALE = 0.8;

export interface BlockPreviewPage {
  key: string;
  label: string;
  src: string;
}

export function BlockPreview({ pages, title }: { pages: BlockPreviewPage[]; title: string }) {
  const [pageKey, setPageKey] = useState(pages[0].key);
  const { src, label } = pages.find((page) => page.key === pageKey) ?? pages[0];
  const [device, setDevice] = useState<Device>("desktop");
  const [stageWidth, setStageWidth] = useState(0);
  const [loaded, setLoaded] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver(([entry]) => setStageWidth(entry.contentRect.width));
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const touch = useTouchFirst();
  const [near, setNear] = useState(false);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !touch) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setNear(entry.isIntersecting);
        if (!entry.isIntersecting) setLoaded(null);
      },
      { rootMargin: TOUCH_FRAME_MARGIN }
    );
    observer.observe(stage);
    return () => observer.disconnect();
  }, [touch]);

  const phone = device === "phone";
  const dress = useCallback(() => {
    const doc = frameRef.current?.contentDocument;
    if (!doc) return;
    syncFrameTheme(doc);
    doc.documentElement.toggleAttribute(APP_FRAME_ATTR, phone);
  }, [phone]);

  /* The page inside follows the site's theme and preset, live. */
  useEffect(() => {
    const observer = new MutationObserver(dress);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-brand"] });
    return () => observer.disconnect();
  }, [dress]);

  const width = DEVICES.find((d) => d.value === device)!.width;
  const scale = stageWidth ? Math.min(1, stageWidth / width) : 1;
  /* The phone's frame is another element than the others', so it loads anew. */
  const frameKey = `${phone ? "phone" : "wide"} ${src}`;
  const frame = (style: React.CSSProperties) => (
    <>
      {(!touch || near) && (
        <iframe
          key={frameKey}
          ref={frameRef}
          src={src}
          title={`${label}, ${device} width`}
          loading="lazy"
          className={s.frameDoc}
          style={style}
          onLoad={() => {
            dress();
            setLoaded(frameKey);
          }}
        />
      )}
      <FrameShimmer loading={loaded !== frameKey} />
    </>
  );

  return (
    <div className={s.preview}>
      <div className={s.previewBar}>
        {pages.length > 1 && (
          <SegmentedControl
            size="compact"
            aria-label={`${title} page`}
            segments={pages.map((page) => ({ value: page.key, label: page.label }))}
            value={pageKey}
            onValueChange={setPageKey}
          />
        )}
        <SegmentedControl
          size="compact"
          collapse
          aria-label={`${title} preview width`}
          segments={DEVICES.map(({ value, label, icon }) => ({ value, label, icon }))}
          value={device}
          onValueChange={(value) => setDevice(value as Device)}
        />
        <Button className={s.previewOpen} variant="tertiary" size="compact" label="Full screen" iconRight="open_in_new" href={src} target="_blank" />
      </div>
      <div ref={stageRef} className={device === "desktop" ? s.stage : `${s.stage} ${s.stageDevice}`}>
        {device !== "desktop" && <DotBackground contained />}
        {phone ? (
          <PhoneMock scale={Math.min(PHONE_SCALE, stageWidth / width)}>{frame({ width: "100%", height: "100%" })}</PhoneMock>
        ) : (
          <div className={s.frame} style={{ width: width * scale, height: FRAME_HEIGHT }}>
            {frame({ width, height: FRAME_HEIGHT / scale, transform: `scale(${scale})` })}
          </div>
        )}
      </div>
    </div>
  );
}
