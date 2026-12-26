"use client";

/**
 * One template drawn live: the template's own page in a scaled, inert
 * same-origin iframe (BlurBackground detects the frame and drops its GL
 * context, and --layout-viewport-height is pinned so viewport-tall shells
 * get a fixed size) inside a bordered shell, with a link overlay that opens
 * it full screen. The frame mounts only once the shell nears the viewport
 * (see LIVE_MARGIN), because every preview is a whole app document. It
 * follows the site's theme and preset live, and wears the site's shader loader
 * until it has loaded (FrameShimmer). A phone shows the page's own phone
 * layout. The demo page's carousel draws its previews with it.
 *
 * Given a `still`, a touch-first device shows that picture and never mounts
 * the page; without one it runs the page only while the shell is on screen
 * (lib/use-touch-first.ts says why).
 */

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type React from "react";
import { APP_FRAME_ATTR } from "@/components/templates/AppFrame/AppFrame";
import { FrameShimmer } from "@/components/FrameShimmer/FrameShimmer";
import { ownFrameSheets } from "@/lib/own-frame-sheets";
import { useSiteTheme } from "@/lib/theme/use-theme-overrides";
import { useTouchFirst } from "@/lib/use-touch-first";
import styles from "./TemplateFrame.module.css";

/* The design viewports a template can be drawn at before scaling into
   its slide. Desktop is the 16:10 frame the covers use; tablet and
   mobile are common portrait devices, so the previews exercise the
   same breakpoints a real device would (the sidebar drawer included).
   The slide keeps the desktop frame's height at every size — narrower
   devices centre inside it like hardware on a stage. */
export const DEVICES = {
  desktop: { label: "Desktop", icon: "desktop_windows", w: 1440, h: 900 },
  tablet: { label: "Tablet", icon: "tablet_mac", w: 834, h: 1112 },
  mobile: { label: "Mobile", icon: "smartphone", w: 390, h: 844 },
} as const;
export type DeviceKey = keyof typeof DEVICES;

/* How far past its scroller's edges a frame counts as near enough to
   mount: what is visible plus the next one about to arrive, sideways in
   a carousel and vertically on a page. */
const LIVE_MARGIN = "25%";

/** The page inside a frame wears the site's theme and preset: same-origin, so the board's applyTheme pattern reaches straight into the document. It also gets stylesheets of its own, so a resize of this page leaves it alone. */
export function syncFrameTheme(doc: Document) {
  ownFrameSheets(doc);
  const theme = document.documentElement.getAttribute("data-theme") ?? "dark";
  doc.documentElement.setAttribute("data-theme", theme);
  /* The absence rides along too: "default" is the attribute removed. */
  const brand = document.documentElement.getAttribute("data-brand");
  if (brand) doc.documentElement.setAttribute("data-brand", brand);
  else doc.documentElement.removeAttribute("data-brand");
}

/**
 * A preview that is a picture rather than a page: the theme, the viewport it is
 * drawn for, and no scrollbar of its own (the frame is inert either way).
 */
export function syncTemplateFrame(doc: Document, designH: number, app: boolean) {
  syncFrameTheme(doc);
  doc.documentElement.style.setProperty("--layout-viewport-height", `${designH}px`);
  doc.documentElement.style.overflow = "hidden";
  /* A phone on the home page previews its template as an app: its top app bar and
     tab bar in place of the web top bar and sidebar (AppFrame owns the
     dressing; the full template page never carries the flag). */
  if (app) doc.documentElement.setAttribute(APP_FRAME_ATTR, "");
  else doc.documentElement.removeAttribute(APP_FRAME_ATTR);
  /* The preview is a picture, not a scroll surface: inner scroll
     areas (a DataTable's wrapper, the Gantt's track) keep working in
     the real page but their bars are noise at postage-stamp scale —
     hide every scrollbar inside the frame. */
  if (!doc.getElementById("preview-scrollbars")) {
    const style = doc.createElement("style");
    style.id = "preview-scrollbars";
    style.textContent = "*{scrollbar-width:none}*::-webkit-scrollbar{display:none}";
    doc.head.appendChild(style);
  }
}

export function TemplateFrame({
  href,
  src = href,
  title,
  device,
  rootRef,
  still,
  className = "",
}: {
  /** The template's route. */
  href: string;
  /** The address the frame draws, when it is not the one the link opens. */
  src?: string;
  /** The template's name, for the frame title and the open link. */
  title: string;
  /** The device viewport the template is drawn at. */
  device: DeviceKey;
  /** The scroller the frame mounts against; the viewport when omitted. */
  rootRef?: React.RefObject<HTMLElement | null>;
  /** A desktop picture of the page in each mode, shown in place of the live page on a touch-first device. */
  still?: { light: string; dark: string };
  /** Extra class on the shell, for a host that reshapes the window. */
  className?: string;
}) {
  const { w: designW, h: designH } = DEVICES[device];
  const shellRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [live, setLive] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const touch = useTouchFirst();
  const mode = useSiteTheme();
  const picture = touch && still ? still[mode === "light" ? "light" : "dark"] : undefined;
  const pictured = picture !== undefined;

  /* Mount the frame as it nears the viewport (or its scroller's), unless a picture
     stands in for it. A touch-first device with no picture waits until it is on screen, and releases it once the slide is far again, because that is where
     memory is tight; elsewhere a loaded preview stays, so scrolling back
     never shows it reloading. */
  useEffect(() => {
    const shell = shellRef.current;
    if (!shell || pictured) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setLive(true);
        else if (touch) {
          setLive(false);
          setLoaded(false);
        }
      },
      { root: rootRef?.current ?? null, rootMargin: touch ? "0px" : LIVE_MARGIN }
    );
    observer.observe(shell);
    return () => observer.disconnect();
  }, [rootRef, pictured, touch]);

  const sync = useCallback(() => {
    const doc = frameRef.current?.contentDocument;
    if (!doc) return;
    syncTemplateFrame(doc, designH, false);
  }, [designH]);

  useEffect(() => {
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-brand"],
    });
    return () => observer.disconnect();
  }, [sync]);

  /* The frame is drawn at the device size and scaled to fit the shell's
     height (the shell holds the desktop frame's aspect at every device,
     so a host's geometry never jumps). */
  useEffect(() => {
    const shell = shellRef.current;
    if (!shell) return;
    const observer = new ResizeObserver(() => {
      /* Device modes float on the dotted stage with safe padding all
         round; desktop fills the shell edge to edge as before. */
      const pad = device === "desktop" ? 0 : 24;
      shell.style.setProperty(
        "--frame-scale",
        `${(shell.clientHeight - pad * 2) / designH}`
      );
    });
    observer.observe(shell);
    return () => observer.disconnect();
  }, [designH, device]);

  return (
    <div
      ref={shellRef}
      className={`${styles.frameShell} ${device !== "desktop" ? styles.frameShellDevice : ""} ${className}`}
      style={{ "--design-w": `${designW}px`, "--design-h": `${designH}px` } as React.CSSProperties}
    >
      <div className={styles.frameViewport}>
        {picture && (
          <Image src={picture} alt="" fill sizes="85vw" className={styles.still} onLoad={() => setLoaded(true)} />
        )}
        {live && !pictured && (
          <iframe
            ref={frameRef}
            src={src}
            title={title}
            className={styles.frame}
            tabIndex={-1}
            onLoad={() => {
              sync();
              setLoaded(true);
            }}
          />
        )}
        <FrameShimmer loading={!loaded || !(live || pictured)} />
      </div>
      <Link
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.frameLink}
        aria-label={`Open ${title} in a new tab`}
      />
    </div>
  );
}
