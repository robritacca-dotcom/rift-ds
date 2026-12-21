// No 'use client': purely presentational, so it renders from a Server Component.

import React from 'react';
import './PageBackdrop.css';

/** Props owned by PageBackdrop itself; everything else falls through to the root `<div>`. */
type PageBackdropOwnProps = {
  /** What is drawn behind the page's opening: a map, a globe, a picture. It fills the backdrop's box. */
  scene: React.ReactNode;
  /** The scene's shape as a number, width over height (`2.5` is five wide to two tall), so it is never cropped as the page widens. A plain number, unlike ImageCompare's `aspectRatio`, which takes a CSS `aspect-ratio` string. */
  ratio?: number;
  /** How the scene ends. `edges` dissolves it into the page on every side, lightest behind the title. `none` leaves it whole, for a scene with an outline of its own, such as a globe. */
  fade?: 'edges' | 'none';
  /** The scene leaves with the page, more slowly than the content passing over it. Without it the scene holds still and the content passes over. Reduced motion turns the slower pace off, and the scene scrolls away with the page. */
  parallax?: boolean;
  /** The page's opening, over the scene: its PageHeader, then whatever sits at the scene's foot, such as a MapLegend. */
  children?: React.ReactNode;
  /** Additional CSS classes */
  className?: string;
};

export interface PageBackdropProps
  extends PageBackdropOwnProps,
    Omit<React.ComponentPropsWithRef<'div'>, keyof PageBackdropOwnProps> {}

/**
 * A live scene behind the opening of a page: the scene bleeds to the edges of
 * the page's column, the title and the key sit over it, and the content below
 * rises out of it. Presses in the gaps reach the scene.
 *
 * The scene is placed against the nearest positioned ancestor and sized by the
 * column's width, both of which AppLayout supplies. What follows the backdrop
 * on the page needs `position: relative` to pass over the scene.
 */
export function PageBackdrop({ scene, ratio = 2.5, fade = 'edges', parallax = false, children, className = '', style, ref, ...rest }: PageBackdropProps) {
  const baseClass = 'ds-page-backdrop';
  const classes = [baseClass, `${baseClass}--fade-${fade}`, parallax ? `${baseClass}--parallax` : '', className].filter(Boolean).join(' ');
  return (
    <div {...rest} ref={ref} className={classes} style={{ '--ds-page-backdrop-ratio': ratio, ...style } as React.CSSProperties}>
      <div className={`${baseClass}__scene`}>{scene}</div>
      <div className={`${baseClass}__content`}>{children}</div>
    </div>
  );
}
