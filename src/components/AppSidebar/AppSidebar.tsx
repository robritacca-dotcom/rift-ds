'use client';

import React, { useState, useCallback, useEffect, useId, useLayoutEffect, useRef } from 'react';
import { useLinkComponent, type LinkComponent } from '../../behaviors/LinkProvider';
import { handleLayerEscape, useLayer } from '../../behaviors/useLayer';
import { useFocusScope } from '../../behaviors/useFocusScope';
import { useFoldedSections } from '../../behaviors/useFoldedSections';
import { useScrollLock } from '../../behaviors/useScrollLock';
import { useAppShellSize, type AppShellSize } from '../../behaviors/AppShellSize';
import { useAppControl } from '../../behaviors/AppControls';
import { BREAKPOINT_MOBILE_PX, BREAKPOINT_TABLET_PX, mediaAbove, mediaBelow } from '../../tokens/breakpoints';
import { Avatar } from '../Avatar/Avatar';
import { Kbd } from '../Kbd/Kbd';
import { Skeleton } from '../Skeleton/Skeleton';
import type { Shortcut, ShortcutKeyLabels } from '../../behaviors/shortcut-keys';
import { PixelAvatar, distinctPixelInks } from '../PixelAvatar/PixelAvatar';
import type { PixelInk } from '../PixelAvatar/PixelAvatar';
import { SubNavPanel } from '../SubNavPanel/SubNavPanel';
import { warnOnce } from '../../behaviors/devWarning';
import { MOTION_SCROLL_SETTLE_MS, MOTION_HOVER_QUICK_SHOW_DELAY_MS } from '../../tokens/motion';
import { DrillMenu, type DrillMenuEntry, type DrillMenuItem } from '../DrillMenu/DrillMenu';
import { DropdownMenu, type DropdownMenuEntry } from '../DropdownMenu/DropdownMenu';
import { EntitySwitcher, type EntitySwitcherAction } from '../EntitySwitcher/EntitySwitcher';
import type { SubNavPanelItem } from '../SubNavPanel/SubNavPanel';
import { Tooltip } from '../Tooltip/Tooltip';
import { Button } from '../Button/Button';
import { IconButton } from '../IconButton/IconButton';
import { Icon, type IconAccent } from '../Icon/Icon';
import { SegmentedControl } from '../SegmentedControl/SegmentedControl';
import '../../behaviors/shell.css';
import './AppSidebar.css';
import '../../behaviors/direction.css';
import '../../fonts/material-symbols.css';
import { mirrorClass } from '../../behaviors/direction';

/* ============================================
   TYPES
   ============================================ */

export interface AppSidebarSubItem {
  /** Unique key for this sub-item */
  key: string;
  /** Display label */
  label: string;
  /** Click handler — also fires on a link sub-item, so a consumer can route client-side */
  onClick?: () => void;
  /** Renders the sub-item as a real link to this URL instead of a button. Ignored when the sub-item has children, whose row opens them: only a top-level item with children (`AppSidebarItem.href`) is a link that also opens them */
  href?: string;
  /** Trailing pill, e.g. unread items. A count takes the count badge colours; a word stays a quiet pill */
  badge?: string | number;
  /** A second line under the label, shown where the sub-item is listed in the side panel and the phone drawer */
  description?: string;
  /** Icon before the label in the side panel and the phone drawer: a Material Symbol name or a custom element, such as a swatch */
  icon?: string | React.ReactNode;
  /** In a list of choices (a setting's options), whether this one is chosen: true carries the chosen mark in the side panel and the phone drawer. Picking a choice is an action, so the panel and the drawer stay open */
  selected?: boolean;
  /** Group heading this entry sits under when it is listed in the panel (see `subNav`); ignored in the accordion */
  group?: string;
  /**
   * The next level down. With `subNav="accordion"` a sub-item's children are
   * level 3 and open in the side panel; with `subNav="panel"` they are the
   * panel's own accordion. Navigation stops at three levels, so deeper
   * children are not rendered.
   */
  children?: AppSidebarSubItem[];
}

export interface AppSidebarItem {
  /** Unique key for this item */
  key: string;
  /** Item icon — Material Symbol name (string) or custom element (ReactNode). Optional only when `pixelAvatar` draws the mark instead */
  icon?: string | React.ReactNode;
  /**
   * Draws a generated PixelAvatar in the icon seat instead of `icon`, for
   * rows that name a thing rather than a place — projects, workspaces,
   * accounts. `true` seeds the character from `label`; a string seeds it
   * from that value, so a renamed item can keep its character by passing a
   * stable id. The sidebar spreads the inks across all of its avatar rows,
   * so neighbours differ in colour as well as shape. The character is
   * decorative: the label beside it is the name
   */
  pixelAvatar?: boolean | string;
  /**
   * Draws a person in the icon seat instead of `icon`: an Avatar, or any
   * element that draws one. The seat holds it to the glyph's own box at
   * either size and clips it round, so a row for a person lines up with the
   * rows for places above it. Decorative: the label beside it is the name.
   * Ignored with `pixelAvatar`
   */
  avatar?: React.ReactNode;
  /**
   * Draws a string `icon` as an accent tile filling the icon seat: the
   * accent as a soft square behind the glyph and the glyph in the accent,
   * through Icon's `accent` tile. For rows that name one of a set of
   * things (a list of sites or projects), so each is told apart by colour
   * as well as by its glyph. A mark, not an action: it never takes the
   * action colour. Ignored with `pixelAvatar` or a custom element `icon`
   */
  accent?: IconAccent;
  /** Display label (shown when expanded) */
  label: string;
  /** Click handler — also fires on a link item, so a consumer can route client-side */
  onClick?: () => void;
  /** Renders the item as a real link to this URL instead of a button. On a row with children it is a link to the section's own page that also opens the children (the panel, or the accordion) as it navigates, and never closes them; without it, such a row is a button that toggles them. A row with `subNav: 'menu'` is always a button */
  href?: string;
  /** Trailing pill, e.g. unread items. A count takes the count badge colours and, while the rail is collapsed, rides the icon's corner; a word stays a quiet pill, hidden while collapsed */
  badge?: string | number;
  /** The setting's current value at the row's trailing end while expanded, such as "Dark" on a row whose sub-items are a setting's choices */
  value?: string;
  /** Sub-items: an accordion under the row, or the side panel's contents when `subNav="panel"` */
  children?: AppSidebarSubItem[];
  /** How this row's `children` open, over the rail's own `subNav`: `menu` opens them as a dropdown menu from the row, on the expanded and collapsed rail alike, instead of the side panel or an accordion, for a setting's choices picked in place. The row is a button (`href` is ignored) and every child without an `href` is announced as one of a set of choices. The phone drawer drills into them as it does any row's */
  subNav?: 'menu';
  /** Holds the row inert on the rail and in the phone drawer, for a setting that does not apply right now: it keeps its place, its icon and its `value`, which can say why, and neither opens its `children` nor follows its `href` */
  disabled?: boolean;
  /** A keyboard hint at the row's end while expanded, in the shortcut grammar (`mod+shift+o`), drawn in the reader's platform legends. Decorative: bind the action with `useShortcut` */
  keys?: Shortcut;
}

/** What a section's `content` function is told about where it is drawn. */
export interface AppSidebarSectionContext {
  /** Whether the rail is expanded (the drawer always is). */
  expanded: boolean;
  /** Whether it is drawn in the drawer rather than on the rail. */
  drawer: boolean;
  /** Closes the drawer, for content whose rows are destinations. Does nothing on the rail. */
  closeDrawer: () => void;
}

/** A button in a section's heading, such as a project list's add. */
export interface AppSidebarSectionAction {
  /** Its accessible name, and the row's text in the drawer. */
  label: string;
  /** A Material Symbol name. Defaults to `add`. */
  icon?: string;
  /** What pressing it does. */
  onClick: () => void;
}

/** The rail's optional bottom button (`footerButton`), such as a way back out of the app. */
export interface AppSidebarFooterButton {
  /** Its text on the expanded rail and in the drawer, and its accessible name and tooltip on the collapsed rail. */
  label: string;
  /** A Material Symbol name, beside the label when expanded and the whole button when collapsed. */
  icon: string;
  /** Where it goes: renders a link through the rail's link component. */
  href?: string;
  /** What pressing it does. */
  onClick?: () => void;
}

export interface AppSidebarSection {
  /** The heading above the group. Optional for a single section and for the first; with more than one, give the rest their heading, so every group the gaps set apart is named. A section with `content` may name its own groups instead */
  category?: string;
  /** Nav items in this section. Pass an empty list for a section that is all `content` */
  items: AppSidebarItem[];
  /** Stable identity for the section's fold state, the key `collapsedSections` lists. Defaults to `category`; set it when the heading is translated or may change, or two headings share their text */
  id?: string;
  /**
   * The section's own content after its rows, for a rail whose content is
   * more than destinations (a chat's history). On the expanded rail it sits
   * under the section's fold, at the rail's expanded width; the collapsed
   * rail, which has no room for it, folds it away; in the drawer it follows
   * the section's rows on the first level. A function is told where it is
   * drawn, so its rows can close the drawer.
   */
  content?: React.ReactNode | ((context: AppSidebarSectionContext) => React.ReactNode);
  /** A button in the section's heading on the expanded rail, and a row after the section's rows in the drawer, such as a project list's add */
  action?: AppSidebarSectionAction;
  /**
   * Where the section sits on the rail: `start` stacks it under the ones before
   * it, from the top; `end` seats it at the foot of the rail, above the footer,
   * so controls (an Appearance group, say) stand apart from the pages. List end
   * sections last: they keep their order and stack upward from the foot. On a
   * rail too short for both, the gap closes and the rail's rows scroll as one list,
   * and the phone drawer lists every section in order.
   * @default 'start'
   */
  placement?: 'start' | 'end';
}

/** One of the rail's top tabs (`tabs`): a part of the product with a nav of its own. */
export interface AppSidebarTab {
  /** Unique key for this tab; the value `tab` and `onTabChange` carry */
  key: string;
  /** The tab's text */
  label: string;
  /** Material Symbol name, drawn on the selected tab (see `showTabIcon`) and as the collapsed rail's cycle circle */
  icon?: string;
  /** The rail's navigation while this tab is selected */
  sections: AppSidebarSection[];
}

/** How a tab switch moved: toward the tab strip's end (`forward`) or its start (`back`). */
export type AppSidebarTabDirection = 'forward' | 'back';

export interface AppSidebarProfile {
  /** User display name */
  name: string;
  /** The quiet second line under the name, usually the email. Left empty, the row shows the name alone */
  email?: string;
  /** Avatar image URL */
  avatarUrl?: string;
  /** A mark of its own in the avatar's place, such as a generated avatar; wins over `avatarUrl` */
  avatar?: React.ReactNode;
  /** The account's menu, such as its settings and signing out. Given, the block is an EntitySwitcher, the same trigger and panel as a switcher in `topSlot`, holding this account and these commands, and it keeps its mark on the collapsed rail */
  actions?: EntitySwitcherAction[];
}

