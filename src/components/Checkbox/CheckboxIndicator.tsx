import React from 'react';
import './Checkbox.css';

/* ============================================
   CHECKBOX INDICATOR — the box on its own
   ============================================ */

/** Props owned by CheckboxIndicator itself — everything else falls through to the <span>. */
type CheckboxIndicatorOwnProps = {
  /** Whether the box shows its check. */
  checked?: boolean;
  /** Whether the box shows the minus of an indeterminate state (ignored when `checked`). */
  indeterminate?: boolean;
  /** Box size: `default` is 24px, `compact` 20px. */
  size?: 'default' | 'compact';
  /** Additional CSS classes */
  className?: string;
};

export interface CheckboxIndicatorProps
  extends CheckboxIndicatorOwnProps,
    Omit<React.ComponentPropsWithoutRef<'span'>, keyof CheckboxIndicatorOwnProps | 'children'> {}

/**
 * The checkbox's box, as a presentational piece for a host that is itself
 * the control: SelectionCard's checkbox mode, QuestionCard's multi rows,
 * Dropdown's `multiple` rows and FilterBar's multi-select options draw it, so a checkbox looks the same
 * wherever a choice is offered. Hidden from assistive technology; the host
 * carries `role="checkbox"` or `aria-selected` and the state. A host that
 * adds the `ds-control-host` class to its interactive root lights the box
 * on hover, the way Checkbox does.
 */
export const CheckboxIndicator = React.forwardRef<HTMLSpanElement, CheckboxIndicatorProps>(
  ({ checked = false, indeterminate = false, size = 'default', className = '', ...rest }, ref) => {
    const base = 'ds-checkbox__box';
    const classes = [
      base,
      checked ? `${base}--checked` : '',
      indeterminate && !checked ? `${base}--indeterminate` : '',
      size === 'compact' ? `${base}--compact` : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');
    return (
      <span aria-hidden="true" {...rest} ref={ref} className={classes}>
        {indeterminate && !checked ? <MinusIcon /> : <CheckIcon />}
      </span>
    );
  },
);

CheckboxIndicator.displayName = 'CheckboxIndicator';

/* ============================================
   CONTROL GLYPHS — the one check and the one minus
   The form controls' tick, stroked in currentColor:
   Checkbox's box, the switch's thumb and every
   indicator built from them draw these rather
   than a font glyph, so every control that shows
   a tick shows the same tick.
   ============================================ */

/** Props owned by the glyphs themselves — everything else falls through to the <svg>. */
type ControlGlyphOwnProps = {
  /** Additional CSS classes; the default is the checkbox icon's, which sizes and colours it. */
  className?: string;
};

export interface ControlGlyphProps
  extends ControlGlyphOwnProps,
    Omit<React.ComponentPropsWithoutRef<'svg'>, keyof ControlGlyphOwnProps | 'children'> {}

/** The check glyph. */
export const CheckIcon = React.forwardRef<SVGSVGElement, ControlGlyphProps>(
  ({ className = 'ds-checkbox__icon', ...rest }, ref) => (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      {...rest}
      ref={ref}
      className={className}
    >
      <path
        d="M2 7.5L5.5 11L12 3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
);

CheckIcon.displayName = 'CheckIcon';

/** The minus glyph, for an indeterminate checkbox. */
export const MinusIcon = React.forwardRef<SVGSVGElement, ControlGlyphProps>(
  ({ className = 'ds-checkbox__icon', ...rest }, ref) => (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      {...rest}
      ref={ref}
      className={className}
    >
      <path d="M2 7H12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  ),
);

MinusIcon.displayName = 'MinusIcon';
