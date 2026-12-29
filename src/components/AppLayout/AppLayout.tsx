'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useAppControl } from '../../behaviors/AppControls';
import { useColorMode } from '../ThemeToggle/useColorMode';
import { AppSidebar } from '../AppSidebar/AppSidebar';
import type { AppSidebarSection, AppSidebarProfile, AppSidebarLayout, AppSidebarProps } from '../AppSidebar/AppSidebar';
import { MOTION_SCROLL_SETTLE_MS } from '../../tokens/motion';
import type { LinkComponent } from '../../behaviors/LinkProvider';
import { AppShellSizeProvider, type AppShellSize } from '../../behaviors/AppShellSize';
import { ShellSeatContext } from '../../behaviors/shellSeat';
import { useKeptNode } from '../../behaviors/useKeptNode';
import { Link } from '../Link/Link';
import { ProgressiveBlur } from '../ProgressiveBlur/ProgressiveBlur';
import '../../behaviors/shell.css';
import './AppLayout.css';

/** The room a page and a docked panel need beside the expanded rail: the page's working width and the panel's small one (AppLayout.css, SEAT). */
const PAGE_AND_PANEL_ROOM = 576 + 320;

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
  /** Whether sidebar starts expanded. The rail folds by itself while a docked Drawer leaves the page too little room, and comes back when it closes. */
  defaultExpanded?: boolean;
  /** Logo text next to icon */
  logoText?: string;
  /** Custom logo element */
  logo?: React.ReactNode;
  /** Page content — centred in the main area */
  children: React.ReactNode;
  /**
   * The app's bar: a search trigger, a few icon buttons, the account's
   * avatar. In `floating` it sits at the top of the content column, held
   * there while the page scrolls, at the width the content runs (`width`).
   * In `inset` it runs across the whole raised surface, above the content
   * column, glass over the page unless `glass={false}`. In `flush` it is an
   * app bar: a fixed band above the
   * page from the rail to a docked chat, as tall as the rail's brand row
   * with its padding, with one hairline under the brand row, the side
   * panel's title and the bar. On a phone, below the mobile breakpoint,
   * every mode draws it as the bar pinned at the top of the page beside the
   * rail's drawer button; flush does it in CSS, so the server and the
   * browser draw the same bar at every width. Lay its items out yourself,
   * for example with an AppToolbar or a flex row; the slot only seats and
   * pins them.
   */
  toolbar?: React.ReactNode;
  /**
   * Runs the bar over the side panel's top row, from the rail's edge, in
   * flush and inset: it starts in the same place whether a panel is open or
   * not, so what leads it (a page's trail) never moves between pages, and
   * the panel's title gives way to it. Floating keeps its bar in the
   * content column.
   * @default false
   */
  toolbarOverPanel?: boolean;
  /**
   * Draws the bar and an open side panel as glass in `flush` and `inset`:
   * a thinned surface fill with a blur. The page runs on under both in
   * either case; `glass` decides whether what scrolls under the bar and
   * what reaches under the panel shows through, softened. Pass `false` for
   * the solid bar and panel. Floating keeps its own progressive blur
   * either way. On a phone the bar of every layout is clear over that
   * blur, and `false` still draws flush's and inset's solid.
   * @default true
   */
  glass?: boolean;
  /**
   * How the rail and the content meet the page, one of the three app shell
   * modes. `flush` runs the rail edge to edge on the shell
   * colour behind a hairline, the content centred beside it on the crisp
   * app surface, nothing raised. `floating` floats the rail as a card of the
   * shell colour, set off by the divider hairline and the shell shadow, the content centred on the crisp app surface around it. `inset` runs the rail flush on the shell
   * colour and sets the content in a raised surface (hairline and shell
   * shadow) inset from the other edges, which scrolls inside itself, and is
   * the default. How wide the content runs is `width`, apart from the mode.
   * @default 'inset'
   */
  layout?: AppSidebarLayout;
  /** The mode the layout opens in when `layout` is left to it. An app's assistant can then change it (see `appearanceControls`). Defaults to `inset`. */
  defaultLayout?: AppSidebarLayout;
  /** Fires when the mode is changed through its control, by an assistant or an agent. With `layout` set, hold the new value here, or the mode can only be read. */
  onLayoutChange?: (layout: AppSidebarLayout) => void;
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
  /** The content width the layout opens at when `width` is left to it. Defaults to `contained`. */
  defaultWidth?: 'contained' | 'full';
  /** Fires when the content width is changed through its control. With `width` set, hold the new value here, or it can only be read. */
  onWidthChange?: (width: 'contained' | 'full') => void;
  /**
   * How tall the page runs. `page` lets the content grow and the page (or,
   * inset, the surface) scroll. `viewport` holds the shell to the window's
   * height at every width, for a screen whose panes scroll themselves (a
   * board, a calendar, a mail client): the content column takes the height
   * the mode leaves under the bar, and its last child grows to fill it.
   * @default 'page'
   */
  height?: 'page' | 'viewport';
  /**
   * The density of the app's chrome, on the row-control scale: `default`
   * draws the rail's rows and the bar's controls at 40px, `compact` at
   * 32px. One setting for both, so they are always in step: the rail takes
   * it, and so does an AppToolbar anywhere inside the layout (the
   * `toolbar` slot included) that is given no `size` of its own.
   * @default 'default'
   */
  size?: AppShellSize;
  /** The density the layout opens at when `size` is left to it. Defaults to `default`. */
  defaultSize?: AppShellSize;
  /** Fires when the density is changed through its control. With `size` set, hold the new value here, or it can only be read. */
  onSizeChange?: (size: AppShellSize) => void;
  /**
   * Registers the shell's own settings as app controls (`rift-ds/behaviors/AppControls`), so an app's assistant and a connected agent can set them as a person would: the mode (`appearance.shell`), the density (`appearance.density`), the content width (`appearance.content`) and, with `theme="inherit"`, the colour mode (`appearance.mode`). Each is settable when its prop is left to the layout or has its `on…Change`. A choice made this way lasts until the page reloads unless you store it from the callback. Under no `AppControlsProvider` nothing is registered.
   * @default true
   */
  appearanceControls?: boolean;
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
  | 'size'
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
      toolbarOverPanel = false,
      glass = true,
      layout: layoutProp,
      defaultLayout = 'inset',
      onLayoutChange,
      width: widthProp,
      defaultWidth = 'contained',
      onWidthChange,
      height = 'page',
      size: sizeProp,
      defaultSize = 'default',
      onSizeChange,
      appearanceControls = true,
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
    /* The shell's own settings: the caller's when given, else held here, so an assistant can change what nobody else is holding. */
    const [ownLayout, setOwnLayout] = useState(defaultLayout);
    const [ownWidth, setOwnWidth] = useState(defaultWidth);
    const [ownSize, setOwnSize] = useState(defaultSize);
    const layout = layoutProp ?? ownLayout;
    const width = widthProp ?? ownWidth;
    const size = sizeProp ?? ownSize;
    const [colorMode, setColorMode] = useColorMode();
    /* Registered for an app's assistant and an agent (AppControls.tsx). One the caller holds with no callback has nothing to set, so it is left out. */
    useAppControl(
      appearanceControls && (layoutProp === undefined || onLayoutChange)
        ? {
            id: 'appearance.shell',
            label: 'Shell',
            does: 'Picks how the rail and the page meet: flush edge to edge, floating as a card, or inset with a raised page.',
            values: ['flush', 'floating', 'inset'],
            value: layout,
            set: (next) => {
              if (layoutProp === undefined) setOwnLayout(next as AppSidebarLayout);
              onLayoutChange?.(next as AppSidebarLayout);
            },
          }
        : null,
    );
    useAppControl(
      appearanceControls && (sizeProp === undefined || onSizeChange)
        ? {
            id: 'appearance.density',
            label: 'Density',
            does: "Sizes the rail's rows and the bar's controls: default or compact.",
            values: ['default', 'compact'],
            value: size,
            set: (next) => {
              if (sizeProp === undefined) setOwnSize(next as AppShellSize);
              onSizeChange?.(next as AppShellSize);
            },
          }
        : null,
    );
    useAppControl(
      appearanceControls && (widthProp === undefined || onWidthChange)
        ? {
            id: 'appearance.content',
            label: 'Content width',
            does: "Sets how wide the page's content runs: contained, or the full width.",
            values: ['contained', 'full'],
            value: width,
            set: (next) => {
              if (widthProp === undefined) setOwnWidth(next as 'contained' | 'full');
              onWidthChange?.(next as 'contained' | 'full');
            },
          }
        : null,
    );
    useAppControl(
      appearanceControls && theme === 'inherit'
        ? { id: 'appearance.mode', label: 'Colour mode', does: 'Picks light or dark, or follows the device.', values: ['system', 'light', 'dark'], value: colorMode, set: (next) => setColorMode(next as 'system' | 'light' | 'dark') }
        : null,
    );
    const [chosenExpanded, setExpanded] = useState(defaultExpanded);
    // Whether a docked panel has left the page too little room beside the
    // expanded rail. The rail is the first thing to give: it folds while the
    // panel is open and is back as it was when the panel closes, unless the
    // reader opens it again by hand, which stands until then.
    const [panelFit, setPanelFit] = useState<'closed' | 'roomy' | 'tight'>('closed');
    const [keptOpen, setKeptOpen] = useState(false);
    if (panelFit === 'closed' && keptOpen) setKeptOpen(false);
    const expanded = chosenExpanded && (panelFit !== 'tight' || keptOpen);

    const handleExpandedChange = useCallback(
      (next: boolean) => {
        setExpanded(next);
        setKeptOpen(next && panelFit !== 'closed');
      },
      [panelFit],
    );

    // The inset surface's scrollbar shows only while it scrolls: the flag is
    // written straight to the DOM, so a scroll never re-renders the page.
    const scrollTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    useEffect(() => () => clearTimeout(scrollTimer.current), []);

    // The root, for the effect below, still handed on to the consumer's ref.
    const rootRef = useRef<HTMLDivElement | null>(null);
    const setRoot = useCallback(
      (node: HTMLDivElement | null) => {
        rootRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );

    // A chat docked on the left docks past the app's navigation, between it
    // and the page: publish the navigation's far edge as --ds-chat-dock-start
    // (ChatWidget.css). The edge is read from a probe (ds-app-layout__nav-end)
    // whose width is the navigation's final extent, from the same width
    // variables the rail and the panel take, so it is published the instant
    // the rail starts to fold or the panel to open, and the chat glides there
    // on the same curve the rail does rather than chasing it. Only a layout
    // that is the page publishes: one framed inside a page (its rail no longer
    // fixed to the window) leaves the page's own chat where it is.
    useEffect(() => {
      const root = rootRef.current;
      if (!root) return;
      const html = document.documentElement;
      const rail = root.querySelector<HTMLElement>('.ds-app-sidebar');
      const probe = root.querySelector<HTMLElement>(`.${baseClass}__nav-end`);
      const publish = () => {
        if (!rail || !probe || getComputedStyle(rail).position !== 'fixed') {
          html.style.removeProperty('--ds-chat-dock-start');
          return;
        }
        html.style.setProperty('--ds-chat-dock-start', `${Math.round(probe.getBoundingClientRect().width)}px`);
      };
      publish();
      // The probe's width follows the layout's classes (expanded, panel
      // open, size, mode) at once, with no transition.
      const observer = new ResizeObserver(publish);
      if (probe) observer.observe(probe);
      window.addEventListener('resize', publish);
      return () => {
        observer.disconnect();
        window.removeEventListener('resize', publish);
        html.style.removeProperty('--ds-chat-dock-start');
      };
    }, []);
    // The room the page and a docked panel share, published as
    // --ds-app-layout-pair so the seat can size the panel from it
    // (AppLayout.css, SEAT): the two trade width as the panel opens, so their
    // sum moves only when the window, the rail or a docked chat does. Written
    // to the DOM when an observer says a box changed, never through state, and
    // on the seat itself: a custom property is inherited, so one written on the
    // root restyles every element on the page at each width of a resize.
    useEffect(() => {
      const root = rootRef.current;
      if (!root) return;
      const seatBox = root.querySelector<HTMLElement>(`.${baseClass}__seat`);
      const page = root.querySelector<HTMLElement>(layout === 'inset' ? `.${baseClass}__scroller` : `.${baseClass}__main`);
      if (!seatBox || !page) return;
      const probe = root.querySelector<HTMLElement>(`.${baseClass}__nav-end`);
      let last = -1;
      // What folding the rail gave the page, so the room is always judged as it would be with the rail expanded. Two extents
      // compare only with the side panel in one state; what the fold gave holds when that opens or closes after it.
      let given = 0;
      let railExtent = 0;
      let railSide = false;
      const publish = () => {
        // Under an open side panel the page runs on, so the panel's width is not the page's to share. Floating stands the panel beside the page.
        const side = root.querySelector<HTMLElement>('.ds-app-sidebar__panel--visible');
        const pair = Math.round(page.offsetWidth + seatBox.offsetWidth - (layout === 'floating' ? 0 : (side?.offsetWidth ?? 0)));
        const isExpanded = root.classList.contains(`${baseClass}--expanded`);
        const extent = probe?.offsetWidth ?? 0;
        if (isExpanded) {
          railExtent = extent;
          railSide = side !== null;
          given = 0;
        } else if (railExtent && railSide === (side !== null)) given = Math.max(0, railExtent - extent);
        const open = seatBox.querySelector(':scope > .ds-drawer--open') !== null && getComputedStyle(seatBox).display !== 'contents';
        // A chat being dragged wider renders nothing until the pointer lets go.
        if (!document.documentElement.hasAttribute('data-chat-resizing')) setPanelFit(!open ? 'closed' : pair - given < PAGE_AND_PANEL_ROOM ? 'tight' : 'roomy');
        if (pair === last) return;
        last = pair;
        seatBox.style.setProperty('--ds-app-layout-pair', `${pair}px`);
      };
      publish();
      const observer = new ResizeObserver(publish);
      observer.observe(page);
      observer.observe(seatBox);
      // The rail's settled extent, which moves with no transition.
      if (probe) observer.observe(probe);
      // Letting go of a chat's grip resizes nothing, and settles what the drag held back.
      const released = new MutationObserver(publish);
      released.observe(document.documentElement, { attributes: true, attributeFilter: ['data-chat-resizing'] });
      return () => {
        observer.disconnect();
        released.disconnect();
        seatBox.style.removeProperty('--ds-app-layout-pair');
      };
    }, [layout]);
    const handleSurfaceScroll = useCallback((event: React.UIEvent<HTMLDivElement>) => {
      const scroller = event.currentTarget;
      scroller.dataset.scrolling = '';
      clearTimeout(scrollTimer.current);
      scrollTimer.current = setTimeout(() => {
        delete scroller.dataset.scrolling;
      }, MOTION_SCROLL_SETTLE_MS);
    }, []);

    // The seat a docked Drawer anywhere in the page renders into.
    // Kept while a Suspense boundary above hides the shell: see useKeptNode.
    const [seatNode, setSeatNode] = useKeptNode<HTMLElement>();
    const seat = <div ref={setSeatNode} className={`${baseClass}__seat`} />;

    const hasToolbar = toolbar != null && toolbar !== false;
    // Floating's bar is clear over a progressive blur, whose tint arrives
    // once the page has scrolled, and so is every mode's on a phone, where
    // the page scrolls in all of them. The markup is the same at every width
    // and the stylesheet shows it where it applies.
    const [pageScrolled, setPageScrolled] = useState(false);
    const watchPageScroll = hasToolbar && (glass || layout === 'floating');
    useEffect(() => {
      if (!watchPageScroll) return;
      const update = () => setPageScrolled(window.scrollY > 0);
      update();
      window.addEventListener('scroll', update, { passive: true });
      return () => window.removeEventListener('scroll', update);
    }, [watchPageScroll]);
    // Flush lifts the bar out of the content column into the app bar. A
    // phone draws that same element as the in-page bar (AppLayout.css), so
    // the markup never depends on the width: no first-paint jump, and the
    // toolbar keeps its state across the breakpoint.
    const appBar = hasToolbar && layout === 'flush';
    // Inset seats the bar across the raised surface, above the content
    // column, so it spans the surface as flush's band spans the page;
    // floating keeps it in the content column, at the content's width.
    const insetBar = hasToolbar && layout === 'inset';
    const barBlur = watchPageScroll ? (
      <ProgressiveBlur className={`${baseClass}__toolbar-blur`} tinted={pageScrolled} />
    ) : null;
    const bar = (
      <div className={`${baseClass}__toolbar`}>
        {barBlur}
        {toolbar}
      </div>
    );

    const content = (
      <div className={`${baseClass}__content`}>
        {hasToolbar && !appBar && !insetBar ? bar : null}
        {children}
      </div>
    );

    const classes = [
      baseClass,
      expanded ? `${baseClass}--expanded` : '',
      layout !== 'flush' ? `${baseClass}--${layout}` : '',
      appBar ? `${baseClass}--app-bar` : '',
      insetBar ? `${baseClass}--inset-bar` : '',
      toolbarOverPanel && (appBar || insetBar) ? `${baseClass}--toolbar-over-panel` : '',
      height === 'viewport' ? `${baseClass}--height-viewport` : '',
      glass ? '' : `${baseClass}--solid`,
      size !== 'default' ? `${baseClass}--${size}` : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <AppShellSizeProvider size={size}>
      <ShellSeatContext.Provider value={seatNode}>
      <div
        {...rest}
        ref={setRoot}
        className={classes}
        // Spread conditionally so `inherit` leaves a consumer's own
        // data-theme in place rather than overwriting it with undefined.
        {...(theme === 'dark' ? { 'data-theme': 'dark' } : {})}
        // The shell recipe's marker (src/behaviors/shell.css): the mode.
        // An app layout is the floor of the page, never over anything, so
        // it takes no backdrop; its glass is the bar's and the side panel's
        // over its own page (`glass`), never a blur of what lies behind it.
        data-ds-shell={layout}
        // Its size, which sets the flush band's height.
        data-ds-shell-size={size === 'compact' ? 'compact' : undefined}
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
          size={size}
          linkComponent={linkComponent}
        />
        {/* The navigation's final extent, measured for a docked chat (above). */}
        <span className={`${baseClass}__nav-end`} aria-hidden="true" />
        {appBar && (
          // The flush app bar: a band beside the rail, after it in the tab
          // order and before the page, so the skip link still jumps it.
          <header className={`${baseClass}__app-bar`}>
            {barBlur}
            {toolbar}
          </header>
        )}
        <main id={mainId} className={`${baseClass}__main`} tabIndex={-1}>
          {layout === 'inset' ? (
            // The surface clips to its rounded corners and the scroller
            // inside it scrolls, so the scrollbar never squares a corner.
            <div className={`${baseClass}__surface`}>
              {/* The bar stands outside the scroller, so the scrollbar and the
                  overscroll start under its line rather than beside it. */}
              {insetBar ? bar : null}
              <div className={`${baseClass}__scroller`} onScroll={handleSurfaceScroll}>
                {content}
              </div>
              {seat}
            </div>
          ) : (
            content
          )}
        </main>
        {layout === 'inset' ? null : seat}
      </div>
      </ShellSeatContext.Provider>
      </AppShellSizeProvider>
    );
  },
);

AppLayout.displayName = 'AppLayout';
