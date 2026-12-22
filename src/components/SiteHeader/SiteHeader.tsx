'use client';

import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { useLinkComponent, type LinkComponent } from '../../behaviors/LinkProvider';
import { useLayer } from '../../behaviors/useLayer';
import { isRtl } from '../../behaviors/direction';
import { BREAKPOINT_MID_PX, BREAKPOINT_TABLET_PX, mediaBelow } from '../../tokens/breakpoints';
import { MOTION_HOVER_HIDE_DELAY_MS } from '../../tokens/motion';
import { IconButton } from '../IconButton/IconButton';
import { Drawer } from '../Drawer/Drawer';
import { MegaMenu, type MegaMenuItem, type MegaMenuShowcase } from '../MegaMenu/MegaMenu';
import { VisuallyHidden } from '../../behaviors/VisuallyHidden';
import { DrillMenu, type DrillMenuEntry, type DrillMenuItem } from '../DrillMenu/DrillMenu';
import { drillMenuPathTo } from '../DrillMenu/path';
import { ProgressiveBlur } from '../ProgressiveBlur/ProgressiveBlur';
import '../../behaviors/shell.css';
import './SiteHeader.css';
import '../../fonts/material-symbols.css';

/**
 * A page in a section's drawer level. One with `items` drills into a level
 * of its own (a category of pages), opening with an overview row to `href`.
 */
export interface SiteHeaderDrawerItem {
  /** Where the row links; on a row with `items`, the overview row's destination. */
  href: string;
  /** Row text. */
  label: string;
  /** A second line under the label. */
  description?: string;
  /** Icon before the label: a Material Symbol name or a custom element. */
  icon?: string | React.ReactNode;
  /** The pages on the level this row opens. */
  items?: SiteHeaderDrawerItem[];
}

/** One top-level section of the site: a pill in the bar, a row in the drawer. */
export interface SiteHeaderSection {
  /** A stable key for the section. */
  id: string;
  /** The pill's text. */
  label: string;
  /** The section's landing page: where a click on the pill goes. */
  href: string;
  /**
   * A mega menu for the section. Hovering or focusing the pill opens it; its
   * items are also the section's sub-list in the drawer.
   */
  mega?: {
    /** The panel's link rows. */
    items: MegaMenuItem[];
    /** A featured card beside the rows. */
    showcase?: MegaMenuShowcase;
  };
  /**
   * The section's sub-list in the drawer, when it should differ from its
   * menu's items: a page that needs a wide screen, say, left out of the
   * drawer that only narrow screens see. Defaults to the menu's items.
   */
  drawerItems?: SiteHeaderDrawerItem[];
  /**
   * Marks the section as the one being viewed. Left unset, the header works
   * it out from `currentHref`: the section's own page, a page under it, or
   * any page its menu lists.
   */
  current?: boolean;
  /**
   * Opens the section's page in a new tab, for a page a reader keeps beside
   * the site, such as a playground. The pill and the drawer's row wear the
   * external arrow, and the pill carries `newTabLabel` in its name.
   */
  external?: boolean;
}

