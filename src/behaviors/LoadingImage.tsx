'use client';

/**
 * An `<img>` that is never an empty box while its file downloads: until the
 * picture has loaded (or failed), the element wears `ds-image--loading`,
 * the Skeleton fill, pulsing, in whatever box its component's CSS gives it.
 * It renders the one `<img>` and nothing around it, so a component swaps it
 * in for its own with no change to its layout or its class names.
 *
 * The server markup carries the loading class, so the placeholder is there
 * before hydration; a picture that finished loading before React attached is
 * caught when the node mounts (`complete`), since its load event has already
 * gone. The rule sits behind `scripting: enabled` in loading-image.css, so a
 * page with no script, where the class could never clear, shows the plain
 * image instead.
 *
 * For photographs, covers and previews: pictures that fill their box. A logo
 * or a mark with transparency keeps a plain `<img>`, since a fill behind it
 * would show as a tile it does not have.
 *
 * Internal to the library (not a published subpath), and a client island of
 * its own, so a component that uses it stays server-renderable.
 */

import { useCallback, useState, type ComponentPropsWithoutRef } from 'react';
import './loading-image.css';

export function LoadingImage({ className, src, onLoad, onError, ...rest }: ComponentPropsWithoutRef<'img'>) {
  // The source that has settled, not a flag, so a new `src` is loading again
  // without an effect to reset it.
  const [settledSrc, setSettledSrc] = useState<string | undefined>(undefined);
  const attach = useCallback(
    (node: HTMLImageElement | null) => {
      if (node?.complete) setSettledSrc(src);
    },
    [src],
  );
  const classes = [settledSrc === src ? '' : 'ds-image--loading', className].filter(Boolean).join(' ');
  return (
    <img
      {...rest}
      ref={attach}
      src={src}
      className={classes || undefined}
      onLoad={(event) => {
        setSettledSrc(src);
        onLoad?.(event);
      }}
      onError={(event) => {
        setSettledSrc(src);
        onError?.(event);
      }}
    />
  );
}
