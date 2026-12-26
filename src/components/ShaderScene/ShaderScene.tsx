'use client';

import React from 'react';
import { MOTION_RENDERER_WATCHDOG_MS, MOTION_RESIZE_SETTLE_MS, MOTION_SHADER_COLOR_CHECK_MS } from '../../tokens/motion';
import { createFramePacer } from '../../behaviors/framePacer';
import { PASSES } from './passes';
import { warnOnce } from '../../behaviors/devWarning';
import { sceneProblems } from './assemble';
import { coloursFor, createRendererWhenLinked, glyphFontFor, modeAt, type Renderer } from './renderer';
import { SCENES } from './scenes';
import { defaultsFor, type ShaderSceneSource, type Values } from './types';
import './ShaderScene.css';

/* At most one drawing-buffer pixel per CSS pixel, unless the scene asks for
   more. The horizon and the rift are soft light, layered noise with no
   edge finer than a CSS pixel, so a 2x screen's extra pixels were invisible
   and quadrupled the fill: the horizon runs fourteen layered noise lookups
   per pixel, and a full-width band at 2x was six million pixels a frame. A
   scene that prints type declares its own cap (`pixelRatio` in scenes.ts),
   since type at 1x on a 2x screen is soft, and so does the galaxy, whose
   stars are points. */
const MAX_PIXEL_RATIO = 1;
/* 30fps, as ShaderField holds at rest: the scenes drift on cycles of
   tens of seconds, too slowly for 60fps to be visible, and every frame
   skipped is a whole scene's fill the GPU gives back to the page. */
const FRAME_MS = 1000 / 30;
/* How often the frame loop asks whether the scene's colours still resolve to
   what it last uploaded. The theme observer covers every change an attribute
   on the root announces; this covers the ones nothing announces (a token
   stylesheet that lands after the scene mounted, a sheet swapped under it),
   which would otherwise leave the scene painting the old colours, a white
   band on a dark page, until a reload. */
const COLOUR_CHECK_MS = MOTION_SHADER_COLOR_CHECK_MS;

/** The scenes the library ships, picked by id. */
export type ShaderSceneId = 'horizon' | 'rift' | 'glyphs' | 'prism' | 'meteors' | 'waves' | 'aurora' | 'highway' | 'ocean' | 'sky' | 'galaxy' | 'tide';

/**
 * How the scene resolved, the same three states ShaderField reports.
 * `pending` while the GL context comes up (bounded by a watchdog), `active`
 * once a frame has painted, `unavailable` when it is disabled, WebGL2
 * cannot run it or its context is lost (it returns to `active` when the
 * context comes back, or after it rebuilds on a fresh canvas once it is
 * near the screen, passing through `pending`).
 */
export type ShaderSceneStatus = 'pending' | 'active' | 'unavailable';

/** One finishing pass's setting: whether it runs, and its own settings. */
export type ShaderScenePassSetting = {
  /** Run the pass. Each pass has its own default. */
  on?: boolean;
  /** The pass's settings, merged over its defaults. */
  params?: Partial<Record<string, number>>;
};

/** Props owned by ShaderScene itself; everything else falls through to the root. */
type ShaderSceneOwnProps = {
  /**
   * The scene to paint: one of the library's by id, or a scene of your own as
   * a `ShaderSceneSource` (its colour roles, its settings and the GLSL that
   * paints it). The library's are `horizon`, a planet's limb at night, `rift`, a glowing tear, `glyphs`, soft light printed in type, `prism`, beams of light split into a spectrum, `meteors`, a shower over a planet's edge, `waves`, a rolling sea of points, `highway`, a straight highway at night drawn in light trails, `aurora`, ribbons of colour round a void, `ocean`, open water from above with sea life drawn in type, turquoise on a light page and moonlit on a dark one, `sky`, cloud massed overhead and burning with a low sun, a golden hour on a light page and the last of a sunset under a night sky on a dark one, `galaxy`, a spiral galaxy seen at a slant, deep in a field of stars, and `tide`, dusk over still water smeared like a long exposure, a periwinkle evening on a light page and the last of the light on a dark one. A scene of your own is compared by content, so
   * an object written inline rebuilds nothing until what it says changes.
   */
  scene?: ShaderSceneId | ShaderSceneSource;
  /**
   * The scene's settings, merged over its defaults (`SHADER_SCENES` lists each
   * library scene's keys and ranges; your own scene declares its own), so
   * passing one changes one thing. Changing them
   * never rebuilds the GL state.
   */
  params?: Partial<Record<string, number>>;
  /**
   * The finishing passes (`scrim`, `vignette`, `fadeTop`, `fadeBottom`,
   * `grain`), each merged over its defaults.
   */
  passes?: Partial<Record<string, ShaderScenePassSetting>>;
  /** Scene seconds per second: how fast it moves. 0 holds it still. */
  speed?: number;
  /**
   * A ref the scene reads every frame in place of `params`, `passes` and
   * `speed`, for a host that tunes it by drag: writing the ref moves the
   * scene and renders nothing. Empty falls back to the props.
   */
  liveRef?: React.RefObject<Values | null>;
  /**
   * False never starts WebGL and reports `unavailable`, painting nothing:
   * the kill switch, as on ShaderField.
   */
  enabled?: boolean;
  /**
   * Called whenever the status changes. Drive a fallback from this, or lay
   * one under the scene: it paints nothing until it is `active`, so what
   * shows while it is pending or cannot run is the caller's design
   * decision.
   */
  onStatusChange?: (status: ShaderSceneStatus) => void;
  /**
   * Called with the compiler's log when the scene's GLSL fails to compile or
   * link, for a scene of your own. Its line numbers count from the first
   * line of the scene's `glsl`, written `1:<line>`. The status becomes
   * `unavailable` as well, and the log still reaches the console. Replaces
   * the native `onError` attribute, which a scene's root never fires.
   */
  onError?: (message: string) => void;
  /** Additional CSS classes */
  className?: string;
};