/** Props owned by SiteHeader itself — everything else falls through to the `<header>`. */
type SiteHeaderOwnProps = {
  /**
   * The brand at the bar's start, usually a logo linking home. Rendered as
   * given, so it carries its own link.
   */
  brand?: React.ReactNode;
  /** The site's top-level sections, in order. */
  sections: SiteHeaderSection[];
  /** The path of the page being viewed, used to mark the current section, row and drawer item. */
  currentHref?: string;
  /** Controls at the bar's end that stay at every width, such as a search button; `condensedActions`, when given, stand in for them on the condensed step. */
  actions?: React.ReactNode;
  /**
   * The same controls drawn narrower, such as an icon-only CommandPaletteTrigger and a
   * `cycle` ThemeToggle. When the full row stops fitting, these take the place of
   * `actions` (the header adds `ds-site-header--condensed`), and the pills fold to the
   * menu button only when the condensed row does not fit either. Without it the
   * header folds as soon as the full row stops fitting.
   */
  condensedActions?: React.ReactNode;
  /**
   * Controls at the bar's end that show only while the pills fit, such as a
   * Get started button. Once the bar folds to its menu button they leave it; put
   * their drawer twin in `drawerFooter`.
   */
  wideActions?: React.ReactNode;
  /** Content for the drawer's footer, such as the controls `wideActions` holds in the bar. It shows on the drawer's first level only: a level the reader drilled into leaves it out. */
  drawerFooter?: React.ReactNode;
  /** Content above the drawer's first level of rows, such as a search field. It leaves when the reader drills in. */
  drawerHeader?: React.ReactNode;
  /**
   * More of the drawer's first level, after the sections: rows and sections
   * of DrillMenu entries, such as a row that drills into a site's resources
   * or a group of settings that drill into their choices. Plain rows ahead
   * of the first section join the sections' own list, with no gap; a
   * section starts a group of its own.
   */
  drawerEntries?: DrillMenuEntry[];
  /** Whether the folded bar's drawer is open, for a host that owns that state. Pair with `onDrawerOpenChange`. */
  drawerOpen?: boolean;
  /** Whether the drawer starts open, when the header owns its state. */
  defaultDrawerOpen?: boolean;
  /** Called when the drawer opens or closes, controlled or not. */
  onDrawerOpenChange?: (open: boolean) => void;
  /**
   * Where the bar folds before it has measured itself: on the first frame,
   * which a server-rendered page shows before its script runs. Below this
   * breakpoint (`tablet` or the wider `mid`) the bar starts folded by CSS
   * alone, so a phone never sees the pills overflow; the measurement takes
   * over once the script runs. Pick the step nearest where the pills stop
   * fitting, or `never` for a bar that fits at every width. Defaults to
   * `foldBelow` when that is set, so a bar told to fold at a step starts
   * folded there too and never shifts when its script runs.
   * @default foldBelow ?? 'tablet'
   */
  initialFold?: 'tablet' | 'mid' | 'never';
  /**
   * Fold the bar into its menu at or below this breakpoint even when the
   * pills would fit (`tablet` is 959px and below, `mid` 1279px), for a site
   * whose sidebar of pages leaves the page there: the menu then carries the
   * pages (each section's `drawerItems`), so the reader always has one way
   * in. Leave it out to fold only when the row runs out of room.
   * @default undefined
   */
  foldBelow?: 'tablet' | 'mid';
  /**
   * Whether the header sticks to the top of the viewport over a progressive
   * blur. Off, it scrolls away with the page and draws no blur.
   */
  sticky?: boolean;
  /**
   * How far, in pixels, the page scrolls before the page-surface tint fades
   * in over the sticky header's blur. By default it arrives with the first
   * pixel of scroll, at the fast step, so page text never slides up under a
   * clear bar.
   * @default 0
   */
  tintAfter?: number;
  /**
   * The component every link renders through, so a router's link (Next.js
   * `Link`) navigates without a reload. Falls back to the nearest
   * `LinkProvider`, then `<a>`.
   */
  linkComponent?: LinkComponent;
  /** The accessible name of the section links' `<nav>` landmark. */
  navLabel?: string;
  /** Read after an `external` section's label, since its arrow is drawn, not spoken. Defaults to "(opens in a new tab)". */
  newTabLabel?: string;
  /** The accessible name of the menu button that opens the drawer. */
  drawerOpenLabel?: string;
  /**
   * The drawer's title, naming the dialog. Shown at its top when there is no
   * `brand`; with one, the brand takes its place and the title is read only
   * by assistive tech.
   */
  drawerTitle?: string;
  /** The accessible name of the drawer's close button. */
  drawerCloseLabel?: string;
  /**
   * The drawer's back row's accessible name, given the title of the level it
   * returns to, for a site in another language. The drill menu's own default.
   */
  drawerBackLabel?: (title: string) => string;
  /**
   * The text of the overview row a drilled level opens with when its row has
   * a page of its own, given that row's label, for a site in another
   * language. The drill menu's own default.
   */
  drawerOverviewLabel?: (label: string) => string;
  /**
   * How wide the bar's contents run, read from the shell recipe's width
   * axis. `contained` centres them in the contained width (1440px, or the
   * nearest `--ds-shell-contained-width`) with the side gutter, lining up
   * with a contained page below; `full` runs them edge to edge, the gutter
   * aside. Leave it out and the bar fills whatever box the host gives it,
   * with no gutter of its own; inside a SiteLayout it follows the layout's
   * `headerWidth` instead.
   * @default undefined
   */
  width?: 'contained' | 'full';
  /** Additional CSS classes on the `<header>`. */
  className?: string;
};

