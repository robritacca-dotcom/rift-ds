import React, { useEffect, useRef, useState } from 'react';
import { ResponsiveContainer } from 'recharts';
import { MOTION_RESIZE_SETTLE_MS } from '../../tokens/motion';

/**
 * The box every chart is drawn in. It measures the room the chart has and
 * hands recharts the size, in place of recharts' own observer.
 *
 * Drawing a chart costs several milliseconds, and recharts redraws each one
 * the moment its box changes. A dashboard of nine therefore redrew all nine
 * inside every frame of a window being resized, a rail folding or a panel
 * being dragged, most of them below the fold, and the page fell to a few
 * frames a second. Here the charts take turns: one is redrawn a frame, in
 * the order they asked, always at the newest size, and a chart that is off
 * screen waits until the resizing has stopped or it scrolls into view. A
 * page with one chart draws exactly as it did.
 */

/** Charts waiting for their turn, first come first drawn. A chart that asks again keeps its place. */
const waiting = new Set<() => void>();
let frame = 0;

function drawNext() {
  frame = 0;
  const [draw] = waiting;
  if (!draw) return;
  waiting.delete(draw);
  draw();
  if (waiting.size > 0) frame = requestAnimationFrame(drawNext);
}

function takeTurn(draw: () => void) {
  waiting.add(draw);
  if (!frame) frame = requestAnimationFrame(drawNext);
}

export interface ChartFrameProps {
  /** The chart's height in pixels. */
  height: number;
  /** Told the width each time the chart is redrawn at one. Pass a stable function. */
  onResize?: (width: number) => void;
  /** The recharts chart. */
  children: React.ReactElement;
}

export function ChartFrame({ height, onResize, children }: ChartFrameProps) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const node = box.current;
    if (!node) return undefined;
    let latest = node.clientWidth;
    let drawn = -1;
    let onScreen = true;
    let settle = 0;

    const draw = () => {
      window.clearTimeout(settle);
      waiting.delete(draw);
      if (latest === drawn) return;
      drawn = latest;
      setWidth(Math.round(latest));
      onResize?.(latest);
    };
    draw();
    if (typeof ResizeObserver === 'undefined') return undefined;

    const resize = new ResizeObserver(([entry]) => {
      latest = entry.contentRect.width;
      // A first size, or none: there is no drawing on screen to hold on to.
      if (drawn <= 0 || latest <= 0) draw();
      else if (onScreen) takeTurn(draw);
      else {
        window.clearTimeout(settle);
        settle = window.setTimeout(() => takeTurn(draw), MOTION_RESIZE_SETTLE_MS);
      }
    });
    resize.observe(node);

    const view =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver((entries) => {
            onScreen = entries[entries.length - 1].isIntersecting;
            if (onScreen && latest !== drawn) takeTurn(draw);
          });
    view?.observe(node);

    return () => {
      window.clearTimeout(settle);
      waiting.delete(draw);
      resize.disconnect();
      view?.disconnect();
    };
  }, [onResize]);

  return (
    // The inner box has no width of its own, so a chart drawn wider never holds its card open.
    <div ref={box} className="recharts-responsive-container" style={{ width: '100%', height, minWidth: 0 }}>
      <div style={{ width: 0, overflowX: 'visible' }}>
        <ResponsiveContainer width={width} height={height}>
          {children}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