export interface ShaderSceneProps
  extends ShaderSceneOwnProps,
    Omit<React.ComponentPropsWithRef<'div'>, keyof ShaderSceneOwnProps> {}

const DEFAULT_SPEED = 1.6;

/**
 * ShaderScene paints one of the system's shader scenes, a horizon, a rift,
 * a field of glyphs, a prism, a meteor shower, a sea of points, an aurora, a night highway, an ocean seen from above, a sky of burning cloud, a spiral galaxy or dusk over still water, in WebGL2, with finishing passes over it (a scrim, a vignette, top and
 * bottom fades to the page, film grain). Its colours are the background
 * field's roles (`--color-ambient-*`) read from the live cascade at the
 * scene, so it re-themes with `data-theme`, a preset or any scoped override,
 * and its fades melt into the page ground.
 *
 * It paints a scene of your own the same way: pass `scene` a
 * `ShaderSceneSource` and it gets the same uniforms, noise helpers, passes,
 * light-mode handling and budget the library's scenes do. A scene that
 * fails to compile reports `unavailable` and hands its log to `onError`.
 *
 * The scenes are designed for dark mode. They work in light mode, but dark
 * mode is recommended: set `data-theme="dark"` on a scene's container to
 * show its night on a page of either mode.
 *
 * Every scene but the ocean and the sky is a night scene: it adds light over a dark
 * ground. On a light page each computes its light against a dark ground of
 * its own and lays it onto the page as colour, its brightest marks as a
 * deepened ink of the scene's lead colour, so it reads as a dawn on paper
 * rather than a dark block, and a crest or a beam stays visible on white. The ocean paints both: a turquoise shallow
 * over a light page ground, deep moonlit water over a dark one. The sky does
 * too: a golden hour over a light ground, the last of a sunset under a night sky
 * over a dark one. Which of the two a scene paints follows the nearest
 * `data-theme` above it, not only the page's, so a scene inside a region
 * pinned to dark shows its night on a light page. Nothing here
 * sets `data-theme`, which would hide a preset's colours.
 *
 * It is scenery, not interface. It fills its positioned ancestor and is inert
 * to pointer events and to assistive tech; give the ancestor the placement and
 * the clipping. It honours reduced motion in JavaScript, holding a still frame
 * that still answers its settings. Like ShaderField it paints nothing until
 * its first frame is drawn, then fades in, so where WebGL2 is unavailable
 * whatever lies under it (the page, or a fallback of the caller's) shows.
 */
