"use client";

/**
 * The demo page's browsing surface: a peek carousel of the demo's screens.
 * The first slide lines up with the content column's left edge, the next one
 * peeks in from the right, and the track runs off the viewport: a scroll-snap
 * scroller rather than the library Carousel, whose slides are locked to the
 * full viewport width.
 *
 * Each screen renders live through TemplateFrame (the shared scaled-iframe
 * window, which owns the mount and theme rules), mounted
 * against the track so only the slides near it load. A touch device shows each
 * as a picture instead (scripts/capture-template-thumbnails.mjs shoots them),
 * because the live app in several frames runs a phone's tab out of memory; the
 * device toggle goes with the live frames. The slides are the Rift
 * demo's pages that carry a `tryThis` in data/demos/registry.json, in its
 * order (and a row opened, where a page names one in `opened`), so a screen the demo gains gets its slide from its own row.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "rift-ds/components/Button/Button";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import { SegmentedControl } from "rift-ds/components/SegmentedControl/SegmentedControl";
import { allDemoPages, demoById } from "@/data/demos";
import {
  DEVICES,
  TemplateFrame,
  type DeviceKey,
} from "@/components/TemplateFrame/TemplateFrame";
import styles from "./page.module.css";

/** The screens with something to try, in the demo's own order, each followed by one of its rows opened where it names one. */
const SCREENS = allDemoPages(demoById("rift")!)
  .filter((page) => page.tryThis)
  .flatMap(({ id, path, title, description, tryThis, sample, opened }) => {
    const src = sample ? `${path}?sample=1` : undefined;
    const screen = { id, path, src, title, description, tryThis };
    return opened
      ? [screen, { ...opened, id: `${id}-${opened.view}`, path: `${path}#${opened.opens}`, src: `${src ?? path}#${opened.view}` }]
      : [screen];
  });

/** A screen's picture in each mode, held to the registry by scripts/validate-template-thumbnails.mjs. */
const stillOf = (id: string) => ({ light: `/images/demo/${id}-light.jpg`, dark: `/images/demo/${id}-dark.jpg` });

const SLIDE_COUNT = SCREENS.length;

export default function TemplateShowcase() {
  const bleedRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [device, setDevice] = useState<DeviceKey>("desktop");

  /* Full bleed, measured: 100vw includes the scrollbar on platforms with a
     classic one, which puts a few pixels of horizontal scroll on the page.
     The real viewport width is the root element's clientWidth, so the bleed
     is sized from it (the CSS falls back to 100vw before hydration). */
  useEffect(() => {
    const bleed = bleedRef.current;
    if (!bleed) return;
    const set = () =>
      bleed.style.setProperty(
        "--bleed-width",
        `${document.documentElement.clientWidth}px`
      );
    set();
    const observer = new ResizeObserver(set);
    observer.observe(document.documentElement);
    return () => observer.disconnect();
  }, []);

  /* One snap step: the distance between the first two slides' left edges
     (slide width plus the track gap), measured rather than restated. */
  const slideStep = () => {
    const track = trackRef.current;
    if (!track || track.children.length < 2) return 1;
    const first = track.children[0] as HTMLElement;
    const second = track.children[1] as HTMLElement;
    return second.offsetLeft - first.offsetLeft || 1;
  };

  const onScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const index = Math.round(track.scrollLeft / slideStep());
    setActive(Math.max(0, Math.min(SLIDE_COUNT - 1, index)));
  }, []);

  /* Programmatic moves ride the track's CSS scroll-behavior, so the
     reduced-motion override lives in one place (the stylesheet). */
  const scrollToSlide = useCallback((index: number) => {
    trackRef.current?.scrollTo({ left: index * slideStep() });
  }, []);

  return (
    <div ref={bleedRef} className={styles.showcaseBleed}>
      {/* One toggle re-frames every preview: the same live screen,
          rendered at a device's own viewport, breakpoints and all. */}
      <div className={styles.deviceToggle}>
        <SegmentedControl
          segments={Object.entries(DEVICES).map(([value, d]) => ({
            value,
            label: d.label,
            icon: d.icon,
          }))}
          value={device}
          onValueChange={(value) => setDevice(value as DeviceKey)}
          size="compact"
          collapse
          aria-label="Preview device size"
        />
      </div>
      <div ref={trackRef} className={styles.track} onScroll={onScroll}>
        {SCREENS.map((screen) => (
          <div key={screen.id} className={styles.slide}>
            <TemplateFrame href={screen.path} src={screen.src} title={screen.title} device={device} rootRef={trackRef} still={stillOf(screen.id)} />
            <div className={styles.slideCaption}>
              <div className={styles.slideText}>
                <h2 className={styles.slideTitle}>{screen.title}</h2>
                <p className={styles.slideDescription}>{screen.description}</p>
                <p className={styles.slideTry}>{screen.tryThis}</p>
              </div>
              <Button
                href={screen.path}
                target="_blank"
                rel="noopener noreferrer"
                variant="secondary"
                label="Open this screen"
                iconRight="open_in_new"
              />
            </div>
          </div>
        ))}
      </div>

      <div className={styles.controls}>
        <div className={styles.dots}>
          {Array.from({ length: SLIDE_COUNT }, (_, index) => (
            <button
              key={index}
              type="button"
              className={`${styles.dot} ${index === active ? styles.dotActive : ""}`}
              aria-label={`Go to slide ${index + 1}`}
              aria-current={index === active || undefined}
              onClick={() => scrollToSlide(index)}
            />
          ))}
        </div>
        <div className={styles.arrows}>
          <IconButton
            icon="chevron_left"
            variant="primary"
            tone="neutral"
            label="Previous screen"
            tooltip={false}
            disabled={active === 0}
            onClick={() => scrollToSlide(active - 1)}
          />
          <IconButton
            icon="chevron_right"
            variant="primary"
            tone="neutral"
            label="Next screen"
            tooltip={false}
            disabled={active === SLIDE_COUNT - 1}
            onClick={() => scrollToSlide(active + 1)}
          />
        </div>
      </div>
    </div>
  );
}
