import React from 'react';
import './Stat.css';
import '../../fonts/material-symbols.css';
import { DEFAULT_LOCALE, formatNumber } from '../../behaviors/locale';
import { Icon } from '../Icon/Icon';
import { Skeleton } from '../Skeleton/Skeleton';

/** Props owned by Stat itself — everything else falls through to the root div. */
type StatOwnProps = {
  /** The headline number, e.g. "~900%" or "3.8M" — or a node, such as an AnimatedNumber, for figures that move */
  value: React.ReactNode;
  /** What the number measures */
  label: string;
  /** Optional change annotation, e.g. "+42% vs last quarter" */
  delta?: string;
  /** Direction of the delta: it draws the arrow, and colours the delta too unless `sentiment` says otherwise. */
  trend?: 'up' | 'down' | 'neutral';
  /**
   * Whether the change is good news, apart from which way it went: `positive`,
   * `negative` or `neutral`. It sets the delta's colour and leaves the arrow to
   * `trend`, so a figure where lower is better (a response time, a churn rate)
   * shows a down arrow in the positive colour. Without it the colour follows
   * `trend`: up is positive, down is negative.
   * @default the colour `trend` gives
   */
  sentiment?: 'positive' | 'negative' | 'neutral';
  /**
   * Where the delta sits: stacked below the label, inline to the right of the
   * value (bottom-aligned), or `auto`: inline while the stat has room and
   * stacked once it is narrow, such as a KPI tile in a two-up phone grid.
   * `auto` fills its parent's width and reads its own, so it restacks
   * wherever it sits, whatever the viewport. Each tile decides for itself, so
   * in a row whose figures differ much in length one delta can wrap while its
   * neighbours sit inline; give every Stat in such a row `stacked` (or
   * `inline`) and they all take one shape.
   */
  deltaPlacement?: 'stacked' | 'inline' | 'auto';
  /** Stat size */
  size?: 'default' | 'large';
  /** A decorative mark in a round tile above the value, naming what the metric is about: a Material Symbol name (string) or a node. */
  icon?: string | React.ReactNode;
  /** A short note at the far end of the top row, in the caption face: the period the figure covers ("Last 30 days"), its source. */
  caption?: React.ReactNode;
  /**
   * Where the caption sits: `head`, at the far end of the top row beside the
   * icon, or `label`, a second line under the label. Defaults to `head`.
   */
  captionPlacement?: 'head' | 'label';
  /** Shown after the value, label and delta, such as a Sparkline of the metric's recent history or an AvatarGroup of who it counts. */
  children?: React.ReactNode;
  /** The BCP 47 locale a number `value` is written in, such as `ar-EG`. Defaults to `en-US`. This component can render from a Server Component, so it takes the prop alone and reads no LocaleProvider. */
  locale?: string;
  /** Holds a placeholder where the value goes, and one for the delta when a `delta` is passed, while the figure is being fetched. The label, icon and caption stay. */
  loading?: boolean;
  /** Accessible name announced while `loading`. */
  loadingLabel?: string;
  /** Additional CSS classes */
  className?: string;
};

export interface StatProps
  extends StatOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof StatOwnProps> {}

const TREND_ICONS: Record<NonNullable<StatOwnProps['trend']>, string> = {
  up: 'arrow_upward',
  down: 'arrow_downward',
  neutral: 'remove',
};

/**
 * Stat component — a single headline metric with a label and an
 * optional trend delta. Compose several in a row for a metrics band.
 * Forwards a ref to the root div and spreads native attributes onto it.
 *
 * A Stat has no surface of its own. On a product screen each one sits in
 * a Panel, one KPI tile per Stat in a grid (with `deltaPlacement="auto"`,
 * so a narrow tile restacks); bare on the page it is a report's metrics
 * band, set among prose.
 */
export const Stat = React.forwardRef<HTMLDivElement, StatProps>(
  (
    {
      value,
      label,
      delta,
      trend = 'neutral',
      sentiment,
      deltaPlacement = 'stacked',
      size = 'default',
      icon,
      caption,
      captionPlacement = 'head',
      children,
      locale = DEFAULT_LOCALE,
      loading = false,
      loadingLabel = 'Loading',
      className = '',
      ...rest
    },
    ref,
  ) => {
    const baseClass = 'ds-stat';
    const hasIcon = icon != null && icon !== false && icon !== '';
    const hasCaption = caption != null && caption !== false && caption !== '';
    const captionInHead = hasCaption && captionPlacement === 'head';
    const captionInLabel = hasCaption && captionPlacement === 'label';
    const hasHead = hasIcon || captionInHead;

    const classes = [
      baseClass,
      `${baseClass}--${size}`,
      deltaPlacement === 'inline' ? `${baseClass}--delta-inline` : '',
      deltaPlacement === 'auto' ? `${baseClass}--delta-auto` : '',
      hasHead ? `${baseClass}--headed` : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    const parts = (
      <>
        <span className={`${baseClass}__value`}>
          {loading ? (
            <Skeleton variant="rectangular" loadingLabel={loadingLabel} />
          ) : typeof value === 'number' ? (
            formatNumber(value, locale)
          ) : (
            value
          )}
        </span>
        {captionInLabel ? (
          <span className={`${baseClass}__label ${baseClass}__label--captioned`}>
            <span className={`${baseClass}__label-text`}>{label}</span>
            <span className={`${baseClass}__caption`}>{caption}</span>
          </span>
        ) : label ? (
          <span className={`${baseClass}__label`}>{label}</span>
        ) : null}
        {delta && loading && (
          <span className={`${baseClass}__delta`}>
            <Skeleton variant="rectangular" aria-hidden="true" />
          </span>
        )}
        {delta && !loading && (
          <span
            className={[
              `${baseClass}__delta`,
              `${baseClass}__delta--${trend}`,
              sentiment ? `${baseClass}__delta--${sentiment}` : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <span className="material-symbols-rounded" aria-hidden="true">
              {TREND_ICONS[trend]}
            </span>
            {delta}
          </span>
        )}
      </>
    );

    return (
      <div {...rest} ref={ref} className={classes} aria-busy={loading || undefined}>
        {/* A container query styles only what sits inside the container,
            so `auto` lays its parts out on an inner body the root measures. */}
        {hasHead && (
          <span className={`${baseClass}__head`}>
            {hasIcon &&
              (typeof icon === 'string' ? (
                <Icon name={icon} size="500" tile className={`${baseClass}__icon`} />
              ) : (
                <span className={`${baseClass}__icon`} aria-hidden="true">
                  {icon}
                </span>
              ))}
            {captionInHead && <span className={`${baseClass}__caption`}>{caption}</span>}
          </span>
        )}
        {deltaPlacement === 'auto' ? <span className={`${baseClass}__body`}>{parts}</span> : parts}
        {children != null && children !== false && <span className={`${baseClass}__extra`}>{children}</span>}
      </div>
    );
  },
);

Stat.displayName = 'Stat';