export interface SiteHeaderProps
  extends SiteHeaderOwnProps,
    Omit<React.ComponentPropsWithRef<'header'>, keyof SiteHeaderOwnProps> {}

const isUnder = (href: string, currentHref?: string) =>
  currentHref != null && (currentHref === href || currentHref.startsWith(`${href}/`));

const sectionIsCurrent = (section: SiteHeaderSection, currentHref?: string) =>
  section.current ??
  (isUnder(section.href, currentHref) ||
    (section.mega?.items.some((item) => isUnder(item.href, currentHref)) ?? false));

/**
 * A site's top bar: the brand, a pill per section with a mega menu on any
 * section that has one, and actions at the end, sticking to the viewport
 * over a progressive blur whose tint arrives once the page scrolls. When
 * the pills no longer fit, measured on the bar's own width rather than the
 * viewport's, the bar folds to a menu button that opens a drawer of the
 * same sections. The forwarded ref and any unrecognised props target the
 * `<header>`.
 */
export function SiteHeader({
  brand,
  sections,
  currentHref,
  actions,
  condensedActions,
  wideActions,
  drawerFooter,
  drawerHeader,
  drawerEntries,
  drawerOpen: drawerOpenProp,
  defaultDrawerOpen = false,
  onDrawerOpenChange,
  foldBelow,
  initialFold = foldBelow ?? 'tablet',
  sticky = true,
  tintAfter = 0,
  linkComponent,
  navLabel = 'Primary',
  newTabLabel = '(opens in a new tab)',
  drawerOpenLabel = 'Open menu',
  drawerTitle = 'Menu',
  drawerCloseLabel = 'Close menu',
  drawerBackLabel = (title) => `Back to ${title}`,
  drawerOverviewLabel = (label) => `${label} overview`,
  width,
  className = '',
  ref,
  ...rest
}: SiteHeaderProps) {
  const Link = useLinkComponent(linkComponent);
  const baseClass = 'ds-site-header';
  const panelId = useId();

  const headerRef = useRef<HTMLElement | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const brandRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const wideRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const condensedActionsRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // Set while Escape hands focus back to a pill, so that focus does not
  // reopen the panel it just closed.
  const returningFocus = useRef(false);
  // The page scrollbar's width as the drawer opened. The drawer's scroll lock
  // takes the scrollbar away and widens the bar by that much; measured
  // against the wider bar, a header within a scrollbar of its fold would
  // unfold, close the drawer, get its scrollbar back and fold again.
  const lockedGutter = useRef(0);

  const [openId, setOpenId] = useState<string | null>(null);
  // The section whose content the panel holds. It outlives openId, so a
  // closing panel fades out with its rows still in it rather than empty.
  const [shownId, setShownId] = useState<string | null>(null);
  const [condensed, setCondensed] = useState(false);
  const [folded, setFolded] = useState(false);
  // False until the first measurement: the CSS fold stands in until then.
  const [measured, setMeasured] = useState(false);
  // The bar's place when the drawer opened, so the drawer's brand row lands
  // on the bar's own brand whatever the scroll, the gutter or the direction.
  const [drawerOffset, setDrawerOffset] = useState<React.CSSProperties>({});
  const [tinted, setTinted] = useState(false);
  const [drawerOpenState, setDrawerOpenState] = useState(defaultDrawerOpen);
  const drawerOpen = drawerOpenProp ?? drawerOpenState;
  /* How deep the drawer's menu is. The footer (a site's call to action)
     belongs to the first level, the index of the site; a level the reader
     drilled into is about that section, so the footer steps aside there.
     Every open starts on the first level. */
  // How deep the drawer's stack is; null until the reader steps, while it
  // sits on the level it opened on (the current page's).
  const [drawerDepth, setDrawerDepth] = useState<number | null>(null);
  const setDrawerOpen = useCallback(
    (next: boolean) => {
      setDrawerDepth(null);
      lockedGutter.current = next ? window.innerWidth - document.documentElement.clientWidth : 0;
      if (drawerOpenProp === undefined) setDrawerOpenState(next);
      onDrawerOpenChange?.(next);
    },
    [drawerOpenProp, onDrawerOpenChange],
  );

  const setRef = (node: HTMLElement | null) => {
    headerRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };

  // The fold: the room the full row needs against the room the bar has.
  // Folded pills stay in the DOM, hidden and out of flow, so they keep
  // their width for the next measurement; so do whichever of `actions` and
  // `condensedActions` is not showing. The row is measured with each set,
  // so the actions condense before the pills fold, and state changes only
  // when an answer flips, never per resize frame.
  useLayoutEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const measure = () => {
      const barStyle = getComputedStyle(bar);
      const gap = parseFloat(barStyle.columnGap) || 0;
      // clientWidth counts the bar's own inline padding (the shell gutter
      // a full-width bar carries), which the row can never use.
      const padding =
        (parseFloat(barStyle.paddingInlineStart) || 0) + (parseFloat(barStyle.paddingInlineEnd) || 0);
      const navStart = navRef.current ? parseFloat(getComputedStyle(navRef.current).marginInlineStart) || 0 : 0;
      const rowWidth = (actionsEl: HTMLElement | null) => {
        const parts = [brandRef.current, navRef.current, wideRef.current, actionsEl];
        const widths = parts.map((el) => (el ? el.scrollWidth : 0));
        const present = widths.filter((w) => w > 0).length;
        return widths.reduce((sum, w) => sum + w, 0) + navStart + gap * Math.max(present - 1, 0);
      };
      const room = bar.clientWidth - padding - lockedGutter.current;
      const full = rowWidth(actionsRef.current);
      const tight = condensedActionsRef.current ? rowWidth(condensedActionsRef.current) : full;
      const forced =
        foldBelow !== undefined &&
        window.matchMedia(mediaBelow(foldBelow === 'mid' ? BREAKPOINT_MID_PX : BREAKPOINT_TABLET_PX)).matches;
      setCondensed(condensedActionsRef.current != null && (forced || full > room));
      setFolded(forced || tight > room);
      setMeasured(true);
    };
    measure();
    const observer = new ResizeObserver(measure);
    [
      bar,
      brandRef.current,
      navRef.current,
      wideRef.current,
      actionsRef.current,
      condensedActionsRef.current,
    ].forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, [sections, actions, condensedActions, wideActions, brand, foldBelow]);

  // The tint over the sticky blur follows the page's scroll past `tintAfter`.
  useEffect(() => {
    if (!sticky) return;
    let frame = 0;
    const check = () => {
      frame = 0;
      setTinted(window.scrollY > tintAfter);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [sticky, tintAfter]);

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  // As the drawer opens, measure where the bar sits, so the drawer's brand
  // row lands on the bar's brand (and its close, at the panel's end, as far
  // in), whatever the scroll, the gutter or the reading direction. Measured
  // on open, not live: a scroll event mid-open (iOS fires them as the
  // scroll lock engages) must not move the brand.
  const placeDrawer = useCallback(() => {
    const bar = barRef.current;
    if (!bar) return;
    const rtl = isRtl(bar);
    const start = (rect: DOMRect) => (rtl ? document.documentElement.clientWidth - rect.right : rect.left);
    const barRect = bar.getBoundingClientRect();
    // The bar's own start padding (its gutter, when `width` is set) is where
    // its brand actually starts, so the drawer's brand lands on it.
    const inset = parseFloat(getComputedStyle(bar).paddingInlineStart) || 0;
    const offsets: Record<string, string> = {
      '--ds-site-header-height': `${bar.offsetHeight}px`,
      '--ds-site-header-drawer-top': `${Math.max(barRect.top, 0)}px`,
      '--ds-site-header-drawer-start': `${start(barRect) + inset}px`,
    };
    setDrawerOffset(offsets as React.CSSProperties);
  }, []);

  // Once before the first frame, so the drawer never paints unplaced.
  useLayoutEffect(() => {
    if (!drawerOpen) {
      // A host that closes a controlled drawer itself never calls setDrawerOpen.
      lockedGutter.current = 0;
      return;
    }
    placeDrawer();
  }, [drawerOpen, placeDrawer]);

  // And once more after the drawer's scroll lock engages (a child's effect,
  // so it has run by the time this one does): taking the scrollbar away
  // widens the page and moves the menu button by the scrollbar's width,
  // which the first measurement could not see. The close button fades in
  // only once the panel has slid home, so the correction never shows.
  useEffect(() => {
    if (drawerOpen) placeDrawer();
  }, [drawerOpen, placeDrawer]);

  const openSection = useCallback((id: string) => {
    clearTimeout(closeTimer.current);
    setOpenId(id);
    setShownId(id);
  }, []);

  const scheduleClose = useCallback(() => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpenId(null), MOTION_HOVER_HIDE_DELAY_MS);
  }, []);

  const closePanel = useCallback(() => {
    clearTimeout(closeTimer.current);
    setOpenId(null);
  }, []);

  const triggerFor = (id: string) =>
    navRef.current?.querySelector<HTMLElement>(`[data-section="${CSS.escape(id)}"]`) ?? null;

  // The open panel is a light-dismiss layer: an outside press or Escape
  // closes it through the shared stack, and Escape hands focus back to the
  // pill that opened it.
  useLayer({
    open: openId != null && !folded,
    onDismiss: () => {
      const trigger = openId ? triggerFor(openId) : null;
      const focusInPanel = panelRef.current?.contains(document.activeElement) ?? false;
      closePanel();
      if (focusInPanel && trigger) {
        returningFocus.current = true;
        trigger.focus();
        returningFocus.current = false;
      }
    },
    dismissOnOutsidePress: true,
    getElements: () => [navRef.current, panelRef.current],
  });

  // A fold closes any open panel; the drawer takes over.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (folded) setOpenId(null);
    // Only a measured unfold closes the drawer: on mount `folded` is false
    // until the first measurement, and a drawer opened from the start
    // (`defaultDrawerOpen`, or a controlled `drawerOpen`) must survive that.
    else if (measured && drawerOpen) setDrawerOpen(false);
  }, [folded, measured, drawerOpen, setDrawerOpen]);

  const panelOpen = openId != null && sections.some((s) => s.id === openId && s.mega);
  const shown = sections.find((s) => s.id === shownId && s.mega) ?? null;

  // The open menu's height, so the backdrop a full-width bar lays behind it
  // (see SiteHeader.css) reaches past the menu's bottom edge before it fades.
  // Measured as the menu opens and as it changes size (another section's
  // menu, a wrapped description), straight onto the header's style, so a
  // resize never renders React.
  useLayoutEffect(() => {
    const header = headerRef.current;
    const panel = panelRef.current;
    if (!header || !panel || !panelOpen) return;
    const write = () => {
      header.style.setProperty('--ds-site-header-menu-height', `${panel.offsetHeight}px`);
      // Where the section pills start, from the bar's inline start, so a
      // full bar's menu opens under them rather than centred on the window.
      const bar = barRef.current;
      const nav = navRef.current;
      if (bar && nav) {
        const barRect = bar.getBoundingClientRect();
        const navRect = nav.getBoundingClientRect();
        const start = isRtl(bar) ? barRect.right - navRect.right : navRect.left - barRect.left;
        header.style.setProperty('--ds-site-header-nav-start', `${Math.round(start)}px`);
      }
    };
    write();
    const observer = new ResizeObserver(write);
    observer.observe(panel);
    return () => observer.disconnect();
  }, [panelOpen, shownId]);

  // The drawer is a stack: the sections first and large, each with pages
  // drilling into its own level, then whatever the host adds below them.
  const toDrawerRow = (item: SiteHeaderDrawerItem): DrillMenuItem => ({
    label: item.label,
    href: item.href,
    description: item.description,
    icon: item.icon,
    ...(item.items?.length ? { id: item.href, items: item.items.map(toDrawerRow) } : {}),
  });
  // Plain rows ahead of the host's first section join the sections' list.
  const leadRows: DrillMenuItem[] = [];
  for (const entry of drawerEntries ?? []) {
    if ((entry as { type?: string }).type === 'section') break;
    leadRows.push(entry as DrillMenuItem);
  }
  const drawerStack: DrillMenuEntry[] = [
    {
      type: 'section',
      id: 'sections',
      items: [...sections.map((section) => {
        const pages = section.drawerItems ?? section.mega?.items ?? [];
        return {
          id: section.id,
          label: section.label,
          href: section.href,
          ...(section.external ? { external: true } : {}),
          current: sectionIsCurrent(section, currentHref) || undefined,
          ...(pages.length > 0 ? { items: pages.map(toDrawerRow) } : {}),
        };
      }), ...leadRows],
    },
    ...(drawerEntries ?? []).slice(leadRows.length),
  ];
  // The stack opens on the level that holds the current page, so a reader
  // deep in a section reopens the menu where they are.
  const drawerOpenPath = drillMenuPathTo(drawerStack, currentHref);
  const drawerOnFirstLevel = (drawerDepth ?? drawerOpenPath.length) === 0;

  const classes = [
    baseClass,
    sticky && `${baseClass}--sticky`,
    width && `${baseClass}--width`,
    condensed && `${baseClass}--condensed`,
    folded && `${baseClass}--folded`,
    !measured && initialFold !== 'never' && `${baseClass}--prefold-${initialFold}`,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <header {...rest} ref={setRef} className={classes} data-ds-width={width}>
      {sticky && <ProgressiveBlur className={`${baseClass}__blur`} tinted={tinted} />}
      {/* Behind an open menu on a full-width bar: the window's width, from
          the top to past the menu, fading out below (SiteHeader.css shows
          it only in that mode). */}
      <ProgressiveBlur
        className={`${baseClass}__menu-blur`}
        tinted
        data-open={panelOpen && !folded ? '' : undefined}
      />

      <div ref={barRef} className={`${baseClass}__bar`}>
        {brand && (
          <div ref={brandRef} className={`${baseClass}__brand`}>
            {brand}
          </div>
        )}

        <nav ref={navRef} aria-label={navLabel} className={`${baseClass}__nav`} inert={folded}>
          {sections.map((section) => {
            const current = sectionIsCurrent(section, currentHref);
            const open = openId === section.id;
            const pillClass = [
              `${baseClass}__pill`,
              open && `${baseClass}__pill--open`,
              current && `${baseClass}__pill--current`,
            ]
              .filter(Boolean)
              .join(' ');

            if (!section.mega) {
              return (
                <Link
                  key={section.id}
                  href={section.href}
                  data-section={section.id}
                  className={pillClass}
                  aria-current={current ? 'page' : undefined}
                  {...(section.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  onMouseEnter={scheduleClose}
                  onClick={closePanel}
                >
                  {section.label}
                  {section.external && (
                    <span className={`material-symbols-rounded ${baseClass}__external`} aria-hidden="true">
                      open_in_new
                    </span>
                  )}
                  {section.external && <VisuallyHidden>{newTabLabel}</VisuallyHidden>}
                </Link>
              );
            }

            return (
              <div
                key={section.id}
                className={`${baseClass}__section`}
                onMouseEnter={() => openSection(section.id)}
                onMouseLeave={scheduleClose}
              >
                <Link
                  href={section.href}
                  data-section={section.id}
                  className={pillClass}
                  aria-current={current ? 'page' : undefined}
                  {...(section.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  aria-expanded={open}
                  aria-controls={panelId}
                  onFocus={() => {
                    if (!returningFocus.current) openSection(section.id);
                  }}
                  onClick={closePanel}
                  onKeyDown={(event: React.KeyboardEvent<HTMLAnchorElement>) => {
                    // ArrowDown steps into the open panel, so its links are
                    // one key away rather than past every pill and action.
                    if (event.key !== 'ArrowDown') return;
                    event.preventDefault();
                    openSection(section.id);
                    requestAnimationFrame(() => panelRef.current?.querySelector<HTMLElement>('a')?.focus());
                  }}
                >
                  <span>{section.label}</span>
                  <span
                    className={`material-symbols-rounded ${baseClass}__caret`}
                    aria-hidden="true"
                  >
                    expand_more
                  </span>
                </Link>
              </div>
            );
          })}
        </nav>

        <div className={`${baseClass}__end`}>
          {actions && (
            <div ref={actionsRef} className={`${baseClass}__actions`} inert={condensed}>
              {actions}
            </div>
          )}
          {condensedActions && (
            <div
              ref={condensedActionsRef}
              className={`${baseClass}__actions ${baseClass}__actions--condensed`}
              inert={!condensed}
            >
              {condensedActions}
            </div>
          )}
          {wideActions && (
            <div ref={wideRef} className={`${baseClass}__wide-actions`} inert={folded}>
              {wideActions}
            </div>
          )}
          <IconButton
            ref={menuButtonRef}
            className={[`${baseClass}__menu-button`, drawerOpen && `${baseClass}__menu-button--hidden`]
              .filter(Boolean)
              .join(' ')}
            icon="menu"
            size="compact"
            variant="secondary"
            tone="neutral"
            label={drawerOpenLabel}
            tooltip={false}
            aria-expanded={drawerOpen}
            aria-haspopup="dialog"
            onClick={() => setDrawerOpen(true)}
          />
        </div>

        <div
          className={`${baseClass}__panel`}
          onMouseEnter={() => openId && openSection(openId)}
          onMouseLeave={scheduleClose}
        >
          <MegaMenu
            ref={panelRef}
            id={panelId}
            open={panelOpen && !folded}
            items={shown?.mega?.items ?? []}
            showcase={shown?.mega?.showcase}
            currentHref={currentHref}
            linkComponent={Link}
            onNavigate={closePanel}
          />
        </div>
      </div>

      <Drawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title={drawerTitle}
        closeLabel={drawerCloseLabel}
        side="start"
        size="sm"
        footer={drawerOnFirstLevel ? drawerFooter : undefined}
        className={`${baseClass}__drawer`}
        style={drawerOffset}
        heading={
          brand && (
            <div
              className={`${baseClass}__drawer-brand`}
              onClick={(event) => {
                // The brand usually links home: following it closes the drawer.
                if ((event.target as HTMLElement).closest('a')) setDrawerOpen(false);
              }}
            >
              {brand}
            </div>
          )
        }
      >
        <DrillMenu
          key={drawerOpen ? 'open' : 'closed'}
          items={drawerStack}
          header={drawerHeader}
          currentHref={currentHref}
          defaultPath={drawerOpenPath}
          rootLabel={drawerTitle}
          backLabel={drawerBackLabel}
          overviewLabel={drawerOverviewLabel}
          navLabel={navLabel}
          linkComponent={Link}
          onNavigate={() => setDrawerOpen(false)}
          onPathChange={(path) => setDrawerDepth(path.length)}
        />
      </Drawer>
    </header>
  );
}
