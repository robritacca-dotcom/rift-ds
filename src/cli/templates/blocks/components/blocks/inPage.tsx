'use client';

/**
 * A view inside a page, kept in its address (`/permissions#<id>`), so Back and a
 * shared link both work with no route to add. This file is yours.
 */

import { createContext, forwardRef, useContext, useSyncExternalStore, type MouseEvent, type ReactNode } from 'react';
import { LinkProvider, useLinkComponent, type LinkComponent, type LinkComponentProps } from 'rift-ds/behaviors/LinkProvider';

const subscribe = (callback: () => void) => {
  window.addEventListener('hashchange', callback);
  window.addEventListener('popstate', callback);
  return () => {
    window.removeEventListener('hashchange', callback);
    window.removeEventListener('popstate', callback);
  };
};
const read = () => decodeURIComponent(window.location.hash.slice(1));

/** The view that is open, or an empty string for the page itself. */
// eslint-disable-next-line react-refresh/only-export-components
export const useView = () => useSyncExternalStore(subscribe, read, () => '');

/** Opens a view, or the page itself for none, as a step Back can undo. */
// eslint-disable-next-line react-refresh/only-export-components
export function openView(id: string | null) {
  window.history.pushState(null, '', id ? `#${encodeURIComponent(id)}` : window.location.pathname + window.location.search);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

const AppLink = createContext<LinkComponent | null>(null);

/** Your app's link, except that `#` returns to the page itself: a router moves a hash without telling the page. For a breadcrumb. */
export const InPageLink = forwardRef<HTMLAnchorElement, LinkComponentProps>(function InPageLink({ href, onClick, ...rest }, ref) {
  const nearest = useLinkComponent();
  /* Under InPageLinks the nearest link is this one, so it goes by the app's. */
  const Link = useContext(AppLink) ?? nearest;
  return (
    // eslint-disable-next-line react-hooks/static-components
    <Link
      ref={ref}
      href={href}
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(event);
        if (href !== '#' || event.defaultPrevented) return;
        event.preventDefault();
        openView(null);
      }}
      {...rest}
    />
  );
});

/** Makes every link under it an InPageLink, for a shell that draws the breadcrumb itself. */
export function InPageLinks({ children }: { children: ReactNode }) {
  const link = useLinkComponent();
  return (
    <AppLink.Provider value={link}>
      <LinkProvider linkComponent={InPageLink}>{children}</LinkProvider>
    </AppLink.Provider>
  );
}
