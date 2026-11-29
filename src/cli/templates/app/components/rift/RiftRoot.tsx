'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { LinkProvider } from 'rift-ds/behaviors/LinkProvider';
import {
  DEFAULT_COLOR_MODE_STORAGE_KEY,
  isColorModeSetting,
  type ColorModeSetting,
} from 'rift-ds/components/ThemeToggle/colorMode';

export interface RiftRootProps {
  children: React.ReactNode;
  /** The key the colour mode is stored under. Pass the one ColorModeScript takes, if you changed it. */
  storageKey?: string;
  /** The mode a first-time visitor opens in. Pass the one ColorModeScript takes, if you set it. */
  defaultMode?: ColorModeSetting;
}

/**
 * The app's root for rift-ds: hands Next's Link to every rift-ds component
 * that renders a link, so they navigate through the router instead of
 * reloading the page. Wrap your root layout's body content in it.
 *
 * It also puts the colour mode back where the head's script never ran. On a
 * page Next renders in the browser alone (the shell it serves for a dynamic
 * notFound() or a thrown error), <html> arrives with no data-theme, so a
 * dark-mode visitor would see a light page. When the attribute is missing
 * on mount, the stored choice is applied again, as ColorModeScript does.
 */
export function RiftRoot({
  children,
  storageKey = DEFAULT_COLOR_MODE_STORAGE_KEY,
  defaultMode = 'system',
}: RiftRootProps) {
  useEffect(() => {
    const root = document.documentElement;
    if (root.hasAttribute('data-theme')) return;
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(storageKey);
    } catch {
      // Storage unavailable: fall through to the default mode.
    }
    const setting = isColorModeSetting(saved) ? saved : defaultMode;
    const dark = setting === 'system' ? window.matchMedia('(prefers-color-scheme: dark)').matches : setting === 'dark';
    root.setAttribute('data-theme-setting', setting);
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
  }, [storageKey, defaultMode]);

  return <LinkProvider linkComponent={Link}>{children}</LinkProvider>;
}