export function ShaderScene({
  scene = 'horizon',
  params,
  passes,
  speed = DEFAULT_SPEED,
  liveRef,
  enabled = true,
  onStatusChange,
  onError,
  className = '',
  ref,
  ...rest
}: ShaderSceneProps) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  /* What the scene says, as a string: an id for one of the library's, the
     content for one of the caller's. The program is built from this, never
     from the object's identity, so a scene written inline in a render
     compiles once and again only when it changes. */
  const sceneKey = React.useMemo(() => {
    if (typeof scene === 'string') return scene;
    const shipped = SCENES.find((s) => s === scene);
    if (shipped) return shipped.id;
    return JSON.stringify({
      colours: scene.colours,
      mode: scene.mode,
      glyphs: scene.glyphs,
      pixelRatio: scene.pixelRatio,
      params: scene.params.map((param) => ({
        key: param.key,
        label: param.label,
        min: param.min,
        max: param.max,
        step: param.step,
        default: param.default,
      })),
      glsl: scene.glsl,
    });
  }, [scene]);
  const custom = sceneKey.startsWith('{');
  const definition = React.useMemo<ShaderSceneSource>(
    () => (custom ? JSON.parse(sceneKey) : (SCENES.find((s) => s.id === sceneKey) ?? SCENES[0])),
    [custom, sceneKey]
  );

  /* The props merged over the defaults, kept in a ref the frame loop reads,
     so a new prop moves the scene without rebuilding the program. */
  const merged = React.useMemo<Values>(
    () => ({
      speed,
      scene: { ...defaultsFor(definition.params), ...params } as Record<string, number>,
      passes: Object.fromEntries(
        PASSES.map((pass) => {
          const setting = passes?.[pass.id];
          return [
            pass.id,
            {
              on: setting?.on ?? pass.on,
              params: { ...defaultsFor(pass.params), ...setting?.params } as Record<string, number>,
            },
          ];
        })
      ),
    }),
    [definition, params, passes, speed]
  );
  const mergedRef = React.useRef(merged);
  React.useEffect(() => {
    mergedRef.current = merged;
  }, [merged]);

  /* 'failed' and 'painted' come from the GL effect; the watchdog bounds a
     context that never paints, so pending can never be terminal. */
  const [gl, setGl] = React.useState<'pending' | 'failed' | 'painted'>('pending');
  const [gaveUp, setGaveUp] = React.useState(false);
  /* Bumped when a lost GL context comes back, which rebuilds the renderer:
     everything made on the old context died with it. */
  const [restored, setRestored] = React.useState(0);
  /* Rebuilds since the last painted frame: a page asking for more contexts
     than the browser keeps would otherwise trade them back and forth, so
     after two the scene waits for the browser to hand its context back. */
  const rebuildsWithoutPaint = React.useRef(0);
  /* True while the scene's program is compiling. That happens away from the
     main thread and takes as long as the driver takes, so the watchdog waits
     it out: it bounds a context that never paints, not a compile. */
  const compiling = React.useRef(false);
  React.useEffect(() => {
    if (!enabled || gl !== 'pending') return;
    let timer = 0;
    const check = () => {
      if (compiling.current) timer = window.setTimeout(check, MOTION_RENDERER_WATCHDOG_MS);
      else setGaveUp(true);
    };
    timer = window.setTimeout(check, MOTION_RENDERER_WATCHDOG_MS);
    return () => window.clearTimeout(timer);
  }, [enabled, gl]);
  const status: ShaderSceneStatus =
    !enabled || gl === 'failed'
      ? 'unavailable'
      : gl === 'painted'
        ? 'active'
        : gaveUp
          ? 'unavailable'
          : 'pending';
  const notify = React.useRef(onStatusChange);
  React.useEffect(() => {
    notify.current = onStatusChange;
  }, [onStatusChange]);
  React.useEffect(() => {
    notify.current?.(status);
  }, [status]);
  const reportError = React.useRef(onError);
  React.useEffect(() => {
    reportError.current = onError;
  }, [onError]);

  const setRef = (node: HTMLDivElement | null) => {
    hostRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };

  React.useEffect(() => {
    if (!enabled) return;
    const host = hostRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext('webgl2', { antialias: false, alpha: false });
    /* A scene of the caller's is checked for the mistakes a compiler log
       would not explain, in development only. */
    if (host && custom) {
      const styles = getComputedStyle(host);
      sceneProblems(definition, PASSES, (property) => styles.getPropertyValue(property).trim() !== '').forEach(warnOnce);
    }
    /* A context the browser takes back (a GPU reset, a driver update, too
       many contexts on the page, where the browser drops the one least
       recently drawn, so a scene paused off screen goes first) leaves the
       canvas blank while every call still succeeds. Report it, so the
       status stops saying `active` and the caller's fallback shows, and
       ask for the context back: when it comes, the effect runs again and
       builds a renderer on it. A scene near the screen does not wait on
       the browser: it rebuilds on a fresh canvas (the canvas is keyed on
       the rebuild count), at once if it is in view, or as it comes back
       into view. Listened for on a scene that failed to start too, which
       may have been handed a context that was already lost. */
    let lost = false;
    let near = false;
    let rebuildFrame = 0;
    /* The frame loop's switches, which the renderer fills in once it exists:
       the scene is watched from the start, and draws from the moment its
       program has linked. */
    let start = () => {};
    let stop = () => {};
    const rebuild = () => {
      if (rebuildsWithoutPaint.current >= 2) return;
      rebuildsWithoutPaint.current += 1;
      setGl('pending');
      setRestored((count) => count + 1);
    };
    const onContextLost = (event: Event) => {
      event.preventDefault();
      lost = true;
      setGl('failed');
      if (near) rebuildFrame = requestAnimationFrame(rebuild);
    };
    const onContextRestored = () => {
      setGl('pending');
      setRestored((count) => count + 1);
    };
    canvas?.addEventListener('webglcontextlost', onContextLost);
    canvas?.addEventListener('webglcontextrestored', onContextRestored);
    const unlisten = () => {
      cancelAnimationFrame(rebuildFrame);
      canvas?.removeEventListener('webglcontextlost', onContextLost);
      canvas?.removeEventListener('webglcontextrestored', onContextRestored);
    };
    if (!host || !canvas || !context) {
      /* Reported from a frame, not the effect body, so the effect never
         sets state synchronously. */
      const failed = requestAnimationFrame(() => setGl('failed'));
      return () => {
        cancelAnimationFrame(failed);
        unlisten();
      };
    }

    /* Watched from the start, so a context lost while the program compiles
       still knows whether the scene is near the screen. */
    const visibilityObserver =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(
            (entries) => {
              near = entries[entries.length - 1].isIntersecting;
              if (!near) stop();
              else if (lost) rebuild();
              else start();
            },
            { rootMargin: '200px 0px' }
          );
    visibilityObserver?.observe(host);
    if (!visibilityObserver) near = true;

    /* Everything that needs the program: the colours, the frame loop and
       what keeps them current. Returns its own teardown. */
    const run = (renderer: Renderer) => {

      /* What the scene's colours resolve to at the host right now, as text:
         cheap to read and compare, so the loop can ask whether an upload has
         gone stale without paying for a full read. */
      const colourTokens = ['--color-bg-page-primary', ...definition.colours];
      const colourSignature = () => {
        const styles = getComputedStyle(host);
        return [
          modeAt(host),
          ...colourTokens.map((token) => styles.getPropertyValue(token).trim()),
        ].join('|');
      };
      let appliedColours = '';
      let coloursChecked = 0;
      /* The colours, and for a type scene the face its ramp is drawn in: a
         preset can change both. */
      const applyColours = () => {
        appliedColours = colourSignature();
        renderer.setColours(coloursFor(host, definition));
        renderer.setGlyphs(glyphFontFor(host));
      };
      /* The drawing buffer is sized inside the frame that paints it, as
         ShaderField's is, never from the resize observer: setting a canvas's
         size clears it, and the observer runs after the frame's draw, so a
         buffer resized there reached the screen empty, a flash of the page
         ground on every step of a window drag. Compared first, since
         reallocating is the expensive part. Between throttled frames the old
         buffer stretches to the new box, which reads as nothing at all. */
      let ratio = 1;
      /* The host's box, measured only after the resize observer says it
         changed. Asking every frame made the browser lay the page out in the
         middle of whatever else the frame was doing, which on a page that is
         still mounting is the whole page, once per scene. */
      let boxWidth = 0;
      let boxHeight = 0;
      let boxStale = true;
      const fit = () => {
        ratio = Math.min(definition.pixelRatio ?? MAX_PIXEL_RATIO, window.devicePixelRatio || 1);
        if (boxStale) {
          boxStale = false;
          boxWidth = host.clientWidth;
          boxHeight = host.clientHeight;
        }
        const width = Math.max(1, Math.round(boxWidth * ratio));
        const height = Math.max(1, Math.round(boxHeight * ratio));
        if (canvas.width === width && canvas.height === height) return;
        canvas.width = width;
        canvas.height = height;
      };

      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let time = 20;
      let last = performance.now();
      let frame = 0;
      let painted = false;
      const pacer = createFramePacer();
      const draw = (now: number) => {
        frame = requestAnimationFrame(draw);
        if (lost) return;
        /* Held to a whole number of the display's ticks (framePacer.ts says
           why): a fixed threshold in milliseconds sat beside a tick at some
           refresh rates, and frames were held unevenly. */
        const due = pacer.due(now, last, FRAME_MS);
        if (painted && !due) return;
        if (now - coloursChecked >= COLOUR_CHECK_MS) {
          coloursChecked = now;
          if (colourSignature() !== appliedColours) applyColours();
        }
        const values = liveRef?.current ?? mergedRef.current;
        const dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        if (!still) time += dt * values.speed;
        fit();
        renderer.draw(values, time, canvas.width, canvas.height, ratio);
        if (!painted) {
          painted = true;
          rebuildsWithoutPaint.current = 0;
          setGl('painted');
        }
      };
      /* The loop runs only near the screen, as ShaderField's does: it stops
         when the scene scrolls away and starts again 200px before it returns,
         so a page of stages draws only the ones in view. A hidden tab stops
         requestAnimationFrame by itself. */
      start = () => {
        if (frame) return;
        last = performance.now();
        frame = requestAnimationFrame(draw);
      };
      stop = () => {
        cancelAnimationFrame(frame);
        frame = 0;
      };

      applyColours();
      start();
      /* A code face still on its way draws the ramp in a fallback; draw it
         again once the fonts land. */
      let mounted = true;
      if (definition.glyphs) {
        document.fonts?.ready.then(() => {
          if (!mounted) return;
          renderer.setGlyphs('');
          renderer.setGlyphs(glyphFontFor(host));
        });
      }
      /* A paused scene (scrolled away) still has to fill a box that changed:
         one frame at the time it stopped on, sized and painted together. It
         waits for the resize to settle, since nobody can see it, and a new
         buffer makes the page wait on the graphics process. */
      let settled = 0;
      const fillPaused = () => {
        if (frame || lost) return;
        fit();
        renderer.draw(liveRef?.current ?? mergedRef.current, time, canvas.width, canvas.height, ratio);
      };
      const sizeObserver = new ResizeObserver(() => {
        boxStale = true;
        window.clearTimeout(settled);
        if (!frame) settled = window.setTimeout(fillPaused, MOTION_RESIZE_SETTLE_MS);
      });
      sizeObserver.observe(host);
      /* A theme flip, a preset and a live override (an inline custom property
         on the root) all re-read the colours. */
      const themeObserver = new MutationObserver(applyColours);
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme', 'data-brand', 'style'],
      });
      /* A stylesheet that finishes loading after the scene mounted changes
         what the tokens resolve to and announces it only here: `load` does
         not bubble, so it is caught on the way down. */
      const onSheetLoad = (event: Event) => {
        if (event.target instanceof HTMLLinkElement && colourSignature() !== appliedColours) applyColours();
      };
      document.addEventListener('load', onSheetLoad, true);

      return () => {
        mounted = false;
        document.removeEventListener('load', onSheetLoad, true);
        stop();
        window.clearTimeout(settled);
        sizeObserver.disconnect();
        themeObserver.disconnect();
        renderer.dispose();
      };
    };

    /* The program compiles and links away from the main thread, and the
       scene starts when it has: asking sooner would hold the page still
       for as long as the driver takes (whenProgramLinked). */
    let teardown: (() => void) | null = null;
    let failedFrame = 0;
    compiling.current = true;
    const cancelBuild = createRendererWhenLinked(
      context,
      definition,
      PASSES,
      (log) => {
        console.warn(log);
        reportError.current?.(log);
      },
      (renderer) => {
        compiling.current = false;
        if (renderer) teardown = run(renderer);
        else failedFrame = requestAnimationFrame(() => setGl('failed'));
      }
    );

    return () => {
      compiling.current = false;
      cancelBuild();
      cancelAnimationFrame(failedFrame);
      unlisten();
      visibilityObserver?.disconnect();
      teardown?.();
    };
  }, [definition, custom, liveRef, enabled, restored]);

  const classes = ['ds-shader-scene', className].filter(Boolean).join(' ');

  return (
    <div {...rest} ref={setRef} className={classes} data-status={status} aria-hidden="true">
      {enabled && <canvas key={restored} ref={canvasRef} className="ds-shader-scene__canvas" />}
    </div>
  );
}

/* The engine's data and helpers, re-exported below the component so the
   docs parser names the component after itself (see ShaderField.tsx), and
   so the barrel carries what a host needs to draw controls for a scene. */
export type {
  ShaderSceneParamSpec,
  ShaderSceneSource,
  Scene as ShaderSceneDefinition,
  Pass as ShaderScenePass,
  Values as ShaderSceneValues,
  Recipe as ShaderSceneRecipe,
} from './types';
/* eslint-disable react-refresh/only-export-components */
export { SCENES as SHADER_SCENES } from './scenes';
export { PASSES as SHADER_PASSES } from './passes';
export { defaultsFor as shaderSceneDefaults } from './types';
export { bakeThumbnails as shaderSceneStills } from './renderer';
/* eslint-enable react-refresh/only-export-components */
