import React from 'react';
import { mirrorClass } from '../../behaviors/direction';
import './Badge.css';

/** Props owned by Badge itself — everything else falls through to the root span. */
type BadgeOwnProps = {
  /** Badge label text */
  label: string;
  /** Badge variant determines colour */
  variant?: 'info' | 'positive' | 'warning' | 'error' | 'neutral';
  /** A mark before the label: a Material Symbol by name, or a node such as a company's logo, an `Icon` at size `500`. Decorative: the label says what it is. */
  icon?: string | React.ReactNode;
  /** Additional CSS classes */
  className?: string;
};

export interface BadgeProps
  extends BadgeOwnProps,
    Omit<React.ComponentPropsWithoutRef<'span'>, keyof BadgeOwnProps | 'children'> {}

/**
 * Badge component for small inline status labels.
 * Supports info, positive, warning, error, and neutral variants.
 * Forwards a ref to the root span and spreads native attributes onto it;
 * a passed `role` replaces the default `status`.
 */
export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ label, variant = 'neutral', icon, className = '', ...rest }, ref) => {
    const baseClass = 'ds-badge';
    const variantClass = `${baseClass}--${variant}`;

    const classes = [baseClass, variantClass, className]
      .filter(Boolean)
      .join(' ');

    return (
      <span role="status" {...rest} ref={ref} className={classes}>
        {icon && (
          <span className={`${baseClass}__icon${typeof icon === 'string' ? ` ${baseClass}__icon--glyph` : ''}`} aria-hidden="true">
            {typeof icon === 'string' ? <span className={`material-symbols-rounded ${mirrorClass(icon)}`}>{icon}</span> : icon}
          </span>
        )}
        {label}
      </span>
    );
  },
);

Badge.displayName = 'Badge';