/** How the rail decides between its rail and drawer forms. */
export type AppSidebarResponsive = 'viewport' | 'container' | 'rail' | 'drawer';

/** The three app shell modes, how the rail meets the page: edge to edge behind a hairline, floating as a card, or flush beside a raised inset surface. */
export type AppSidebarLayout = 'flush' | 'floating' | 'inset';

/** Props owned by AppSidebar itself — everything else falls through to the `<nav>`. */
type AppSidebarOwnProps = {
  /** Navigation sections. With `tabs`, these follow every tab's own sections, for what belongs to the whole product (settings, help) */
  sections?: AppSidebarSection[];
  /**
   * Top tabs, two or three, each a part of the product with a nav of its
   * own (banking, payroll, books). The strip sits above `topSlot`, and
   * picking a tab swaps the whole nav, the new one sliding in from the side
   * of the tab picked. On the collapsed rail the strip becomes one circle
   * that steps through the tabs. A tab that changes the nav usually changes
   * the page too: slide the page with `onTabChange`'s direction
   */
  tabs?: AppSidebarTab[];
  /** Key of the selected tab, for a controlled strip */
  tab?: string;
  /** Key of the tab selected at first (uncontrolled). Defaults to the first tab */
  defaultTab?: string;
  /** Fires with the picked tab's key and which way the switch moved, so the host can move its page the same way */
  onTabChange?: (tab: string, detail: { direction: AppSidebarTabDirection }) => void;
  /** Whether the selected tab wears its icon beside its label. The others show their label alone */
  showTabIcon?: boolean;
  /** Accessible name of the tab strip */
  tabsLabel?: string;
  /** The collapsed rail's tab circle's accessible name, from the selected tab's label and the next one's, for a site in another language. Default: "Areas: Banking. Switch to Payroll", from `tabsLabel` */
  tabsCycleLabel?: (current: string, next: string) => string;
  /**
   * Let the reader fold each titled section under its heading: the heading
   * becomes a toggle with a chevron, and the section's rows glide shut
   * beneath it. Every section starts open. A section is known by its
   * `id`, or its `category` when it has none, the key the fold state lists. The collapsed rail and the
   * phone drawer show every row whatever is folded, since neither shows
   * the headings.
   * @default false
   */
  collapsibleSections?: boolean;
  /** Controlled list of folded sections, by each section's `id` (its `category` when it has none). Needs `collapsibleSections`. */
  collapsedSections?: string[];
  /** Sections folded at first (uncontrolled), by `id` (else `category`). Needs `collapsibleSections`. */
  defaultCollapsedSections?: string[];
  /** Fires with the full new list of folded sections whenever a heading is pressed, in both controlled and uncontrolled modes. */
  onCollapsedSectionsChange?: (collapsedSections: string[]) => void;
  /** Profile data for the bottom section */
  profile?: AppSidebarProfile;
  /** Key of the currently active item. When one of its children is the current page (`activeSubKey` or `activeTertiaryKey`), that child carries `aria-current` instead, and this row drops its fill while the child shows below it. */
  activeKey?: string;
  /** Key of the currently active sub-item */
  activeSubKey?: string;
  /** Key of the currently active third-level item, listed in the side panel */
  activeTertiaryKey?: string;
  /**
   * Where an item's sub-items show. `panel` (the default) opens a top-level
   * item's sub-items straight into the side panel, with their children as
   * the panel's accordion, and the collapsed rail shows each label under its
   * icon. `accordion` opens them under the row instead, and a sub-item's own
   * children open in a side panel as level 3. On small screens both modes
   * drill in inside the drawer instead.
   * @default 'panel'
   */
  subNav?: 'accordion' | 'panel';
  /** Whether the side panel starts open when there is one to show */
  defaultPanelOpen?: boolean;
  /** Controlled open state of the side panel */
  panelOpen?: boolean;
  /** Called when the side panel opens or collapses */
  onPanelOpenChange?: (open: boolean) => void;
  /**
   * Locks the side panel to the current page: it lists the children of the row
   * that holds the active page (`activeKey`, `activeSubKey`), stays open while
   * there is one and closes when there is none, and has no collapse control.
   * Moving between two pages that both have a panel swaps its contents in place.
   * A row whose children are pages (every one carries an `href`) is navigation: the host
   * routes from its `onClick` and the panel follows the page there. A row whose
   * children are choices (a setting's, even with a link among them) is laid over the page's panel, with a
   * close control (an X); closing it, pressing the row again or moving to
   * another page gives the page's panel back. Overrides `panelOpen` and
   * `defaultPanelOpen`
   * @default false
   */
  panelLocked?: boolean;
  /** Whether sidebar starts expanded */
  defaultExpanded?: boolean;
  /** Controlled expanded state */
  expanded?: boolean;
  /** Callback when expand/collapse changes */
  onExpandedChange?: (expanded: boolean) => void;
  /**
   * Whether the reader can collapse the rail. `false` keeps it expanded: no
   * toggle, and a click on the rail opens nothing.
   * @default true
   */
  collapsible?: boolean;
  /**
   * How the rail decides between its rail and its drawer form. `viewport`
   * (the default) follows the window: the rail folds on entering the tablet
   * band and turns into the drawer at the mobile breakpoint. `container`
   * does the same by the width of the rail's parent, for a rail inside a
   * framed host. `rail` and `drawer` leave the decision to the host, which
   * measures its own room (a chat does, at its own widths). Every value but
   * `viewport` needs `fixed={false}`: the drawer then covers the parent, not
   * the page, and holds no page scroll lock.
   * @default 'viewport'
   */
  responsive?: AppSidebarResponsive;
  /** Controlled open state of the drawer form */
  drawerOpen?: boolean;
  /** Whether the drawer form starts open (uncontrolled) */
  defaultDrawerOpen?: boolean;
  /** Called when the drawer opens or closes, including every close of its own: the scrim, the close button, Escape, a destination row, and growing back into the rail form */
  onDrawerOpenChange?: (open: boolean) => void;
  /**
   * Fold the rail to its icon form when the side panel opens and its parent
   * has too little room for the expanded rail, the panel and a readable
   * column beside them: under 1000px (the 280px rail, the 240px panel and a
   * 480px column), or 920px at the compact size (the 240px rail and the
   * 200px panel). For a rail in a narrow host, such as a chat.
   * @default false
   */
  foldForPanel?: boolean;
  /** Replaces any legend an item's `keys` hint is drawn with, such as `{ ctrl: 'Strg' }` for a German keyboard */
  keyLabels?: ShortcutKeyLabels;
  /** Callback when the profile's more button is pressed; ignored when `profile.actions` is given, which makes the profile a switcher with its own menu */
  onProfileMore?: () => void;
  /**
   * How the rail meets the page, one of the three app shell modes. `flush`
   * runs it edge to edge on the shell colour behind a hairline divider,
   * nothing raised. `floating` floats it off the viewport edges as a card of
   * the shell colour beside the crisp app surface: inset with rounded
   * corners, the divider hairline and the shell shadow (the inset defaults to 20px and is
   * overridable via the --ds-sidebar-float-inset custom property). `inset`
   * runs it flush on the app shell colour, beside a raised content surface
   * inset from the edges, as AppLayout's `inset` layout draws it. Inside a
   * host that marks itself a shell (AppLayout, a chat or template page), the
   * rail reads that host's mode from the shell recipe. Defaults to
   * `inset` (or `floating` while the deprecated `floating` is set).
   * @default 'inset'
   */
  layout?: AppSidebarLayout;
  /**
   * The density of the rail's rows, on the row-control scale AppToolbar
   * uses: `default` rows are 40px with 24px icons, `compact` rows 32px with
   * 20px icons and a smaller avatar, on a narrower rail: 56px collapsed,
   * icons only in panel mode too (no captions), and 240px expanded. Inside an AppLayout the rail takes the layout's `size` when it
   * is given none, so it and the bar stay at one density.
   * @default 'default'
   */
  size?: AppShellSize;
  /**
   * Floats the rail as a card, the same as `layout="floating"`.
   * @deprecated Use `layout="floating"`.
   */
  floating?: boolean;
  /**
   * Pin the rail to the viewport. `true` (the default) fixes it to the
   * viewport's start edge at the viewport's height, with the side panel and
   * the phone drawer fixed beside it, as a full-page app wants. `false`
   * lays it out in its parent instead, for a framed preview or a layout that
   * is not the whole page: the parent is a flex row with a definite height,
   * the rail is its first item at the parent's height (sticky, so it holds
   * while the parent scrolls), and the content beside it gives way as the
   * rail expands and the side panel opens. On a phone the trigger, the scrim
   * and the drawer stay inside the parent too.
   */
  fixed?: boolean;
  /** Rendered under the logo row, above the nav; fades out while collapsed */
  topSlot?: React.ReactNode;
  /** Keeps `topSlot` shown while collapsed instead of fading it, clipped by the sweeping rail as the nav rows are, for content that draws its own collapsed form: a switcher that holds its mark on the rail's axis and fades the rest. The slot carries `data-expanded`, so its content can key off the rail's state */
  persistentTopSlot?: boolean;
  /** Rendered above the profile block; fades out while collapsed */
  footerSlot?: React.ReactNode;
  /**
   * Rows above the sections in the phone drawer, in DrillMenu's shape, such
   * as a switcher that drills into its choices. When set, the drawer shows
   * these in `topSlot`'s place, since a dropdown has no room to open on a
   * full-screen menu.
   */
  drawerTopEntries?: DrillMenuEntry[];
  /**
   * Rows after the sections in the phone drawer, in DrillMenu's shape, such
   * as appearance settings that drill into their choices. When set, the
   * drawer shows these in `footerSlot`'s place.
   */
  drawerBottomEntries?: DrillMenuEntry[];
  /**
   * One primary action at the rail's foot, below the profile and full width,
   * as the site header's drawer pins its call to action: in the expanded
   * rail and the phone drawer alike, where it stays in view while the
   * levels above it scroll. The collapsed rail has no room for it, so it
   * fades out with the labels and is inert.
   */
  footerAction?: React.ReactNode;
  /**
   * An optional button at the rail's foot, below the profile: a full-width
   * primary button with its icon and label on the expanded rail and in the
   * phone drawer, and the same action as an icon-only primary button,
   * named by a tooltip, on the collapsed rail. The two forms share one
   * cell and crossfade with the rail, and the hidden one is inert. Prefer
   * it to `footerAction` for a single button, which the collapsed rail
   * cannot keep.
   */
  footerButton?: AppSidebarFooterButton;
  /** Rendered above the profile block while the rail is collapsed, in `footerSlot`'s place: the same controls at their smallest, such as a SegmentedControl's or ThemeToggle's `cycle` circle, stacked and centred on the rail's axis. The two forms share one cell and crossfade with the rail, and whichever is hidden is inert */
  collapsedFooterSlot?: React.ReactNode;
  /** Additional CSS classes */
  className?: string;
  /**
   * The component its links render with, such as Next.js's `Link`, so they
   * navigate through the app's router. Wins over a LinkProvider's; a plain
   * `<a>` when neither is set.
   */
  linkComponent?: LinkComponent;
  /** Logo element — defaults to the built-in brand mark */
  logo?: React.ReactNode;
  /** Text shown next to logo when expanded */
  logoText?: string;
  /**
   * Below the mobile breakpoint the rail hides and this fixed hamburger
   * button opens it as an overlay drawer instead. Set false when the
   * host renders its own trigger in the page chrome.
   */
  showMobileTrigger?: boolean;
  /** Accessible name of the mobile hamburger trigger that opens the drawer */
  openLabel?: string;
  /** Accessible name of the toggle when it closes the mobile drawer */
  closeLabel?: string;
  /** Accessible name of the toggle (and the collapsed logo) when it expands the rail */
  expandLabel?: string;
  /** Accessible name of the toggle when it collapses the rail */
  collapseLabel?: string;
  /** Accessible name of the profile block's more button, and of the account switcher a profile with `actions` draws */
  profileMoreLabel?: string;
  /**
   * The phone drawer's menu: the accessible name of its navigation, and what
   * the back row says on every second level
   */
  menuLabel?: string;
  /**
   * The phone drawer's back row's accessible name, given the title of the level it
   * returns to, for a site in another language. The drill menu's own default.
   */
  drawerBackLabel?: (title: string) => string;
  /**
   * The accessible name of the X that closes a setting laid over a locked side
   * panel (`panelLocked`), given the setting's title, for a site in another
   * language. "Close <title>" by default.
   */
  panelCloseLabel?: (title: string) => string;
  /**
   * The text of the overview row a drilled level opens with when its row has
   * a page of its own, given that row's label, for a site in another
   * language. The drill menu's own default.
   */
  drawerOverviewLabel?: (label: string) => string;
  /**
   * Draws the rail as placeholders while the app's navigation loads: each
   * row a dot where its icon sits and a bar where its label sits, each
   * heading and the profile likewise, at the rail's own size and state, so
   * nothing moves when the rows arrive. The rows follow `sections` when
   * it is given, else a generic set. The logo, the toggle and the slots
   * stay as they are, and the side panel waits for the rows.
   */
  loading?: boolean;
  /** Accessible name announced while `loading`. Default "Loading". */
  loadingLabel?: string;
};

