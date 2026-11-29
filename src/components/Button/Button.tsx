'use client';

import React from 'react';
import { Spinner } from '../Spinner/Spinner';
import { useLinkComponent, type LinkComponent } from '../../behaviors/LinkProvider';
import { warnOnce } from '../../behaviors/devWarning';
import './Button.css';
import '../../behaviors/direction.css';
import '../../fonts/material-symbols.css';
import { mirrorClass } from '../../behaviors/direction';

/** Props owned by Button itself — everything else falls through to the DOM node. */
type ButtonOwnProps = {
  /**
   * Button text content. When it is absent, plain-text `children` stand in
   * for it (with a development warning), and failing both the button reads
   * "Button".
   * @default 'Button'
   */
  label?: string;
  /** Plain text to use as the label when `label` is absent. Anything richer than text is ignored; prefer `label`. */
  children?: React.ReactNode;
  /** Icon for left side — Material Symbol name (string) or custom element (ReactNode) */
  iconLeft?: string | React.ReactNode;
  /** Icon for right side — Material Symbol name (string) or custom element (ReactNode) */
  iconRight?: string | React.ReactNode;
  /**
   * Emphasis: `primary` (filled), `secondary` (outlined) or `tertiary`
   * (ghost). The colour is `tone`'s job. `neutral` and `destructive` are
   * legacy values from before the split: `neutral` renders as
   * `variant="primary" tone="neutral"` and `destructive` as
   * `variant="secondary" tone="destructive"`.
   * @default 'primary'
   */
  variant?: 'primary' | 'secondary' | 'tertiary' | 'neutral' | 'destructive';
  /**
   * Colour, independent of emphasis. `default` carries the action colour,
   * `neutral` the greys, `destructive` the danger colour. Tertiary is
   * already grey, so `neutral` leaves it unchanged; a tertiary
   * `destructive` takes the outlined look, since a danger action needs a
   * visible edge. Left unset, a legacy `variant` (`neutral` or
   * `destructive`) supplies the tone instead.
   * @default 'default'
   */
  tone?: 'default' | 'neutral' | 'destructive';
  /** Button size */
  size?: 'default' | 'compact';
  /**
   * Draws the button holding only its icon, on an even box. The label stays
   * as its accessible name. For an icon action that also names itself on
   * hover, use IconButton, which wears a tooltip.
   */
  iconOnly?: boolean;
  /** Whether the button is disabled */
  disabled?: boolean;
  /**
   * Shows a spinner in the left icon slot and blocks interaction while an
   * async action runs. Keeps the variant's full-colour appearance (unlike
   * `disabled`) and sets `aria-busy` on the rendered element.
   */
  loading?: boolean;
  /**
   * Frosts the button for a busy ground (a shader, a photo, a chart): the
   * page behind it is blurred, an outlined or ghost button takes the glass
   * fill at rest and a filled one lets a little of the ground through its
   * colour. Hover and press are the variant's own. Works on every `variant`
   * and `tone`.
   */
  glass?: boolean;
  /**
   * The button's native type. Defaults to `button`, so a button inside a form
   * never submits it by accident; set `submit` on the form's submit button, or
   * `reset`. Ignored when `href` renders a link.
   */
  type?: 'button' | 'submit' | 'reset';
  /** Optional href — renders as <a> instead of <button> */
  href?: string;
  /** Optional target attribute for links */
  target?: string;
  /** Optional rel attribute for links */
  rel?: string;
  /**
   * The component the link renders with, such as Next.js's `Link`, so it
   * navigates through the app's router. Wins over a LinkProvider's; a plain
   * `<a>` when neither is set.
   */
  linkComponent?: LinkComponent;
  /** Marks this link as the current page (adds aria-current="page") */
  ariaCurrent?: boolean;
  /** Additional CSS classes */
  className?: string;
  /**
   * Legacy alias for `variant`.
   *
   * @deprecated Use `variant` instead.
   */
  priority?: 'primary' | 'secondary' | 'tertiary' | 'destructive';
  /**
   * Documentation-only interaction state.
   *
   * @deprecated Use `disabled` for the disabled state.
   *
   * Documentation-only affordance for rendering a *static* interaction state in
   * Storybook and the showcase site. Real hover/active styling comes from CSS
   * pseudo-classes and needs no prop — for docs, prefer `className="ds-button--hover"`.
   */
  state?: 'default' | 'hover' | 'active' | 'disabled';
  /**
   * Legacy alias for `iconLeft` — Material Symbol name (string) or custom element (ReactNode).
   *
   * @deprecated Use `iconLeft` instead.
   */
  icon?: string | React.ReactNode;
  /**
   * Legacy toggle for showing the text label.
   *
   * @deprecated Use `iconOnly`, the spelling the button family shares.
   */
  text?: boolean;
};

