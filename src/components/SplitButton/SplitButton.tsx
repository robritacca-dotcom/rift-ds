import React from 'react';
import { Button } from '../Button/Button';
import { IconButton } from '../IconButton/IconButton';
import { DropdownMenu, type DropdownMenuEntry } from '../DropdownMenu/DropdownMenu';
import './SplitButton.css';
import '../../behaviors/direction.css';

export type { DropdownMenuEntry as SplitButtonMenuEntry } from '../DropdownMenu/DropdownMenu';

/** Props owned by SplitButton itself — everything else falls through to the primary button. */
type SplitButtonOwnProps = {
  /** Label of the primary action */
  label: string;
  /** Click handler for the primary action */
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  /**
   * The primary segment's native type. Defaults to `button`; set `submit` to
   * make the primary action its form's submit button. The menu trigger is
   * always `button`, so opening the menu never submits.
   */
  type?: 'button' | 'submit' | 'reset';
  /** Menu entries for the alternative actions */
  items: DropdownMenuEntry[];
  /**
   * Emphasis, shared by both segments: `primary` (filled) or `secondary`
   * (outlined). The colour is `tone`'s job. `neutral` is the legacy value
   * from before the split and renders as `variant="primary" tone="neutral"`.
   */
  variant?: 'primary' | 'secondary' | 'neutral';
  /**
   * Colour, shared by both segments: `default` carries the action colour,
   * `neutral` the greys, `destructive` the danger colour.
   */
  tone?: 'default' | 'neutral' | 'destructive';
  /** Component size */
  size?: 'default' | 'compact';
  /** Disables both segments */
  disabled?: boolean;
  /** Shows a spinner on the primary segment and blocks interaction while an async action runs. The label stays, with the spinner in the left icon's place. */
  loading?: boolean;
  /** Icon for the primary segment — Material Symbol name or custom element */
  iconLeft?: string | React.ReactNode;
  /** Horizontal alignment of the menu panel relative to the control */
  align?: 'start' | 'end';
  /** Accessible name of the menu trigger segment */
  menuLabel?: string;
  /** Additional CSS classes, applied to the wrapper around both segments, not the primary button */
  className?: string;
};

export interface SplitButtonProps
  extends SplitButtonOwnProps,
    Omit<React.ComponentPropsWithoutRef<'button'>, keyof SplitButtonOwnProps> {}

/**
 * A primary action with an attached menu of alternatives — "Save" beside
 * "Save as draft" and "Save as template". One pill silhouette, two segments:
 * the label fires `onClick` directly, the chevron opens a DropdownMenu, so
 * the default stays one click away while the variants stay discoverable.
 *
 * Forwards a ref to the primary segment's button and spreads unrecognised
 * props onto that segment — while `className` composes onto the wrapper
 * around both segments. Menu behaviour (keyboard, outside click, sub-menus)
 * is DropdownMenu's, unchanged. Purely compositional (no 'use client'), like
 * ButtonGroup: the interactivity lives in the pieces it assembles.
 */
export const SplitButton = React.forwardRef<HTMLButtonElement, SplitButtonProps>(
  (
    {
      label,
      onClick,
      type = 'button',
      items,
      variant = 'primary',
      tone,
      size = 'default',
      disabled = false,
      loading = false,
      iconLeft,
      align = 'end',
      menuLabel = 'More actions',
      className = '',
      ...rest
    },
    ref,
  ) => {
    const baseClass = 'ds-split-button';

    // The legacy `neutral` variant is primary emphasis in the neutral tone.
    const emphasis = variant === 'neutral' ? 'primary' : variant;
    const resolvedTone = tone ?? (variant === 'neutral' ? 'neutral' : 'default');

    const classes = [
      baseClass,
      `${baseClass}--${emphasis}`,
      `${baseClass}--tone-${resolvedTone}`,
      className,
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <span className={classes}>
        <Button
          {...rest}
          ref={ref}
          className={`${baseClass}__main`}
          label={label}
          /* Loading, the spinner stands beside the label, never over it: the label is what says which action is running, and here it often changes with the state ("Saving"). Any left icon gives Button the slot its spinner takes. */
          iconLeft={iconLeft ?? (loading ? 'progress_activity' : undefined)}
          variant={emphasis}
          tone={resolvedTone}
          size={size}
          disabled={disabled}
          loading={loading}
          onClick={onClick}
          type={type}
        />
        <DropdownMenu
          className={`${baseClass}__menu`}
          align={align}
          size={size}
          items={items}
          trigger={
            <IconButton
              className={`${baseClass}__trigger`}
              icon="keyboard_arrow_down"
              /* No self-labelling tooltip: the trigger must stay a direct flex
                 child of the split so align-self: stretch can size it to the
                 main segment — the tooltip wrapper would sit between them. */
              tooltip={false}
              label={menuLabel}
              variant={emphasis}
              tone={resolvedTone}
              size={size}
              disabled={disabled || loading}
            />
          }
        />
      </span>
    );
  },
);

SplitButton.displayName = 'SplitButton';
