import React from 'react';
import './Meter.css';
import { DEFAULT_LOCALE, formatNumber, formatPercent } from '../../behaviors/locale';

/** One share of a Meter drawn in `parts`. */
export interface MeterPart {
  /** What the share is. Spoken with its figure. */
  label: string;
  /** Its size, in the meter's own unit. */
  value: number;
  /** Its figure as text, such as `$1,200`. The value itself by default. */
  valueText?: string;
  /** Any CSS colour. The chart series in order by default. */
  color?: string;
}

/** Props owned by Meter itself — everything else falls through to the root node. */
type MeterOwnProps = {
  /** Current level */
  value?: number;
  /** Lower bound of the range */
  min?: number;
  /**
   * Upper bound of the range
   * @default 100
   */
  max?: number;
  /**
   * Visible label naming what is measured, doubling as the meter's accessible
   * name. A native `aria-label` takes precedence, and with neither the meter
   * is announced as "Level".
   */
  label?: string;
  /** Shows the value readout on the trailing edge of the label row */
  showValue?: boolean;
  /** Readout override — replaces the default percentage, spoken via aria-valuetext */
  valueText?: string;
  /** Status role colouring the fill */
  variant?: 'info' | 'positive' | 'warning' | 'error' | 'neutral';
  /**
   * Cuts the bar into shares of a whole, in order, in place of one `value`:
   * paid, due and late, or billed and unbilled. `max` is the whole, and the
   * sum of the parts when omitted; a smaller sum leaves the rest of the bar
   * empty, so several meters on one `max` compare. `variant` does not apply.
   * Colour never names a share on its own: put a LegendTile or a key by it.
   */
  parts?: MeterPart[];
  /** Component size (bar height) */
  size?: 'default' | 'compact';
  /** The BCP 47 locale the default percentage readout is written in, such as `ar-EG`. Defaults to `en-US`. This component can render from a Server Component, so it takes the prop alone and reads no LocaleProvider. */
  locale?: string;
  /** Additional CSS classes */
  className?: string;
};

export interface MeterProps
  extends MeterOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof MeterOwnProps> {}

/**
 * Level indicator for a known quantity — storage used, tokens spent,
 * password strength, battery left. The counterpart to ProgressBar, which
 * shows a task moving toward completion; a Meter shows how full something
 * is right now, and its status colour says whether that is good news.
 *
 * Purely presentational (no 'use client'), so it renders from a Server
 * Component. Forwards a ref to the root element and spreads unrecognised
 * props onto it.
 */
export const Meter = React.forwardRef<HTMLDivElement, MeterProps>(
  (
    {
      value = 0,
      min = 0,
      max: maxProp,
      parts,
      label,
      showValue = false,
      valueText,
      variant = 'info',
      size = 'default',
      locale = DEFAULT_LOCALE,
      className = '',
      'aria-label': ariaLabel,
      ...rest
    },
    ref,
  ) => {
    const baseClass = 'ds-meter';

    const sum = parts?.reduce((total, part) => total + part.value, 0) ?? 0;
    const max = maxProp ?? (parts ? sum : 100);
    const range = max - min;
    const fraction = range > 0 ? Math.max(0, Math.min(1, (value - min) / range)) : 0;
    const percent = Math.round(fraction * 100);
    const readout = valueText ?? (parts ? formatNumber(sum, locale) : formatPercent(percent, locale));

    const classes = [baseClass, `${baseClass}--${variant}`, `${baseClass}--${size}`, className]
      .filter(Boolean)
      .join(' ');

    return (
      <div {...rest} ref={ref} className={classes}>
        {(label || showValue) && (
          <div className={`${baseClass}__header`}>
            {label && <span className={`${baseClass}__label`}>{label}</span>}
            {showValue && <span className={`${baseClass}__value`}>{readout}</span>}
          </div>
        )}
        {parts ? (
          <div
            className={`${baseClass}__parts`}
            role="img"
            aria-label={`${ariaLabel ?? label ?? 'Level'}: ${parts.map((part) => `${part.label} ${part.valueText ?? formatNumber(part.value, locale)}`).join(', ')}`}
          >
            {parts.map((part, i) =>
              part.value > 0 && range > 0 ? (
                <span key={part.label} style={{ width: `${(part.value / range) * 100}%`, backgroundColor: part.color ?? `var(--color-chart-series-${(i % 7) + 1})` }} />
              ) : null,
            )}
          </div>
        ) : (
        <div
          className={`${baseClass}__track`}
          role="meter"
          aria-valuenow={value}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuetext={valueText}
          aria-label={ariaLabel ?? label ?? 'Level'}
        >
          <div className={`${baseClass}__fill`} style={{ width: `${fraction * 100}%` }} />
        </div>
        )}
      </div>
    );
  },
);

Meter.displayName = 'Meter';