export interface ButtonProps
  extends ButtonOwnProps,
    Omit<React.ComponentPropsWithoutRef<'button'>, keyof ButtonOwnProps> {}

type ButtonEmphasis = 'primary' | 'secondary' | 'tertiary';
type ButtonTone = NonNullable<ButtonOwnProps['tone']>;

/** The legacy single-axis values, each one emphasis in one tone. */
const LEGACY_VARIANTS: Record<'neutral' | 'destructive', [ButtonEmphasis, ButtonTone]> = {
  neutral: ['primary', 'neutral'],
  destructive: ['secondary', 'destructive'],
};

/**
 * The emphasis × tone cell a button renders, as its modifier class. The
 * cells that existed before the split keep their original class names
 * (`neutral` is filled grey, `destructive` the outlined danger button), so
 * styles written against them still apply.
 */
function resolveButtonCell(
  variant: NonNullable<ButtonOwnProps['variant']>,
  tone: ButtonTone | undefined,
): string {
  const [emphasis, legacyTone] =
    variant === 'neutral' || variant === 'destructive'
      ? LEGACY_VARIANTS[variant]
      : [variant, 'default' as const];
  const resolvedTone = tone ?? legacyTone;
  if (resolvedTone === 'destructive') {
    return emphasis === 'primary' ? 'primary-destructive' : 'destructive';
  }
  if (resolvedTone === 'neutral') {
    if (emphasis === 'primary') return 'neutral';
    if (emphasis === 'secondary') return 'secondary-neutral';
  }
  return emphasis;
}

/**
 * Button component from Figma design system.
 * Two independent axes: `variant` sets the emphasis (primary, secondary,
 * tertiary) and `tone` the colour (default, neutral, destructive).
 * Icons can be placed on the left and/or right side of the text.
 *
 * Renders a `<button>`, or an `<a>` when `href` is supplied. Forwards a ref to
 * whichever element it renders, and spreads unrecognised props onto it.
 */
