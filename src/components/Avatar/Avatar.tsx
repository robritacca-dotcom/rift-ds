'use client';

import React, { useState } from 'react';
import './Avatar.css';
import '../../fonts/material-symbols.css';
import { avatarFill, type AvatarFill } from './avatarFill';

/** Props owned by Avatar itself — everything else falls through to the root span. */
type AvatarOwnProps = {
  /** Image source URL */
  src?: string;
  /** Alt text for the image, also the avatar's accessible name. A passed `aria-label` takes precedence. An organisation's avatar (`shape="square"`) should pass it, or it is announced as a user's. */
  alt?: string;
  /** User's name — used for initials fallback */
  name?: string;
  /** Avatar size */
  size?: 'sm' | 'md' | 'lg';
  /** `circle` for a person; `square` for an organisation (a company, a bank, a vendor, an integration): rounded corners on the radius scale, a logo fitted whole rather than cropped, and a building glyph when there is no image or name. */
  shape?: 'circle' | 'square';
  /** Draw a true circle whatever the theme's radius, for either shape. Without it a `circle` follows the theme's pill radius, which a theme may square off, and a `square` keeps its rounded corners. A container's `roundMarks` (Table, DataTable) does the same for every avatar inside it. */
  round?: boolean;
  /**
   * Which of the six fills the initials sit on. Picked from the name when
   * unset, so a person keeps one colour everywhere; `neutral` keeps the
   * plain grey. An AvatarGroup
   * sets it on its avatars so neighbours in the stack differ.
   */
  fill?: AvatarFill | 'neutral';
  /** Online status indicator */
  status?: 'online' | 'away' | 'offline' | 'busy';
  /** Accessible name for the status dot. Defaults to the `status` value itself (e.g. "online"). */
  statusLabel?: string;
  /** Additional CSS classes */
  className?: string;
};

export interface AvatarProps
  extends AvatarOwnProps,
    Omit<React.ComponentPropsWithoutRef<'span'>, keyof AvatarOwnProps | 'children'> {}

/**
 * Avatar component for user profile images.
 * Falls back to initials derived from the name prop,
 * or a person icon when neither image nor name is provided.
 * Forwards a ref to the root span and spreads native attributes onto it.
 */
export const Avatar = React.forwardRef<HTMLSpanElement, AvatarProps>(
  (
    {
      src,
      alt,
      name,
      size = 'md',
      shape = 'circle',
      round = false,
      fill,
      status,
      statusLabel,
      className = '',
      ...rest
    },
    ref,
  ) => {
    const [imgError, setImgError] = useState(false);

    const baseClass = 'ds-avatar';
    const sizeClass = `${baseClass}--${size}`;

    /* Only initials take a fill: an image covers it, and the generic glyph
       stands for no one in particular, so it stays grey. */
    const fillIndex = name?.trim() && fill !== 'neutral' ? (fill ?? avatarFill(name.trim())) : null;
    const fillClass = fillIndex ? `${baseClass}--fill-${fillIndex}` : '';

    const classes = [baseClass, sizeClass, shape === 'square' ? `${baseClass}--square` : '', round ? `${baseClass}--round` : '', fillClass, className]
      .filter(Boolean)
      .join(' ');

    const getInitials = (fullName: string): string => {
      const parts = fullName.trim().split(/\s+/);
      if (parts.length === 1) return parts[0][0].toUpperCase();
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    };

    const showImage = src && !imgError;
    const showInitials = !showImage && name;
    const showIcon = !showImage && !name;

    const label = alt || name || 'User avatar';

    return (
      <span aria-label={label} {...rest} ref={ref} className={classes} role="img">
        {showImage && (
          <img
            className={`${baseClass}__image`}
            src={src}
            alt={alt || name || ''}
            onError={() => setImgError(true)}
          />
        )}

        {showInitials && (
          <span className={`${baseClass}__initials`} aria-hidden="true">
            {getInitials(name!)}
          </span>
        )}

        {showIcon && (
          <span
            className={`${baseClass}__icon material-symbols-rounded`}
            aria-hidden="true"
          >
            {shape === 'square' ? 'domain' : 'person'}
          </span>
        )}

        {status && (
          <span
            className={`${baseClass}__status ${baseClass}__status--${status}`}
            // A bare <span> has no role, and aria-label is prohibited on roles
            // that provide no semantics. role="img" is what this dot actually is.
            role="img"
            aria-label={statusLabel ?? status}
          />
        )}
      </span>
    );
  },
);

Avatar.displayName = 'Avatar';

export type { AvatarFill } from './avatarFill';
