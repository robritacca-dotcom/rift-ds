'use client';

import React from 'react';
import { useLinkComponent, type LinkComponent } from '../../behaviors/LinkProvider';
import './Card.css';
import '../../fonts/material-symbols.css';
import { LoadingImage } from '../../behaviors/LoadingImage';

/** Props owned by Card itself — everything else falls through to the DOM node. */
type CardOwnProps = {
  /** Card variant */
  variant?: 'default' | 'case-study';
  /**
   * Card title displayed below the preview.
   * Note: this shadows the native `title` tooltip attribute, which Card does not expose.
   */
  title: string;
  /** Preview content rendered inside the card (default variant only) */
  children?: React.ReactNode;
  /** Whether the card is interactive (hoverable) */
  interactive?: boolean;
  /** Additional CSS classes */
  className?: string;

  /**
   * Where the card goes. With it the card renders as a link in either
   * variant, through `linkComponent`: the default variant becomes a link
   * named by its title and wears the interactive lift, and the case-study
   * variant links its whole tile. A case-study card without it, or one
   * marked `placeholder`, is a still tile that does not lift.
   */
  href?: string;

  // ── Case-study variant props ──────────────────────────────────────────────
  /** Cover image src */
  coverSrc?: string;
  /**
   * Cover content rendered in place of the image — for a cover that is drawn
   * rather than photographed (an SVG, a chart, a live preview). Takes
   * precedence over `coverSrc`, and fills the same fixed-ratio slot.
   */
  cover?: React.ReactNode;
  /** Cover image alt text */
  coverAlt?: string;
  /** Path to the company logo shown in the eyebrow */
  companyLogo?: string;
  /** Company name shown in the eyebrow */
  companyName?: string;
  /** Subtitle / dek line below the title */
  dek?: string;
  /** Render as a disabled placeholder (no href, dimmed, not interactive) */
  placeholder?: boolean;
  /**
   * The component the link renders with, such as Next.js's `Link`, so it
   * navigates through the app's router. Wins over a LinkProvider's; a plain
   * `<a>` when neither is set.
   */
  linkComponent?: LinkComponent;
};

export interface CardProps
  extends CardOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof CardOwnProps> {}

/**
 * Card renders a preview tile, or a case-study tile when `variant="case-study"`.
 *
 * Renders a `<div>`, or a link in either variant when `href` is supplied.
 * Forwards a ref to whichever element it renders and spreads
 * unrecognised props onto it.
 */
export const Card = React.forwardRef<HTMLDivElement | HTMLAnchorElement, CardProps>(
  (
    {
      variant = 'default',
      title,
      children,
      interactive = false,
      onClick,
      onKeyDown,
      className = '',
      href,
      coverSrc,
      cover,
      coverAlt,
      companyLogo,
      companyName,
      dek,
      placeholder = false,
      linkComponent,
      ...rest
    },
    ref,
  ) => {
    const Link = useLinkComponent(linkComponent);

    // ── Case-study variant ────────────────────────────────────────────────────
    if (variant === 'case-study') {
      const inner = (
        <>
          <div className="ds-card--case-study__cover-wrap">
            {cover ? (
              <div className="ds-card--case-study__cover-slot">{cover}</div>
            ) : coverSrc ? (
              <LoadingImage
                src={coverSrc}
                alt={coverAlt ?? `${title} cover`}
                className="ds-card--case-study__cover-image"
              />
            ) : (
              <div className="ds-card--case-study__cover-placeholder">
                {companyLogo && (
                  <img
                    src={companyLogo}
                    alt=""
                    className="ds-card--case-study__cover-placeholder-logo"
                  />
                )}
              </div>
            )}
          </div>
          <div className="ds-card--case-study__body">
            {(companyLogo || companyName) && (
              <div className="ds-card--case-study__eyebrow">
                {companyLogo && (
                  <img src={companyLogo} alt="" className="ds-card--case-study__company-logo" />
                )}
                {companyName && (
                  <span className="ds-card--case-study__company-name">{companyName}</span>
                )}
              </div>
            )}
            <h3 className="ds-card--case-study__title">{title}</h3>
            {dek && <p className="ds-card--case-study__dek">{dek}</p>}
          </div>
        </>
      );

      const classes = [
        'ds-card',
        'ds-card--case-study',
        placeholder ? 'ds-card--case-study--placeholder' : '',
        // A card that goes nowhere stays still under the pointer.
        !placeholder && !href ? 'ds-card--case-study--static' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ');

      if (placeholder || !href) {
        return (
          <div
            {...rest}
            ref={ref as React.Ref<HTMLDivElement>}
            className={classes}
            aria-disabled="true"
          >
            {inner}
          </div>
        );
      }

      return (
        <Link
          {...(rest as React.ComponentPropsWithoutRef<'a'>)}
          ref={ref as React.Ref<HTMLAnchorElement>}
          href={href}
          className={classes}
          onClick={onClick as unknown as React.MouseEventHandler<HTMLAnchorElement>}
        >
          {inner}
        </Link>
      );
    }

    // ── Default variant ───────────────────────────────────────────────────────
    const baseClass = 'ds-card';
    const classes = [baseClass, interactive || href ? `${baseClass}--interactive` : '', className]
      .filter(Boolean)
      .join(' ');

    // With an href the card is a link, never a button: the link's own
    // activation does the work, and its text (the title) names it.
    if (href) {
      return (
        <Link
          {...(rest as React.ComponentPropsWithoutRef<'a'>)}
          ref={ref as React.Ref<HTMLAnchorElement>}
          href={href}
          className={classes}
          onClick={onClick as unknown as React.MouseEventHandler<HTMLAnchorElement>}
        >
          <div className={`${baseClass}__preview`}>{children}</div>
          <h3 className={`${baseClass}__title`}>{title}</h3>
        </Link>
      );
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(e);
      if (!interactive) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onClick?.(e as unknown as React.MouseEvent<HTMLDivElement>);
      }
    };

    return (
      <div
        {...rest}
        ref={ref as React.Ref<HTMLDivElement>}
        className={classes}
        onClick={interactive ? onClick : undefined}
        onKeyDown={handleKeyDown}
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        aria-label={interactive ? title : undefined}
      >
        <div className={`${baseClass}__preview`}>{children}</div>
        <h3 className={`${baseClass}__title`}>{title}</h3>
      </div>
    );
  },
);

Card.displayName = 'Card';
