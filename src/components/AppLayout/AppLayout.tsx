'use client';

import React, { useState, useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { AppSidebar } from '../AppSidebar/AppSidebar';
import type { AppSidebarSection, AppSidebarProfile, AppSidebarLayout, AppSidebarProps } from '../AppSidebar/AppSidebar';
import { MOTION_SCROLL_SETTLE_MS } from '../../tokens/motion';
import { BREAKPOINT_MOBILE_PX, mediaBelow } from '../../tokens/breakpoints';
import type { LinkComponent } from '../../behaviors/LinkProvider';
import { Link } from '../Link/Link';
import '../../behaviors/shell.css';
import './AppLayout.css';

/* Below the mobile breakpoint the rail is a drawer, so the flush app bar
   gives way to the in-column bar every mode draws on a phone. */
const PHONE_QUERY = mediaBelow(BREAKPOINT_MOBILE_PX);
const subscribePhone = (onChange: () => void) => {
  const media = window.matchMedia(PHONE_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};
const readPhone = () => window.matchMedia(PHONE_QUERY).matches;

/** Props owned by AppLayout itself — everything else falls through to the outer wrapper `<div>`. */
type AppLayoutOwnProps = {
  /** Sidebar navigation sections */
  sections: AppSidebarSection[];
  /** Sidebar profile */
  profile?: AppSidebarProfile;
  /** Active nav item key */
  activeKey?: string;
  /** Active sub-item key */
  activeSubKey?: string;
  /** Active third-level item key, listed in the sidebar's side panel */
  activeTertiaryKey?: string;
  /**
   * Where sub-items show: straight into the sidebar's side panel, or its
   * accordion (see AppSidebar).
   * @default 'panel'
   */
  subNav?: 'accordion' | 'panel';
  /** Whether sidebar starts expanded */
  defaultExpanded?: boolean;
  /** Logo text next to icon */
  logoText?: string;
  /** Custom logo element */
  logo?: React.ReactNode;
  /** Page content — centred in the main area */
  children: React.ReactNode;
  /**
   * The app's bar: a search trigger, a few icon buttons, the account's
   * avatar. In `floating` and `inset` it sits at the top of the content
   * column, held there while the page scrolls, at the width the content
   * runs (`width`). In `flush` it is an app bar: a fixed band above the
   * page from the rail to a docked chat, as tall as the rail's brand row
   * with its padding, with one hairline under the brand row, the side
   * panel's title and the bar. A phone keeps it in the content column in
   * every mode, from the moment the page hydrates: the server and the first
   * paint draw the flush app bar, since the width is not known until then. Lay its items out yourself, for example with an AppToolbar
   * or a flex row; the slot only seats and pins them.
   */
  toolbar?: React.ReactNode;
  /**
   * How the rail and the content meet the page, one of the three app shell
   * modes. `flush` runs the rail edge to edge on the shell
   * colour behind a hairline, the content centred beside it on the crisp
   * app surface, nothing raised. `floating` floats the rail as a card on the
   * shell colour, the content centred on the crisp app surface. `inset` runs the rail flush on the shell
   * colour and sets the content in a raised surface (hairline and floating
   * shadow) inset from the other edges, which scrolls inside itself, and is
   * the default. How wide the content runs is `width`, apart from the mode.
   * @default 'inset'
   */
  layout?: AppSidebarLayout;
  /**
   * How wide the content runs, in any `layout`: `contained` centres it at
   * the contained width (1120px here, or `--ds-shell-contained-width` set
   * on the layout); `full` runs it the whole width the mode leaves it. An
   * app's working column, so it takes none of SiteLayout's site-scale
   * `containedWidth` steps. `inset` no longer forces full width, as it did
   * up to 1.32: pass `width="full"` for that edge-to-edge inset.
   * @default 'contained'
   */
  width?: 'contained' | 'full';
  /**
   * Colour scheme: 'dark' pins the layout to the dark theme (the historical
   * behaviour and the default); 'inherit' drops the pin so the layout
   * follows the surrounding data-theme like any other component.
   */
  theme?: 'dark' | 'inherit';
  /**
   * The component its links render with, such as Next.js's `Link`, so they
   * navigate through the app's router; passed on to the AppSidebar rail. Wins over a
   * LinkProvider's; a plain `<a>` when neither is set.
   */
  linkComponent?: LinkComponent;
  /**
   * The rest of the AppSidebar rail's options, passed through as they are,
   * so an app on AppLayout has the same rail as the templates and a chat:
   * folding sections (`collapsibleSections`), a footer action, the top and
   * footer slots, the profile's more button, the drawer's entries and
   * labels. The props AppLayout sets itself (the sections, the profile, the
   * active keys, `subNav`, the logo, `layout`, the expanded state, the link
   * component and the rail's seat) are its own.
   */
  sidebarProps?: AppLayoutSidebarProps;
  /** The id of the main region, the skip link's target. */
  mainId?: string;
  /** The skip link's text, the page's first stop, which jumps past the sidebar and toolbar to the content. Pass an empty string for none. */
  skipLinkLabel?: string;
  /** Additional CSS classes on outer wrapper */
  className?: string;
};

/** The AppSidebar options AppLayout passes through untouched (`sidebarProps`). */
export type AppLayoutSidebarProps = Omit<
  AppSidebarProps,
  | 'sections'
  | 'profile'
  | 'activeKey'
  | 'activeSubKey'
  | 'activeTertiaryKey'
  | 'subNav'
  | 'expanded'
  | 'defaultExpanded'
  | 'onExpandedChange'
  | 'logo'
  | 'logoText'
  | 'layout'
  | 'floating'
  | 'fixed'
  | 'responsive'
  | 'linkComponent'
>;

export interface AppLayoutProps
  extends AppLayoutOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof AppLayoutOwnProps> {}

/**
 * AppLayout — full-page template with a collapsible sidebar
 * and a content area, centred or set in an inset surface (see `layout`).
 *
 * The forwarded ref and any unrecognised props target the outer wrapper
 * `<div>`. With `theme="inherit"` a `data-theme` passed by the consumer
 * reaches the wrapper; with the default `dark` pin the component's own wins.
 */
export const AppLayout = React.forwardRef<HTMLDivElement, AppLayoutProps>(
  (
    {
      sections,
      profile,
      activeKey,
      activeSubKey,
      activeTertiaryKey,
      subNav,
      defaultExpanded = true,
      logoText,
      logo,
      children,
      toolbar,
      layout = 'inset',
      width = 'contained',
      theme = 'dark',
      linkComponent,
      sidebarProps,
      mainId = 'main',
      skipLinkLabel = 'Skip to content',
      className = '',
      ...rest
    },
    ref,
  ) => {
    const baseClass = 'ds-app-layout';
    const [expanded, setExpanded] = useState(defaultExpanded);

    const handleExpandedChange = useCallback((next: boolean) => {
      setExpanded(next);
    }, []);

    // The inset surface's scrollbar shows only while it scrolls: the flag is
    // written straight to the DOM, so a scroll never re-renders the page.
    const scrollTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    useEffect(() => () => clearTimeout(scrollTimer.current), []);
    const handleSurfaceScroll = useCallback((event: React.UIEvent<HTMLDivElement>) => {
      const scroller = event.currentTarget;
      scroller.dataset.scrolling = '';
      clearTimeout(scrollTimer.current);
      scrollTimer.current = setTimeout(() => {
        delete scroller.dataset.scrolling;
      }, MOTION_SCROLL_SETTLE_MS);
    }, []);

    const hasToolbar = toolbar != null && toolbar !== false;
    // Flush lifts the bar out of the content column into the app bar,
    // except on a phone (read as false on the server and at hydration).
    const phone = useSyncExternalStore(subscribePhone, readPhone, () => false);
    const appBar = hasToolbar && layout === 'flush' && !phone;

    const content = (
      <div className={`${baseClass}__content`}>
        {hasToolbar && !appBar ? <div className={`${baseClass}__toolbar`}>{toolbar}</div> : null}
        {children}
      </div>
    );

    const classes = [
      baseClass,
      expanded ? `${baseClass}--expanded` : '',
      layout !== 'flush' ? `${baseClass}--${layout}` : '',
      appBar ? `${baseClass}--app-bar` : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <div
        {...rest}
        ref={ref}
        className={classes}
        // Spread conditionally so `inherit` leaves a consumer's own
        // data-theme in place rather than overwriting it with undefined.
        {...(theme === 'dark' ? { 'data-theme': 'dark' } : {})}
        // The shell recipe's marker (src/behaviors/shell.css): the mode.
        // An app layout is the floor of the page, never over anything, so
        // it takes no backdrop; the blur is the chat's alone.
        data-ds-shell={layout}
        // The recipe's second axis: how wide the content runs, in any mode.
        data-ds-width={width}
      >
        {skipLinkLabel && (
          <Link variant="skip" href={`#${mainId}`}>
            {skipLinkLabel}
          </Link>
        )}
        <AppSidebar
          {...sidebarProps}
          sections={sections}
          profile={profile}
          activeKey={activeKey}
          activeSubKey={activeSubKey}
          activeTertiaryKey={activeTertiaryKey}
          subNav={subNav}
          expanded={expanded}
          onExpandedChange={handleExpandedChange}
          logoText={logoText}
          logo={logo}
          layout={layout}
          linkComponent={linkComponent}
        />
        {appBar && (
          // The flush app bar: a band beside the rail, after it in the tab
          // order and before the page, so the skip link still jumps it.
          <header className={`${baseClass}__app-bar`}>{toolbar}</header>
        )}
        <main id={mainId} className={`${baseClass}__main`} tabIndex={-1}>
          {layout === 'inset' ? (
            // The surface clips to its rounded corners and the scroller
            // inside it scrolls, so the scrollbar never squares a corner.
            <div className={`${baseClass}__surface`}>
              <div className={`${baseClass}__scroller`} onScroll={handleSurfaceScroll}>
                {content}
              </div>
            </div>
          ) : (
            content
          )}
        </main>
      </div>
    );
  },
);

AppLayout.displayName = 'AppLayout';