export interface AppSidebarProps
  extends AppSidebarOwnProps,
    Omit<React.ComponentPropsWithoutRef<'nav'>, keyof AppSidebarOwnProps | 'children'> {}

/** The room a parent needs to keep the rail expanded beside an open side
    panel (`foldForPanel`): the expanded rail (280), the panel (240) and a
    readable column (480). */
const FOLD_FOR_PANEL_ROOM = 280 + 240 + 480;
/** The same room at the compact size: the 240px rail and the 200px panel. */
const FOLD_FOR_PANEL_ROOM_COMPACT = 240 + 200 + 480;

/** A badge that is a count (`3`, `"12"`, `"99+"`), which takes the count
    badge pair; a word such as "New" keeps the quiet pill. */
function isCount(badge: string | number) {
  return typeof badge === 'number' || /^\d+\+?$/.test(badge.trim());
}

/* ============================================
   INLINE LOGO SVG
   ============================================ */
/** The loading rail's rows when the host has none yet: a block of rows, then a headed one. */
const skeletonRows = (count: number): AppSidebarItem[] =>
  Array.from({ length: count }, (_, i) => ({ key: `skeleton-${i}`, label: '' }));
const SKELETON_SECTIONS: AppSidebarSection[] = [
  { items: skeletonRows(4) },
  { category: ' ', items: skeletonRows(3) },
];

function DefaultLogo() {
  const gradientId = `ds-app-sidebar-mark-${useId().replace(/:/g, '')}`;
  return (
    <svg
      width="24"
      height="24"
      viewBox="-4 -4 104 104"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* The brand mark (a stem between two arms that break away at 45°),
          filled with the logo's own roles: --color-brand-mark running into
          --color-brand-mark-end, top to bottom. Both follow the action
          colour unless a theme gives the logo a tone of its own, so a
          theme's logo colour shows here with no app code. Hand-mirrored
          from website/src/config/brand-mark.ts; the library cannot import
          from the website, so a change there moves here. */}
      <defs>
        <linearGradient id={gradientId} gradientUnits="userSpaceOnUse" x1="0" y1="5" x2="0" y2="91">
          <stop offset="0" className="ds-app-sidebar__mark-start" />
          <stop offset="1" className="ds-app-sidebar__mark-end" />
        </linearGradient>
      </defs>
      <path
        d="M20.5 31L31.5 25L31.5 50.28L17.78 64L2.22 64L20.5 45.72ZM64.5 31L75.5 25L75.5 45.72L93.78 64L78.22 64L64.5 50.28Z"
        fill={`url(#${gradientId})`}
      />
      <path d="M42 11L54 5L54 85L42 91Z" fill={`url(#${gradientId})`} />
    </svg>
  );
}

/* ============================================
   COMPONENT
   ============================================ */

/**
 * AppSidebar — a collapsible left-hand navigation rail.
 *
 * **Collapsed** (64 px): icon-only buttons, logo mark, avatar.
 * **Expanded** (280 px): labels, category headings, accordion
 * sub-items with tree-line connectors, and a profile section.
 * A third level opens in a `SubNavPanel` beside the rail (see `subNav`).
 *
 * The forwarded ref and any unrecognised props target the `<nav>` (the rail,
 * and the drawer on small screens). The landmark is labelled "App
 * navigation" by default; pass `aria-label` to name it differently. A
 * passed `id` replaces the generated one, and the mobile trigger's
 * `aria-controls` follows it.
 */
/** The tab switch's slide (`tabs`). The outgoing nav is copied from the
    DOM at the pick, before the new tab renders (the pick fills the returned
    ref), laid over the incoming nav once it commits, and both glide out of
    and into the rail's clip by CSS (AppSidebar.css), the copy removed when
    its animation ends. A tab changed from outside (a controlled host with
    no pick) simply swaps. Returns the capture the pick calls, with the
    direction the switch moves (1 toward the strip's end, -1 back). */
function useTabSlide(sectionsRef: React.RefObject<HTMLDivElement | null>, tabKey: string | undefined) {
  const outgoing = useRef<{ node: HTMLElement; dir: number } | null>(null);
  useLayoutEffect(() => {
    const slide = outgoing.current;
    const incoming = sectionsRef.current;
    if (!slide) return;
    outgoing.current = null;
    if (!incoming || !incoming.parentElement) return;
    const parent = incoming.parentElement;
    const copy = slide.node;
    copy.removeAttribute('id');
    copy.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
    copy.setAttribute('aria-hidden', 'true');
    copy.inert = true;
    const box = incoming.getBoundingClientRect();
    const frame = parent.getBoundingClientRect();
    copy.style.insetBlockStart = `${box.top - frame.top + parent.scrollTop}px`;
    copy.style.insetInlineStart = `${box.left - frame.left}px`;
    copy.style.inlineSize = `${box.width}px`;
    copy.classList.add(`ds-app-sidebar__sections--tab-out`);
    for (const el of [copy, incoming]) el.style.setProperty('--ds-app-sidebar-tab-dir', String(slide.dir));
    parent.appendChild(copy);
    incoming.classList.remove(`ds-app-sidebar__sections--tab-in`);
    // Restart the entrance when a second switch lands mid-slide.
    void incoming.offsetWidth;
    incoming.classList.add(`ds-app-sidebar__sections--tab-in`);
    const done = (event: AnimationEvent) => {
      if (event.target === copy) copy.remove();
    };
    copy.addEventListener('animationend', done);
    const settle = (event: AnimationEvent) => {
      if (event.target !== incoming) return;
      incoming.classList.remove(`ds-app-sidebar__sections--tab-in`);
      incoming.removeEventListener('animationend', settle);
    };
    incoming.addEventListener('animationend', settle);
    return () => {
      copy.remove();
      incoming.removeEventListener('animationend', settle);
    };
  }, [sectionsRef, tabKey]);
  return useCallback(
    (dir: number) => {
      const old = sectionsRef.current;
      outgoing.current = old ? { node: old.cloneNode(true) as HTMLElement, dir } : null;
    },
    [sectionsRef],
  );
}

/** A setting's choices as a menu's entries: each choice carries its chosen mark, a group heads its run, a link goes. */
function menuEntries(subs: AppSidebarSubItem[]): DropdownMenuEntry[] {
  const entries: DropdownMenuEntry[] = [];
  for (const sub of subs) {
    const entry: DropdownMenuEntry = {
      label: sub.label,
      description: sub.description,
      icon: sub.icon,
      selected: sub.href ? undefined : Boolean(sub.selected),
      onClick: () => {
        sub.onClick?.();
        if (sub.href && !sub.onClick) window.location.assign(sub.href);
      },
    };
    const last = entries[entries.length - 1];
    if (!sub.group) entries.push(entry);
    else if (last && 'type' in last && last.type === 'group' && last.label === sub.group) last.items.push(entry);
    else entries.push({ type: 'group', label: sub.group, items: [entry] });
  }
  return entries;
}

/**
 * A menu row (`subNav: 'menu'`): the rail's own row, the trigger of a dropdown of its
 * children, wearing the rail's open state while the menu is open, and named
 * by the rail's tooltip where it shows no label.
 */
function MenuRow({
  item,
  className,
  openClassName,
  baseClass,
  beside,
  children,
}: {
  item: AppSidebarItem;
  className: string;
  openClassName: string;
  baseClass: string;
  /** On the collapsed rail the menu opens beside the row, as a switcher's panel does. */
  beside: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Tooltip content={item.label} position="end" showDelay={MOTION_HOVER_QUICK_SHOW_DELAY_MS} className={`${baseClass}__row-tip`}>
      <DropdownMenu
        className={`${baseClass}__menu`}
        position={beside ? 'end' : 'bottom'}
        size="compact"
        open={open}
        onOpenChange={setOpen}
        items={menuEntries(item.children ?? [])}
        trigger={
          <button type="button" className={open ? `${className} ${openClassName}` : className} onClick={() => item.onClick?.()}>
            {children}
          </button>
        }
      />
    </Tooltip>
  );
}

/** The selected tab's icon is a nicety: when the labels would not show
    whole with it (a wide face, a long label, a narrow rail), the strip
    drops it, measured with the icon in place so it never flips back and
    forth, and again whenever the strip's width, the tabs or the fonts
    change. A label that still runs out ends in an ellipsis. */
