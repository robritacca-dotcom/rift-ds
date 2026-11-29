import React from 'react';
import './visually-hidden.css';

/**
 * VisuallyHidden
 *
 * Text that is read but not seen: a status for a live region, a spoken
 * name beside an icon, a column's heading that sighted readers get from
 * the layout. It renders its children in the library's one visually-hidden
 * recipe (`ds-visually-hidden`, in visually-hidden.css), the same class
 * every component uses, so an app never writes the clip recipe a second
 * time.
 *
 * Presentational, so it renders from a Server Component. It is not for a
 * native input that must stay focusable while hidden; that keeps its own
 * rule (see FileInput).
 */

/** Props owned by VisuallyHidden itself; everything else falls through to the element. */
type VisuallyHiddenOwnProps = {
  /** The element to render: a `span` inside a line of text (the default), a `div` around blocks. */
  as?: 'span' | 'div';
  /** The text a screen reader announces and the page does not show. */
  children?: React.ReactNode;
  /** Additional CSS classes */
  className?: string;
  /** A ref to the rendered element. */
  ref?: React.Ref<HTMLElement>;
};

export interface VisuallyHiddenProps
  extends VisuallyHiddenOwnProps,
    Omit<React.ComponentPropsWithoutRef<'span'>, keyof VisuallyHiddenOwnProps> {}

export function VisuallyHidden({ as: Element = 'span', className = '', children, ref, ...rest }: VisuallyHiddenProps) {
  return (
    <Element
      {...rest}
      ref={ref as React.Ref<HTMLSpanElement & HTMLDivElement>}
      className={['ds-visually-hidden', className].filter(Boolean).join(' ')}
    >
      {children}
    </Element>
  );
}