export const Button = React.forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(
  (
    {
      label: labelProp,
      children,
      iconLeft,
      iconRight,
      variant,
      tone,
      size = 'default',
      iconOnly = false,
      disabled,
      loading,
      glass,
      type = 'button',
      href,
      target,
      rel,
      linkComponent,
      ariaCurrent,
      className = '',
      priority,
      state,
      icon,
      text: textProp = true,
      ...rest
    },
    ref,
  ) => {
    const baseClass = 'ds-button';
    const Link = useLinkComponent(linkComponent);

    /* The text is the label prop. Plain-text children stand in for it when
       it is absent, the habit every other button library teaches, so
       <Button>Save</Button> reads "Save" rather than the default; anything
       richer than text has nowhere to go and is ignored. */
    const childText =
      typeof children === 'string' || typeof children === 'number' ? String(children) : undefined;
    if (labelProp === undefined && children !== undefined) {
      warnOnce(
        childText === undefined
          ? 'Button ignores non-text children. Pass the text as `label` and icons as `iconLeft` or `iconRight`.'
          : 'Button reads its text from `label`. Children work as a fallback, but `label` is the documented prop.'
      );
    }
    const label = labelProp ?? childText ?? 'Button';
    // `iconOnly` is the real prop; `text={false}` is the deprecated spelling.
    const text = textProp && !iconOnly;

    // `priority` is the deprecated spelling of `variant`; `variant` wins when both are set.
    const resolvedVariant = resolveButtonCell(variant ?? priority ?? 'primary', tone);
    // `disabled` is the real prop; `state="disabled"` is the deprecated path.
    const isDisabled = disabled ?? state === 'disabled';
    // Keep the state modifier class so the disabled styling applies either way.
    const resolvedState = state ?? (isDisabled ? 'disabled' : 'default');
    const isLoading = Boolean(loading);

    // Backwards compatibility: icon prop maps to iconLeft.
    // While loading, the spinner takes over the left icon slot so the label
    // keeps its position and the button doesn't change width. A button with
    // text and no left icon has no slot to take: a spinner beside its label
    // would widen it, so there the spinner sits centred over the label,
    // which keeps its room and stays the accessible name.
    const spinnerSize = size === 'compact' ? 'sm' : 'md';
    const spinner = <Spinner size={spinnerSize} tone="inherit" />;
    const startIcon = iconLeft || icon;
    const spinnerOverLabel = isLoading && !startIcon && text && Boolean(label);
    const leftIcon = isLoading && !spinnerOverLabel ? spinner : startIcon;

    // A glyph's box carries its own side bearing, so beside a label the icon's
    // edge takes a step less padding than the text's (design.md, Button).
    // An icon-only button keeps its even padding.
    const classes = [
      baseClass,
      `${baseClass}--${resolvedVariant}`,
      `${baseClass}--${resolvedState}`,
      `${baseClass}--${size}`,
      isLoading && `${baseClass}--loading`,
      spinnerOverLabel && `${baseClass}--loading-over`,
      glass && `${baseClass}--glass`,
      text && label && leftIcon && `${baseClass}--icon-start`,
      text && label && iconRight && `${baseClass}--icon-end`,
      className,
    ]
      .filter(Boolean)
      .join(' ');

    // Material Symbols — rounded only
    const iconClass = 'material-symbols-rounded';

    /** Render an icon slot — string → Material Symbol, ReactNode → custom element */
    const renderIcon = (iconProp: string | React.ReactNode, position?: 'right') => {
      const positionClass = position === 'right' ? ` ${baseClass}__icon--right` : '';
      if (typeof iconProp === 'string') {
        return (
          <span className={`${baseClass}__icon${positionClass} ${iconClass} ${mirrorClass(iconProp)}`} aria-hidden="true">
            {iconProp}
          </span>
        );
      }
      return (
        <span className={`${baseClass}__icon${positionClass}`} aria-hidden="true">
          {iconProp}
        </span>
      );
    };

    // An icon-only button (iconOnly, or no label) renders nothing a screen
    // reader can announce. Fall back to the label as the accessible name
    // unless the consumer supplied one explicitly.
    const needsAccessibleName = !text || !label;
    const fallbackAriaLabel =
      needsAccessibleName && label && !rest['aria-label'] ? label : undefined;

    const content = (
      <>
        {leftIcon && renderIcon(leftIcon)}
        {spinnerOverLabel && (
          <span className={`${baseClass}__icon ${baseClass}__spinner`} aria-hidden="true">
            {spinner}
          </span>
        )}
        {text && <span className={`${baseClass}__text`}>{label}</span>}
        {iconRight && renderIcon(iconRight, 'right')}
      </>
    );

    // A loading link renders the button branch so interaction is truly blocked.
    if (href && !isDisabled && !isLoading) {
      return (
        <Link
          {...(rest as React.ComponentPropsWithoutRef<'a'>)}
          ref={ref as React.Ref<HTMLAnchorElement>}
          className={classes}
          href={href}
          target={target}
          rel={rel}
          aria-current={ariaCurrent ? 'page' : undefined}
          aria-label={fallbackAriaLabel ?? rest['aria-label']}
        >
          {content}
        </Link>
      );
    }

    return (
      <button
        {...rest}
        ref={ref as React.Ref<HTMLButtonElement>}
        type={type}
        className={classes}
        disabled={isDisabled || isLoading}
        aria-busy={isLoading || undefined}
        aria-label={fallbackAriaLabel ?? rest['aria-label']}
      >
        {content}
      </button>
    );
  },
);

Button.displayName = 'Button';