function useTabFit(stripRef: React.RefObject<HTMLDivElement | null>, showTabIcon: boolean, measureKey: string) {
  useLayoutEffect(() => {
    const strip = stripRef.current;
    if (!strip || !showTabIcon) return;
    const fit = () => {
      strip.removeAttribute('data-tight');
      const cut = Array.from(
        strip.querySelectorAll<HTMLElement>('.ds-segmented-control__label:not(.ds-segmented-control__label--tip)'),
      ).some((label) => label.scrollWidth > label.clientWidth);
      strip.toggleAttribute('data-tight', cut);
    };
    fit();
    let lastWidth = strip.clientWidth;
    const resize = new ResizeObserver(() => {
      if (strip.clientWidth === lastWidth) return;
      lastWidth = strip.clientWidth;
      fit();
    });
    resize.observe(strip);
    let live = true;
    document.fonts?.ready.then(() => live && fit());
    return () => {
      live = false;
      resize.disconnect();
    };
  }, [stripRef, showTabIcon, measureKey]);
}

export const AppSidebar = React.forwardRef<HTMLElement, AppSidebarProps>(function AppSidebar({
  sections: sectionsProp = [],
  tabs,
  tab: controlledTab,
  defaultTab,
  onTabChange,
  showTabIcon = true,
  tabsLabel = 'Areas',
  tabsCycleLabel,
  collapsibleSections = false,
  collapsedSections,
  defaultCollapsedSections,
  onCollapsedSectionsChange,
  profile,
  activeKey,
  activeSubKey,
  activeTertiaryKey,
  subNav = 'panel',
  defaultPanelOpen = true,
  panelOpen: controlledPanelOpen,
  onPanelOpenChange,
  panelLocked = false,
  defaultExpanded = false,
  expanded: controlledExpanded,
  onExpandedChange,
  collapsible = true,
  responsive = 'viewport',
  drawerOpen: controlledDrawerOpen,
  defaultDrawerOpen = false,
  onDrawerOpenChange,
  foldForPanel = false,
  keyLabels,
  onProfileMore,
  layout: layoutProp,
  size: sizeProp,
  floating: floatingProp = false,
  fixed = true,
  topSlot,
  persistentTopSlot = false,
  footerSlot,
  drawerTopEntries,
  drawerBottomEntries,
  footerAction,
  footerButton,
  collapsedFooterSlot,
  className = '',
  logo,
  logoText = 'Rift',
  showMobileTrigger = true,
  openLabel = 'Open navigation',
  closeLabel = 'Close navigation',
  expandLabel = 'Expand sidebar',
  collapseLabel = 'Collapse sidebar',
  profileMoreLabel = 'Profile options',
  menuLabel = 'Menu',
  drawerBackLabel = (title) => `Back to ${title}`,
  panelCloseLabel = (title) => `Close ${title}`,
  drawerOverviewLabel = (label) => `${label} overview`,
  loading = false,
  loadingLabel = 'Loading',
  linkComponent,
  ...rest
}, ref) {
  const baseClass = 'ds-app-sidebar';
  const size = useAppShellSize(sizeProp);
  /* Top tabs: the selected tab's sections lead the rail, the shared ones follow. */
  const hasTabs = Boolean(tabs && tabs.length > 0);
  if (tabs && tabs.length > 3) {
    warnOnce('AppSidebar: `tabs` takes two or three tabs; more will not fit the rail.');
  }
  const [internalTab, setInternalTab] = useState(defaultTab);
  const tabKey = controlledTab ?? internalTab;
  const activeTab = hasTabs ? (tabs!.find((t) => t.key === tabKey) ?? tabs![0]) : undefined;
  const sections = activeTab ? [...activeTab.sections, ...sectionsProp] : sectionsProp;
  const tabIndex = activeTab ? tabs!.indexOf(activeTab) : -1;
  const sectionsRef = useRef<HTMLDivElement | null>(null);
  const captureTabSlide = useTabSlide(sectionsRef, activeTab?.key);
  const tabsStripRef = useRef<HTMLDivElement | null>(null);
  useTabFit(tabsStripRef, showTabIcon, `${tabs?.map((t) => t.label).join('\u0000')}|${activeTab?.key}|${size}`);
  const selectTab = (key: string) => {
    if (!tabs || key === activeTab?.key) return;
    const next = tabs.findIndex((t) => t.key === key);
    captureTabSlide(next > tabIndex ? 1 : -1);
    if (controlledTab === undefined) setInternalTab(key);
    onTabChange?.(key, { direction: next > tabIndex ? 'forward' : 'back' });
  };
  // The deprecated boolean still floats the rail when no layout is given.
  const layout: AppSidebarLayout = layoutProp ?? (floatingProp ? 'floating' : 'inset');
  const floating = layout === 'floating';
  const contained = !fixed;
  const Link = useLinkComponent(linkComponent);
  // A gap between groups always carries a heading naming the group, in
  // the rail and in the phone drawer alike. The first section may lead
  // unnamed (a chat's New chat row), and a section with content names its
  // own groups.
  if (sections.length > 1 && sections.some((section, index) => index > 0 && !section.category && !section.content)) {
    warnOnce('AppSidebar: with more than one section, give each after the first a `category`, so every group the gaps set apart is named.');
  }
  const sized = responsive !== 'viewport';
  if (sized && fixed) {
    warnOnce('AppSidebar: `responsive` other than "viewport" needs `fixed={false}`: the drawer form covers the rail\'s parent.');
  }

  /* The avatar rows' inks, spread across the whole sidebar so neighbours
     differ in colour as well as shape. */
  const avatarSeed = (item: AppSidebarItem) =>
    typeof item.pixelAvatar === 'string' ? item.pixelAvatar : item.label;
  const avatarItems = sections.flatMap((section) =>
    section.items.filter((item) => item.pixelAvatar),
  );
  const avatarInks = new Map<string, PixelInk>();
  distinctPixelInks(avatarItems.map(avatarSeed)).forEach((ink, index) => {
    avatarInks.set(avatarItems[index].key, ink);
  });

  /* Expand / collapse */
  const [internalExpanded, setInternalExpanded] = useState(defaultExpanded);
  // A rail the reader cannot collapse is always expanded.
  const isExpanded = collapsible ? (controlledExpanded ?? internalExpanded) : true;
  const onExpandedChangeRef = useRef(onExpandedChange);
  useEffect(() => {
    onExpandedChangeRef.current = onExpandedChange;
  }, [onExpandedChange]);

  const toggleExpanded = useCallback(() => {
    const next = !isExpanded;
    setInternalExpanded(next);
    onExpandedChange?.(next);
  }, [isExpanded, onExpandedChange]);

  /* Tablet band (769-959px): the expanded rail is a third of the
     viewport, so entering the band folds it to the icon rail once —
     through the same path a click takes, so controlled hosts hear it.
     Deliberately entry-only: the visitor can re-expand by hand. A rail
     sized by its container or its host folds by that room instead (the
     container measure below), never by the window. */
  useEffect(() => {
    if (responsive !== 'viewport') return;
    const band = window.matchMedia(`${mediaAbove(BREAKPOINT_MOBILE_PX)} and ${mediaBelow(BREAKPOINT_TABLET_PX)}`);
    const onChange = () => {
      if (band.matches) {
        setInternalExpanded(false);
        onExpandedChangeRef.current?.(false);
      }
    };
    onChange();
    band.addEventListener('change', onChange);
    return () => band.removeEventListener('change', onChange);
  }, [responsive]);

  /* Mobile drawer: below the breakpoint the rail is hidden and the
     trigger opens it as a modal overlay, on the shared behavior layer
     like every other overlay (dismissal stack, focus trap, scroll
     lock). The trigger is CSS-gated to the mobile media query, so the
     overlay can only ever activate there; crossing back up while open
     closes it, or the scroll lock would outlive the drawer. */
  const [internalDrawerOpen, setInternalDrawerOpen] = useState(defaultDrawerOpen);
  const drawerOpenState = controlledDrawerOpen ?? internalDrawerOpen;
  const onDrawerOpenChangeRef = useRef(onDrawerOpenChange);
  useEffect(() => {
    onDrawerOpenChangeRef.current = onDrawerOpenChange;
  }, [onDrawerOpenChange]);
  /* Every open and close goes through here, so a controlled host hears
     the drawer's own closes too. */
  const setMobileOpen = useCallback(
    (next: boolean) => {
      setInternalDrawerOpen(next);
      if (next !== drawerOpenState) onDrawerOpenChange?.(next);
    },
    [drawerOpenState, onDrawerOpenChange],
  );

  /* The rail's form. By the window, CSS decides (the media blocks), so the
     first paint never flashes the wrong one. By the container, the parent's
     width is measured against the same breakpoints, and entering the
     tablet band folds the rail once, as the window does. By the host, it
     says. */
  const [containerForm, setContainerForm] = useState<'rail' | 'drawer'>('rail');
  const form: 'rail' | 'drawer' | null =
    responsive === 'rail' ? 'rail' : responsive === 'drawer' ? 'drawer' : responsive === 'container' ? containerForm : null;
  // The rail form has no drawer to show, so an open one waits unseen.
  const mobileOpen = drawerOpenState && form !== 'rail';
  /* The toggle's one name, spoken and shown: closing the drawer on a phone,
     otherwise collapsing or expanding the rail. */
  const toggleLabel = mobileOpen ? closeLabel : isExpanded ? collapseLabel : expandLabel;
  /* The rail's own controls, registered for an app's assistant and an agent (behaviors/AppControls.tsx): its toggle's two jobs, as the toggle sets them. */
  useAppControl(
    collapsible
      ? {
          id: 'rail.expanded',
          label: 'Side rail',
          does: 'Expands the side rail to its labels, or collapses it to icons, on a wide screen.',
          values: ['expanded', 'collapsed'],
          value: isExpanded ? 'expanded' : 'collapsed',
          set: (next) => {
            const expanded = next === 'expanded';
            setInternalExpanded(expanded);
            if (expanded !== isExpanded) onExpandedChange?.(expanded);
          },
        }
      : null,
  );
  useAppControl({
    id: 'rail.drawer',
    label: 'Side rail drawer',
    does: 'Opens or closes the side rail as a drawer, on a narrow screen.',
    values: ['open', 'closed'],
    value: drawerOpenState ? 'open' : 'closed',
    set: (next) => setMobileOpen(next === 'open'),
  });
  const drawerRef = useRef<HTMLElement | null>(null);
  /* The top block, under the brand row, scrolls when the rows outgrow the rail (a long nav, or a
     roomier theme's taller rows), and fades out at whichever end has more
     past it, so the last row meets a fade rather than a hard cut against
     the profile. The edges are written straight to the DOM, so a scroll
     re-renders nothing (SideNav's scrollable rule). */
  const topRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const top = topRef.current;
    if (!top) return;
    const edges = () => {
      const max = top.scrollHeight - top.clientHeight;
      top.toggleAttribute('data-fade-start', top.scrollTop > 1);
      top.toggleAttribute('data-fade-end', top.scrollTop < max - 1);
    };
    /* The scrollbar stays out of sight until the rail scrolls (SideNav's
       rule): a scroll marks it, and the mark clears once it settles. */
    let settle: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      edges();
      top.setAttribute('data-scrolling', '');
      clearTimeout(settle);
      settle = setTimeout(() => top.removeAttribute('data-scrolling'), MOTION_SCROLL_SETTLE_MS);
    };
    edges();
    top.addEventListener('scroll', onScroll, { passive: true });
    const resize = new ResizeObserver(edges);
    resize.observe(top);
    for (const child of Array.from(top.children)) resize.observe(child);
    return () => {
      top.removeEventListener('scroll', onScroll);
      clearTimeout(settle);
      resize.disconnect();
    };
  }, []);
  /** Keep the internal ref (focus trap, drill focus) while honouring a forwarded one. */
  const setDrawerRef = (node: HTMLElement | null) => {
    drawerRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };
  const generatedDrawerId = useId();
  // The trigger's aria-controls points here, so a consumer id must replace
  // the generated one rather than be overwritten by it.
  const drawerId = rest.id ?? generatedDrawerId;
  const closeMobile = useCallback(() => setMobileOpen(false), [setMobileOpen]);
  const layer = useLayer({ open: mobileOpen, onDismiss: closeMobile });
  useFocusScope(drawerRef, { active: mobileOpen });
  // A drawer over its parent leaves the page free to scroll.
  useScrollLock(mobileOpen && !sized);
  useEffect(() => {
    if (responsive !== 'container') return;
    const parent = drawerRef.current?.parentElement;
    if (!parent) return;
    let band = false;
    const measure = () => {
      const width = parent.clientWidth;
      const next = width <= BREAKPOINT_MOBILE_PX ? 'drawer' : 'rail';
      setContainerForm(next);
      /* Growing back into the rail form closes the drawer, and says so. */
      if (next === 'rail') {
        setInternalDrawerOpen((open) => {
          if (open) onDrawerOpenChangeRef.current?.(false);
          return false;
        });
      }
      const inBand = width > BREAKPOINT_MOBILE_PX && width < BREAKPOINT_TABLET_PX;
      if (inBand && !band) {
        setInternalExpanded(false);
        onExpandedChangeRef.current?.(false);
      }
      band = inBand;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(parent);
    return () => observer.disconnect();
  }, [responsive]);
  useEffect(() => {
    if (!mobileOpen || sized) return;
    const query = window.matchMedia(mediaAbove(BREAKPOINT_MOBILE_PX));
    const onChange = () => {
      if (query.matches) setMobileOpen(false);
    };
    onChange();
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, [mobileOpen, sized, setMobileOpen]);

  /* Accordion open keys. The accordion holding the current page starts
     open, so a three-level path is visible from the first render. */
  const [openKeys, setOpenKeys] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    if (subNav !== 'panel' && (activeSubKey || activeTertiaryKey)) {
      for (const section of sections) {
        for (const item of section.items) {
          const holdsActive = item.children?.some(
            (sub) =>
              sub.key === activeSubKey ||
              sub.children?.some((leaf) => leaf.key === activeTertiaryKey),
          );
          if (holdsActive) initial.add(item.key);
        }
      }
    }
    return initial;
  });

  const toggleAccordion = useCallback((key: string) => {
    setOpenKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }, [setOpenKeys]);

  /* ---- Side panel (the level below the accordion, or the whole
     second level when subNav is 'panel') ----
     The panel's source is the row whose children it lists: a sub-item in
     accordion mode, a top-level item in panel mode. It starts on the row
     holding the current page, and a click on any row with children moves
     it there. */
  const isPanelMode = subNav === 'panel';
  /* The row holding the current page, whose children the panel lists. */
  const sourceForPage = (): string | undefined => {
    for (const section of sections) {
      for (const item of section.items) {
        if (isPanelMode) {
          if (
            item.children?.length &&
            (item.key === activeKey || item.children.some((c) => c.key === activeSubKey))
          ) {
            return item.key;
          }
        } else {
          for (const sub of item.children ?? []) {
            if (
              sub.children?.length &&
              (sub.key === activeSubKey || sub.children.some((c) => c.key === activeTertiaryKey))
            ) {
              return sub.key;
            }
          }
        }
      }
    }
    return undefined;
  };
  const [chosenSourceKey, setPanelSourceKey] = useState<string | undefined>(sourceForPage);
  /* Locked, the panel follows the page: its source is the row holding it, unless
     another row (a setting's choices, say) has been laid over it. The overlay
     belongs to the page it was opened on, so moving to another page drops it. */
  const pageSourceKey = panelLocked ? sourceForPage() : undefined;
  const pagePosition = `${activeKey ?? ''}|${activeSubKey ?? ''}|${activeTertiaryKey ?? ''}`;
  const [lockedOverlay, setLockedOverlay] = useState<{ key: string; page: string } | null>(null);
  const overlayKey = lockedOverlay && lockedOverlay.page === pagePosition ? lockedOverlay.key : undefined;
  const panelSourceKey = panelLocked ? (overlayKey ?? pageSourceKey) : chosenSourceKey;

  /* Resolve the source to what the panel shows. Accordion mode passes the
     sub-item's children without their own children: three levels is the
     cap, so a fourth never renders. */
  let panelSource: { label: string; parentLabel?: string; items: SubNavPanelItem[] } | undefined;
  for (const section of sections) {
    for (const item of section.items) {
      if (isPanelMode && item.key === panelSourceKey && item.children?.length) {
        panelSource = { label: item.label, items: item.children };
      }
      if (!isPanelMode) {
        for (const sub of item.children ?? []) {
          if (sub.key === panelSourceKey && sub.children?.length) {
            panelSource = {
              label: sub.label,
              parentLabel: item.label,
              items: sub.children.map(({ children: _deeper, ...leaf }) => leaf),
            };
          }
        }
      }
    }
  }

  const [internalPanelOpen, setInternalPanelOpen] = useState(defaultPanelOpen);
  const isPanelOpen = panelLocked ? true : (controlledPanelOpen ?? internalPanelOpen);
  const setPanelOpen = useCallback(
    (next: boolean) => {
      setInternalPanelOpen(next);
      if (next !== isPanelOpen) onPanelOpenChange?.(next);
    },
    [isPanelOpen, onPanelOpenChange],
  );
  const panelVisible = Boolean(panelSource) && isPanelOpen;
  const panelId = useId();
  /* Whether a panel that mounts from here on arrives during the visit rather
     than with the page: once the panel has been absent, its next mount does,
     and opens on the page's glide like any other (a locked panel moving in
     as the reader goes from a page without one to a page with one). One that
     is there on the first render is the page's own and takes no entrance.
     Worked out during render, so the class is on the panel's first frame. */
  const panelMounted = Boolean(panelSource) && !mobileOpen && !loading;
  const [panelArrives, setPanelArrives] = useState(false);
  if (!panelMounted && !panelArrives) setPanelArrives(true);

  /* In a narrow host the expanded rail and the side panel together would
     leave the column beside them too little room, so opening the panel
     folds the rail to its icon form (through the same path a click takes).
     Room is the parent's width against the expanded rail, the panel and
     a readable column. */
  useEffect(() => {
    if (!foldForPanel || !panelVisible || !isExpanded || mobileOpen) return;
    const parent = drawerRef.current?.parentElement;
    if (!parent) return;
    if (parent.clientWidth < (size === 'compact' ? FOLD_FOR_PANEL_ROOM_COMPACT : FOLD_FOR_PANEL_ROOM)) {
      setInternalExpanded(false);
      onExpandedChangeRef.current?.(false);
    }
  }, [foldForPanel, panelVisible, isExpanded, mobileOpen, size]);

  /* The phone drawer draws its own levels (a DrillMenu, below), so opening
     it only flips the flag. */
  const openMobile = useCallback(() => setMobileOpen(true), [setMobileOpen]);

  /** A row with children that feeds the panel was pressed; `ofPages` when its children are pages (links), not choices. */
  const selectPanelSource = useCallback(
    (key: string, ofPages = false) => {
      /* Locked, the page's own row never closes its panel; any other row is laid over it, and pressed again, gives the page's back. */
      if (panelLocked) {
        /* A row of pages is navigation: the host routes from its onClick and the panel follows the page, so it is never laid over. Only a row of choices (a setting) is. */
        setLockedOverlay(ofPages || key === pageSourceKey || key === overlayKey ? null : { key, page: pagePosition });
        return;
      }
      if (key === panelSourceKey && isPanelOpen) {
        setPanelOpen(false);
      } else {
        setPanelSourceKey(key);
        setPanelOpen(true);
      }
    },
    [panelSourceKey, isPanelOpen, setPanelOpen, panelLocked, pageSourceKey, overlayKey, pagePosition, setLockedOverlay, setPanelSourceKey],
  );

  /* Collapsed, the whole rail is an expand target (ThreadPanel's rule): a
     click on its dead space opens it, while the rows, the logo, the slots'
     controls and an open menu inside the rail keep their own jobs. Only
     attached while it can fire, so the host's own handler runs alone the
     rest of the time. */
  /* The phone drawer is a DrillMenu: the sections as its first level, a
     row with children drilling into them (both subNav modes), a sub-item
     with children one level further, the panel's groups as headed
     sections, and the host's drawer entries before and after. A row with
     an href is a link; one without is an action that closes the drawer
     once its onClick has run, since in an app a row is a destination. It
     opens on the level that holds the current page. */
  const drawerClicks = new Map<string, (() => void) | undefined>();
  const sectionContent = (section: AppSidebarSection, context: AppSidebarSectionContext) =>
    typeof section.content === 'function' ? section.content(context) : section.content;
  const subEntries = (subs: AppSidebarSubItem[], deeper: boolean): DrillMenuEntry[] => {
    const entries: DrillMenuEntry[] = [];
    for (const sub of subs) {
      const row = subRow(sub, deeper);
      const last = entries[entries.length - 1];
      if (sub.group) {
        if (last && 'type' in last && last.label === sub.group) last.items.push(row);
        else entries.push({ type: 'section', id: `group-${sub.group}`, label: sub.group, items: [row] });
      } else entries.push(row);
    }
    return entries;
  };
  const subRow = (sub: AppSidebarSubItem, deeper: boolean): DrillMenuItem => {
    drawerClicks.set(sub.key, sub.onClick);
    return {
      id: sub.key,
      label: sub.label,
      badge: sub.badge,
      description: sub.description,
      icon: sub.icon,
      current: sub.key === activeSubKey || sub.key === activeTertiaryKey || undefined,
      ...(deeper && sub.children?.length
        ? { items: subEntries(sub.children, false) }
        : sub.href
          ? { href: sub.href }
          : sub.selected !== undefined
            ? // A choice: it applies where it is, and the drawer stays on its level.
              { selected: sub.selected, onClick: () => sub.onClick?.() }
            : { onClick: () => { sub.onClick?.(); closeMobile(); } }),
    };
  };
  const itemRow = (item: AppSidebarItem): DrillMenuItem => {
    drawerClicks.set(item.key, item.onClick);
    return {
      id: item.key,
      label: item.label,
      badge: item.badge,
      icon: item.pixelAvatar ? (
        <span className={`${baseClass}__drawer-avatar`}>
          <PixelAvatar name={avatarSeed(item)} ink={avatarInks.get(item.key)} size={size === 'compact' ? 'sm' : 'md'} />
        </span>
      ) : item.avatar ? (
        <span className={`${baseClass}__drawer-avatar ${baseClass}__person`}>{item.avatar}</span>
      ) : item.accent && typeof item.icon === 'string' ? (
        <Icon name={item.icon} tile inline accent={item.accent} className={`${baseClass}__tile`} />
      ) : (
        item.icon
      ),
      value: item.value,
      disabled: item.disabled,
      current: item.key === activeKey || undefined,
      ...(item.children?.length
        ? { items: subEntries(item.children, true) }
        : item.href
          ? { href: item.href }
          : { onClick: () => { item.onClick?.(); closeMobile(); } }),
    };
  };
  const drawerStack: DrillMenuEntry[] = mobileOpen
    ? [
        ...(drawerTopEntries ?? []),
        ...sections.map((section, si) => ({
          type: 'section' as const,
          id: `section-${si}`,
          label: section.category,
          items: [
            ...section.items.map(itemRow),
            // The heading's action, as a row after the section's own.
            ...(section.action
              ? [{
                  id: `section-${si}-action`,
                  label: section.action.label,
                  icon: section.action.icon ?? 'add',
                  onClick: section.action.onClick,
                }]
              : []),
          ],
          content: sectionContent(section, { expanded: true, drawer: true, closeDrawer: closeMobile }),
        })),
        ...(drawerBottomEntries ?? []),
      ]
    : [];
  let drawerPath: string[] = [];
  for (const section of sections) {
    for (const item of section.items) {
      for (const sub of item.children ?? []) {
        if (sub.key === activeSubKey) drawerPath = [item.key];
        if (sub.children?.some((leaf) => leaf.key === activeTertiaryKey))
          drawerPath = sub.children.length && !isPanelMode ? [item.key, sub.key] : [item.key];
      }
    }
  }

  const showExpanded = isExpanded || mobileOpen;
  /* Sections fold only where their headings show: the expanded rail. */
  const sectionsId = useId();
  const { isFolded, toggle: toggleSection } = useFoldedSections({
    collapsed: collapsedSections,
    defaultCollapsed: defaultCollapsedSections,
    onChange: onCollapsedSectionsChange,
  });
  const foldsSections = collapsibleSections && isExpanded && !mobileOpen;
  const expandOnClick = !showExpanded && collapsible
    ? (event: React.MouseEvent<HTMLElement>) => {
        rest.onClick?.(event);
        if (event.defaultPrevented) return;
        // A portalled overlay's press bubbles here through React without being
        // inside the rail, and a control only counts when it is inside it too:
        // a tabindex on the rail or an ancestor must not stop every click.
        const rail = event.currentTarget;
        const target = event.target as Element;
        if (!rail.contains(target)) return;
        const control = target.closest('button, a, input, select, textarea, label, [tabindex], [role="button"], [role="menu"], [role="listbox"], [role="dialog"], [role="alertdialog"]');
        if (control && control !== rail && rail.contains(control)) return;
        toggleExpanded();
      }
    : undefined;

  const classes = [
    baseClass,
    // The drawer always shows the expanded layout: an icon rail inside
    // a modal overlay would be all cost and no labels.
    isExpanded || mobileOpen ? `${baseClass}--expanded` : '',
    collapsibleSections ? `${baseClass}--collapsible-sections` : '',
    floating ? `${baseClass}--floating` : '',
    layout === 'inset' ? `${baseClass}--inset` : '',
    contained ? `${baseClass}--contained` : '',
    sized ? `${baseClass}--sized` : '',
    form ? `${baseClass}--${form}-form` : '',
    mobileOpen ? `${baseClass}--mobile-open` : '',
    isPanelMode ? `${baseClass}--panel-mode` : '',
    hasTabs ? `${baseClass}--tabbed` : '',
    size !== 'default' ? `${baseClass}--${size}` : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      {showMobileTrigger && (
        <button
          type="button"
          className={[
            `${baseClass}__mobile-trigger`,
            contained ? `${baseClass}__mobile-trigger--contained` : '',
            sized ? `${baseClass}__mobile-trigger--sized` : '',
            form === 'drawer' ? `${baseClass}__mobile-trigger--drawer-form` : '',
          ]
            .filter(Boolean)
            .join(' ')}
          aria-label={openLabel}
          aria-expanded={mobileOpen}
          aria-controls={drawerId}
          onClick={openMobile}
        >
          <span className="material-symbols-rounded" aria-hidden="true">
            menu
          </span>
        </button>
      )}
      {mobileOpen && (
        <div className={`${baseClass}__scrim${contained ? ` ${baseClass}__scrim--contained` : ''}${sized ? ` ${baseClass}__scrim--sized` : ''}`} onClick={() => layer.ownsPress() && closeMobile()} aria-hidden="true" />
      )}
    <nav
      aria-label="App navigation"
      {...rest}
      ref={setDrawerRef}
      id={drawerId}
      className={classes}
      // The shell band's size (src/behaviors/shell.css): a compact rail's
      // logo row sits in the shorter band.
      data-ds-shell-size={size === 'compact' ? 'compact' : undefined}
      aria-busy={loading || undefined}
      onClick={expandOnClick ?? rest.onClick}
      onKeyDown={(event) => {
        rest.onKeyDown?.(event);
        /* While the drawer is open, Escape goes to the layer stack here,
           before it can bubble to a host that closes on Escape (a docked
           chat panel): the topmost layer (a tooltip over the drawer, or the
           drawer) is dismissed and the key marked handled. */
        if (mobileOpen && !event.defaultPrevented) {
          handleLayerEscape(event.nativeEvent);
          /* React's event keeps its own flag, which a host's onKeyDown
             reads: mark it handled there too. */
          if (event.nativeEvent.defaultPrevented) event.preventDefault();
        }
      }}
    >
      {/* The brand row stands outside the scroller, so the logo and the
          collapse toggle stay put while the rows scroll. */}
      <div className={`${baseClass}__logo`}>
        <div
          className={`${baseClass}__logo-inner`}
          onClick={!isExpanded && collapsible ? toggleExpanded : undefined}
          role={!isExpanded ? 'button' : undefined}
          tabIndex={!isExpanded ? 0 : undefined}
          aria-label={!isExpanded ? expandLabel : undefined}
          onKeyDown={!isExpanded ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleExpanded(); } } : undefined}
          style={!isExpanded ? { cursor: 'pointer' } : undefined}
        >
          <span className={`${baseClass}__logo-icon`}>
            {logo || <DefaultLogo />}
          </span>
          <span className={`${baseClass}__logo-text`}>{logoText}</span>
        </div>
        {/* In the mobile drawer the rail has nothing to collapse to, so
            the same button becomes the drawer's close control. Driven by
            `mobileOpen` rather than a media query: the flag can only be
            true below the breakpoint, so the two never disagree. */}
        {/* The tooltip names the control as ThreadPanel's toggle does, so
            every rail's collapse reads the same; it opens toward the
            rail's interior, where there is room for it. */}
        {(collapsible || mobileOpen) && (
        <Tooltip content={toggleLabel} position="start" className={`${baseClass}__toggle-tip`}>
          <button
            className={`${baseClass}__toggle`}
            onClick={mobileOpen ? closeMobile : toggleExpanded}
            aria-label={toggleLabel}
            // In the rail the toggle has no width and the logo is the way
            // back out, so it leaves the tab order with its box rather
            // than taking a press of Tab that shows nothing.
            tabIndex={isExpanded || mobileOpen ? undefined : -1}
            aria-hidden={isExpanded || mobileOpen ? undefined : true}
          >
            <span className="material-symbols-rounded ds-mirror-rtl" aria-hidden="true">
              {mobileOpen ? 'close' : isExpanded ? 'left_panel_close' : 'left_panel_open'}
            </span>
          </button>
        </Tooltip>
        )}
      </div>

      {/* ---- TOP ---- */}
      <div ref={topRef} className={`${baseClass}__top`}>
        {/* The top tabs. Expanded (and in the drawer), a strip of the tabs
            with the selected one's icon; collapsed, one circle on the rail's
            axis that steps through them. The two forms share one cell and
            crossfade with the rail, as the footer's do. */}
        {hasTabs && activeTab && (
          <div className={`${baseClass}__tabs`}>
            <div ref={tabsStripRef} className={`${baseClass}__tabs-strip`} inert={!showExpanded}>
              <SegmentedControl
                // The strip takes the rail's density, as every control in it does.
                size={size === 'compact' ? 'compact' : 'default'}
                fullWidth
                aria-label={tabsLabel}
                value={activeTab.key}
                onValueChange={selectTab}
                segments={tabs!.map((t) => ({
                  value: t.key,
                  label: t.label,
                  icon: showTabIcon && t.key === activeTab.key ? t.icon : undefined,
                }))}
              />
            </div>
            <div className={`${baseClass}__tabs-strip ${baseClass}__tabs-strip--collapsed`} inert={showExpanded}>
              <SegmentedControl
                size={size === 'compact' ? 'compact' : 'default'}
                cycle
                aria-label={tabsLabel}
                cycleLabel={tabsCycleLabel}
                value={activeTab.key}
                onValueChange={selectTab}
                segments={tabs!.map((t) => ({ value: t.key, label: t.label, icon: t.icon }))}
              />
            </div>
          </div>
        )}

        {/* Consumer slot under the logo row; hidden while collapsed, it is
            inert, unless it persists and draws its own collapsed form */}
        {topSlot && !(mobileOpen && drawerTopEntries) && (
          <div
            className={[
              `${baseClass}__top-slot`,
              persistentTopSlot ? `${baseClass}__top-slot--persistent` : '',
            ]
              .filter(Boolean)
              .join(' ')}
            data-expanded={showExpanded}
            inert={!showExpanded && !persistentTopSlot}
          >
            {topSlot}
          </div>
        )}

        {/* The phone drawer: every level as a DrillMenu */}
        {mobileOpen ? (
          <DrillMenu
            // A new tab is a new menu: it opens at its top level.
            key={activeTab?.key}
            className={`${baseClass}__drawer-stack`}
            items={drawerStack}
            defaultPath={drawerPath}
            rootLabel={menuLabel}
            backLabel={drawerBackLabel}
            overviewLabel={drawerOverviewLabel}
            navLabel={menuLabel}
            linkComponent={Link}
            onNavigate={(item) => {
              if (item.id) drawerClicks.get(item.id)?.();
              closeMobile();
            }}
          />
        ) : (
        <div ref={sectionsRef} className={`${baseClass}__sections`}>
        {loading ? (
          /* Placeholders in the rows' own boxes (the row, its seat, its
             label), so every size and state rule that places a row places
             its placeholder. One carries the loading name; the rest are
             decoration. */
          (sections.length > 0 ? sections : SKELETON_SECTIONS).map((section, si) => (
            <div key={si} className={`${baseClass}__nav ${baseClass}__nav--skeleton`}>
              {section.category && (
                <div className={`${baseClass}__heading`}>
                  <div className={`${baseClass}__category`}>
                    <Skeleton className={`${baseClass}__skeleton-heading`} aria-hidden />
                  </div>
                </div>
              )}
              <div className={`${baseClass}__section-panel ${baseClass}__section-panel--open`}>
                <div className={`${baseClass}__section-rows`}>
                  {(section.items.length > 0 ? section.items : SKELETON_SECTIONS[0].items).map((_, ri) => (
                    <span key={ri} className={`${baseClass}__btn ${baseClass}__btn--skeleton`}>
                      <span className={`${baseClass}__btn-left`}>
                        <span className={`${baseClass}__btn-seat`}>
                          <Skeleton
                            variant="circular"
                            className={`${baseClass}__btn-icon ${baseClass}__skeleton-icon`}
                            {...(si === 0 && ri === 0 ? { loadingLabel } : { 'aria-hidden': true })}
                          />
                        </span>
                        <span className={`${baseClass}__btn-label`}>
                          <Skeleton className={`${baseClass}__skeleton-label`} aria-hidden />
                        </span>
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))
        ) : sections.map((section, si) => {
          /* The fold state's key: the section's id, else its heading. */
          const foldKey = section.id ?? section.category;
          return (
          <div key={si} className={`${baseClass}__nav${section.content && section.items.length === 0 ? ` ${baseClass}__nav--content-only` : ''}${section.placement === 'end' ? ` ${baseClass}__nav--end` : ''}`}>
            {(section.category || section.action) && (
            <div className={`${baseClass}__heading`}>
            {section.category && (
              <div className={`${baseClass}__category`} id={`${sectionsId}-heading-${si}`}>
                {section.category}
              </div>
            )}
            {/* The fold is the chevron alone, named by the heading, so the
                heading keeps its seat on the icon line and only the chevron
                answers the pointer. */}
            {section.category && foldsSections && foldKey && (
              <button
                type="button"
                className={`${baseClass}__fold`}
                aria-expanded={!isFolded(foldKey)}
                aria-controls={`${sectionsId}-section-${si}`}
                aria-labelledby={`${sectionsId}-heading-${si}`}
                onClick={() => toggleSection(foldKey)}
              >
                <span className={`${baseClass}__fold-chevron material-symbols-rounded`} aria-hidden="true">
                  expand_more
                </span>
              </button>
            )}
            {section.action && (
              <button
                type="button"
                className={`${baseClass}__section-action`}
                aria-label={section.action.label}
                onClick={section.action.onClick}
                inert={!isExpanded}
              >
                <span className="material-symbols-rounded" aria-hidden="true">
                  {section.action.icon ?? 'add'}
                </span>
              </button>
            )}
            </div>
            )}

            {/* The section's rows, in a panel that glides shut when the
                heading folds it (SideNav's grid-rows fold). Without
                `collapsibleSections`, or while the headings are hidden (the
                collapsed rail), it stays open and adds nothing. */}
            <div
              id={`${sectionsId}-section-${si}`}
              className={`${baseClass}__section-panel ${
                section.category && foldsSections && foldKey && isFolded(foldKey) ? '' : `${baseClass}__section-panel--open`
              }`}
              inert={Boolean(section.category && foldsSections && foldKey && isFolded(foldKey))}
            >
            <div className={`${baseClass}__section-rows`}>
            {section.items.map((item) => {
              const hasChildren = item.children && item.children.length > 0;
              const isOpen = openKeys.has(item.key);
              /* Panel mode: the row feeding a visible panel takes a quieter
                 open fill, so the rail shows which section is open, while
                 the current page keeps the selection: opening a panel
                 (a setting's choices, a section's pages) has not moved the
                 reader anywhere yet. */
              /* A menu row opens its children as a dropdown, never the panel or an accordion. */
              const asMenu = Boolean(item.subNav === 'menu' && hasChildren);
              const feedsPanel = isPanelMode && hasChildren && !asMenu;
              const isSource = feedsPanel && item.key === panelSourceKey;
              /* The current page is one of this row's children (or theirs).
                 Then only that row is the current page: this one carries no
                 aria-current, and while the child shows below it (the rail
                 expanded, the accordion open) it drops its fill too, so one
                 row reads as current. Collapsed or closed, the parent is the
                 only sign of where the reader is, so it keeps the fill. */
              const childCurrent = Boolean(
                hasChildren &&
                  item.children!.some(
                    (sub) =>
                      sub.key === activeSubKey ||
                      sub.children?.some((leaf) => leaf.key === activeTertiaryKey),
                  ),
              );
              const childShows = childCurrent && !isPanelMode && (isExpanded || mobileOpen) && isOpen;
              const isActive = activeKey === item.key && !childShows;
              const isPanelOpenRow = isSource && panelVisible && !isActive;

              /* A row with an href is a real link. A leaf only navigates; a
                 row with children navigates to its own page and opens its
                 children too (the panel, or the accordion), never closing
                 them, since a link's job is to go somewhere. A row with
                 children and no href stays a button that toggles them. */
              const isLink = Boolean(item.href);
              const openChildren = () => {
                if (!hasChildren) return;
                if (feedsPanel) {
                  if (panelLocked) {
                    selectPanelSource(item.key, true);
                  } else {
                    setPanelSourceKey(item.key);
                    setPanelOpen(true);
                  }
                } else if (!isExpanded && !mobileOpen) {
                  toggleExpanded();
                  setOpenKeys((prev) => new Set(prev).add(item.key));
                } else {
                  setOpenKeys((prev) => new Set(prev).add(item.key));
                }
              };
              const expandedState = feedsPanel
                ? mobileOpen
                  ? undefined
                  : isSource && panelVisible
                : hasChildren
                  ? isOpen
                  : undefined;

              const itemClasses = [
                `${baseClass}__btn`,
                isActive ? `${baseClass}__btn--active` : '',
                isPanelOpenRow ? `${baseClass}__btn--open` : '',
              ]
                .filter(Boolean)
                .join(' ');

              const itemContent = (
                <>
                  <span className={`${baseClass}__btn-left`}>
                    {/* The icon's seat anchors the collapsed rail's copy of
                        the count to the icon's corner, presentational like
                        the caption: the trailing pill stays the one that is
                        read, and the two crossfade with the rail. */}
                    <span className={`${baseClass}__btn-seat`}>
                      {item.pixelAvatar ? (
                        <span className={`${baseClass}__btn-icon ${baseClass}__btn-icon--avatar`}>
                          <PixelAvatar name={avatarSeed(item)} ink={avatarInks.get(item.key)} size={size === 'compact' ? 'sm' : 'md'} />
                        </span>
                      ) : item.avatar ? (
                        <span className={`${baseClass}__btn-icon ${baseClass}__btn-icon--node ${baseClass}__person`} aria-hidden="true">
                          {item.avatar}
                        </span>
                      ) : item.accent && typeof item.icon === 'string' ? (
                        <Icon
                          name={item.icon}
                          tile
                          inline
                          accent={item.accent}
                          className={`${baseClass}__btn-icon ${baseClass}__tile`}
                        />
                      ) : (
                        <span
                          className={`${baseClass}__btn-icon${typeof item.icon === 'string' ? ` material-symbols-rounded ${mirrorClass(item.icon)}` : ` ${baseClass}__btn-icon--node`}`}
                          // A ligature's text is the icon's name, which is not part of the link's.
                          aria-hidden={typeof item.icon === 'string' ? true : undefined}
                        >
                          {item.icon}
                        </span>
                      )}
                      {item.badge !== undefined && isCount(item.badge) && (
                        <span className={`${baseClass}__btn-corner-badge`} aria-hidden="true">
                          {item.badge}
                        </span>
                      )}
                    </span>
                    <span className={`${baseClass}__btn-label`}>{item.label}</span>
                  </span>
                  {/* Panel mode's rail names each destination under its
                      icon. A second, presentational copy of the label, so
                      the inline label can fade in beside the icon while
                      this one fades out beneath it, and neither moves. */}
                  {isPanelMode && (
                    <span className={`${baseClass}__btn-caption`} aria-hidden="true">
                      {item.label}
                    </span>
                  )}
                  {item.badge !== undefined && (
                    <span className={`${baseClass}__btn-badge${isCount(item.badge) ? ` ${baseClass}__btn-badge--count` : ''}`}>
                      {item.badge}
                    </span>
                  )}
                  {item.value && <span className={`${baseClass}__btn-value`}>{item.value}</span>}
                  {item.keys && (
                    <span className={`${baseClass}__btn-keys`} aria-hidden="true">
                      <Kbd keys={item.keys} keyLabels={keyLabels} size="compact" aria-keyshortcuts={undefined} />
                    </span>
                  )}
                  {/* Accordion rows turn the chevron down when open; a row
                      feeding the panel points it at the panel and holds. */}
                  {asMenu && (
                    <span className={`${baseClass}__btn-chevron material-symbols-rounded`} aria-hidden="true">
                      unfold_more
                    </span>
                  )}
                  {hasChildren && !asMenu && (
                    <span
                      className={[
                        `${baseClass}__btn-chevron material-symbols-rounded ds-mirror-rtl`,
                        isOpen && !isPanelMode ? `${baseClass}__btn-chevron--open` : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      aria-hidden="true"
                    >
                      chevron_right
                    </span>
                  )}
                </>
              );

              return (
                <React.Fragment key={item.key}>
                  {/* Wherever the row shows no label of its own (the
                      collapsed icon rail, and every collapsed compact rail)
                      a tooltip names it, on a short delay so a run down the
                      icons reads each one; elsewhere the stylesheet keeps
                      its panel hidden. Always mounted, so the row keeps its
                      node, and its focus, as the rail opens and closes. */}
                  {item.disabled ? (
                    <Tooltip content={item.label} position="end" showDelay={MOTION_HOVER_QUICK_SHOW_DELAY_MS} className={`${baseClass}__row-tip`}>
                      <button type="button" className={itemClasses} disabled>
                        {itemContent}
                      </button>
                    </Tooltip>
                  ) : asMenu ? (
                    <MenuRow item={item} className={itemClasses} openClassName={`${baseClass}__btn--open`} baseClass={baseClass} beside={!showExpanded}>
                      {itemContent}
                    </MenuRow>
                  ) : (
                  <Tooltip
                    content={item.label}
                    position="end"
                    showDelay={MOTION_HOVER_QUICK_SHOW_DELAY_MS}
                    className={`${baseClass}__row-tip`}
                  >
                  {isLink && item.href ? (
                    <Link
                      className={itemClasses}
                      href={item.href}
                      onClick={() => {
                        openChildren();
                        item.onClick?.();
                      }}
                      aria-current={activeKey === item.key && !childCurrent ? 'page' : undefined}
                      aria-expanded={hasChildren ? expandedState : undefined}
                      aria-controls={hasChildren && feedsPanel && !mobileOpen ? panelId : undefined}
                      data-panel-source={isSource ? 'true' : undefined}
                    >
                      {itemContent}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      className={itemClasses}
                      onClick={() => {
                        if (feedsPanel) {
                          selectPanelSource(item.key, Boolean(item.children?.length && item.children.every((child) => child.href)));
                        } else if (hasChildren) {
                          /* On the collapsed rail the accordion has nowhere
                             to open, so the row expands the rail first. */
                          if (!isExpanded && !mobileOpen) {
                            toggleExpanded();
                            setOpenKeys((prev) => new Set(prev).add(item.key));
                          } else {
                            toggleAccordion(item.key);
                          }
                        }
                        item.onClick?.();
                      }}
                      aria-expanded={expandedState}
                      aria-controls={feedsPanel && !mobileOpen ? panelId : undefined}
                      aria-current={activeKey === item.key && !childCurrent ? 'page' : undefined}
                      data-panel-source={isSource ? 'true' : undefined}
                    >
                      {itemContent}
                    </button>
                  )}
                  </Tooltip>
                  )}

                  {/* Sub-items */}
                  {hasChildren && !isPanelMode && !asMenu && (
                    <div
                      className={[
                        `${baseClass}__sub-items`,
                        isOpen && isExpanded ? `${baseClass}__sub-items--open` : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      // A closed list is collapsed to no height, not removed: inert keeps
                      // its buttons out of the tab order while nobody can see them.
                      inert={!(isOpen && isExpanded) || undefined}
                    >
                      {item.children!.map((sub) => {
                        const subHasChildren = Boolean(sub.children?.length);
                        const subIsSource = subHasChildren && sub.key === panelSourceKey;
                        const subActive = panelVisible && subHasChildren
                          ? subIsSource
                          : activeSubKey === sub.key;
                        const subClasses = [
                          `${baseClass}__sub-btn`,
                          subActive ? `${baseClass}__sub-btn--active` : '',
                        ]
                          .filter(Boolean)
                          .join(' ');
                        const subLabel = (
                          <>
                            <span className={`${baseClass}__sub-label`}>{sub.label}</span>
                            {sub.badge !== undefined && (
                              <span className={`${baseClass}__btn-badge${isCount(sub.badge) ? ` ${baseClass}__btn-badge--count` : ''}`}>
                                {sub.badge}
                              </span>
                            )}
                            {subHasChildren && (
                              <span
                                className={`${baseClass}__sub-chevron material-symbols-rounded ds-mirror-rtl`}
                                aria-hidden="true"
                              >
                                chevron_right
                              </span>
                            )}
                          </>
                        );
                        return (
                          <div key={sub.key} className={`${baseClass}__sub-item`}>
                            <div className={`${baseClass}__sub-line`} />
                            {subHasChildren ? (
                              <button
                                type="button"
                                className={subClasses}
                                onClick={() => {
                                  selectPanelSource(sub.key, Boolean(sub.children?.length && sub.children.every((child) => child.href)));
                                  sub.onClick?.();
                                }}
                                aria-expanded={mobileOpen ? undefined : subIsSource && panelVisible}
                                aria-controls={mobileOpen ? undefined : panelId}
                                aria-current={
                                  activeSubKey === sub.key &&
                                  !sub.children?.some((leaf) => leaf.key === activeTertiaryKey)
                                    ? 'page'
                                    : undefined
                                }
                                data-panel-source={subIsSource ? 'true' : undefined}
                              >
                                {subLabel}
                              </button>
                            ) : sub.href ? (
                              <Link
                                className={subClasses}
                                href={sub.href}
                                onClick={sub.onClick}
                                aria-current={subActive ? 'page' : undefined}
                              >
                                {subLabel}
                              </Link>
                            ) : (
                              <button
                                type="button"
                                className={subClasses}
                                onClick={sub.onClick}
                                aria-current={subActive ? 'page' : undefined}
                              >
                                {subLabel}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </React.Fragment>
              );
            })}
            </div>
            {section.content && (
              /* The section's own content, under its fold. The collapsed
                 rail has no room for it, so it folds away there and leaves
                 the tab order. */
              <div
                className={`${baseClass}__section-content${showExpanded ? ` ${baseClass}__section-content--shown` : ''}`}
                inert={!showExpanded}
              >
                <div className={`${baseClass}__section-content-inner`}>
                  {sectionContent(section, { expanded: isExpanded, drawer: false, closeDrawer: () => {} })}
                </div>
              </div>
            )}
            </div>
          </div>
          );
        })}
        </div>
        )}
      </div>

      {/* ---- BOTTOM — consumer slot + profile ---- */}
      <div className={`${baseClass}__bottom`}>
        {/* The footer's two forms share one cell (SiteHeader's actions /
            condensedActions rule): the expanded slot fades out as the
            collapsed one fades in, and the hidden form is inert, so no
            invisible control stays in the tab order. */}
        {(footerSlot || collapsedFooterSlot) && !(mobileOpen && drawerBottomEntries) && (
          <div className={`${baseClass}__footer`}>
            {footerSlot && (
              <div className={`${baseClass}__footer-slot`} inert={!showExpanded}>
                {footerSlot}
              </div>
            )}
            {collapsedFooterSlot && (
              <div
                className={`${baseClass}__footer-slot ${baseClass}__footer-slot--collapsed`}
                inert={showExpanded}
              >
                {collapsedFooterSlot}
              </div>
            )}
          </div>
        )}
        {profile && loading && (
          <div className={`${baseClass}__profile ${baseClass}__profile--skeleton`}>
            <div className={`${baseClass}__profile-left`}>
              <Skeleton variant="circular" className={`${baseClass}__avatar ${baseClass}__skeleton-avatar`} aria-hidden />
              <div className={`${baseClass}__profile-info`}>
                <Skeleton className={`${baseClass}__skeleton-label`} aria-hidden />
              </div>
            </div>
          </div>
        )}
        {profile && !loading && profile.actions?.length ? (
          /* An account with a menu is the switcher at the top's twin: the
             same component, following the rail's state as the persistent
             top slot's switcher does. */
          <div className={`${baseClass}__profile-switcher`} data-expanded={showExpanded}>
            <EntitySwitcher
              items={[{ id: 'account', name: profile.name, description: profile.email, logo: profile.avatar ? undefined : profile.avatarUrl, icon: profile.avatar }]}
              /* A command leaves the drawer behind, as every row in it does. */
              actions={mobileOpen ? profile.actions.map((action) => ({ ...action, onSelect: () => { action.onSelect?.(); closeMobile(); } })) : profile.actions}
              linkComponent={Link}
              switcherLabel={profileMoreLabel}
            />
          </div>
        ) : null}
        {profile && !loading && !profile.actions?.length && (
        <div className={`${baseClass}__profile`}>
          <div className={`${baseClass}__profile-left`}>
            {/* Avatar owns the fallback ladder: the picture when there is
                one, the person's initials when there is not, and the generic
                glyph when there is neither. The hand-rolled box this replaced
                drew an empty disc for every profile with no avatarUrl. */}
            {profile.avatar ? (
              <span className={`${baseClass}__avatar ${baseClass}__avatar--node`}>{profile.avatar}</span>
            ) : (
              <Avatar
                className={`${baseClass}__avatar`}
                size={size === 'compact' ? 'sm' : 'md'}
                name={profile.name}
                src={profile.avatarUrl}
              />
            )}
            <div className={`${baseClass}__profile-info`}>
              <span className={`${baseClass}__profile-name`}>{profile.name}</span>
              {profile.email && <span className={`${baseClass}__profile-email`}>{profile.email}</span>}
            </div>
          </div>
          {onProfileMore && (
            <button
              className={`${baseClass}__profile-more`}
              onClick={onProfileMore}
              aria-label={profileMoreLabel}
            >
              <span className="material-symbols-rounded" aria-hidden="true">more_horiz</span>
            </button>
          )}
        </div>
        )}
        {footerAction && (
          <div className={`${baseClass}__footer-action`} inert={!showExpanded}>
            {footerAction}
          </div>
        )}
        {footerButton && (
          <div className={`${baseClass}__footer-button`}>
            <div className={`${baseClass}__footer-button-full`} inert={!showExpanded}>
              <Button
                label={footerButton.label}
                iconLeft={footerButton.icon}
                variant="primary"
                size={size === 'compact' ? 'compact' : 'default'}
                href={footerButton.href}
                onClick={footerButton.onClick}
                linkComponent={Link}
              />
            </div>
            <div className={`${baseClass}__footer-button-icon`} inert={showExpanded}>
              <IconButton
                icon={footerButton.icon}
                label={footerButton.label}
                variant="primary"
                size={size === 'compact' ? 'compact' : 'default'}
                href={footerButton.href}
                onClick={footerButton.onClick}
                linkComponent={Link}
                tooltipPosition="end"
              />
            </div>
          </div>
        )}
      </div>
    </nav>
      {/* The side panel, fixed beside the rail. Kept mounted while it has a
          source so it can slide; inert while hidden. CSS keeps it off small
          screens, where the drawer's drill-in shows the same level. */}
      {panelSource && !mobileOpen && !loading && (
        <SubNavPanel
          linkComponent={Link}
          size={size}
          /* Unlocked, each source is a panel of its own; locked, one panel swaps its contents in place, so moving between two groups' pages neither jumps nor replays its entrance. */
          key={panelLocked ? 'locked' : panelSourceKey}
          id={panelId}
          className={[
            `${baseClass}__panel`,
            panelVisible ? `${baseClass}__panel--visible` : '',
            panelLocked ? `${baseClass}__panel--locked` : '',
            panelArrives ? `${baseClass}__panel--arriving` : '',
            isExpanded ? `${baseClass}__panel--beside-expanded` : '',
            isPanelMode ? `${baseClass}__panel--panel-mode` : '',
            floating ? `${baseClass}__panel--floating` : '',
            layout === 'inset' ? `${baseClass}__panel--inset` : '',
            contained ? `${baseClass}__panel--contained` : '',
            sized ? `${baseClass}__panel--sized` : '',
            size !== 'default' ? `${baseClass}__panel--${size}` : '',
          ]
            .filter(Boolean)
            .join(' ')}
          items={panelSource.items}
          title={panelSource.label}
          activeKey={activeTertiaryKey ?? activeSubKey}
          onCollapse={panelLocked ? undefined : () => setPanelOpen(false)}
          /* An overlay on a locked panel is dismissed, not folded away: an X gives the page's panel back. */
          onClose={panelLocked && overlayKey ? () => setLockedOverlay(null) : undefined}
          closeLabel={panelLocked && overlayKey ? panelCloseLabel(panelSource.label) : undefined}
          inert={!panelVisible}
          data-ds-shell-size={size === 'compact' ? 'compact' : undefined}
        />
      )}
    </>
  );
});

AppSidebar.displayName = 'AppSidebar';
