'use client';

import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { MOTION_EXIT_SYNC_MS } from '../../tokens/motion';
import { EmptyState, type EmptyStateProps } from '../EmptyState/EmptyState';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { Tabs } from '../Tabs/Tabs';
import { DropdownMenu, type DropdownMenuEntry } from '../DropdownMenu/DropdownMenu';
import './NotificationCenter.css';
import '../../behaviors/visually-hidden.css';
import '../../fonts/material-symbols.css';
import { Skeleton } from '../Skeleton/Skeleton';
import { useLocale } from '../../behaviors/LocaleProvider';
import { useLinkComponent, type LinkComponent } from '../../behaviors/LinkProvider';

export interface NotificationCenterTab {
  /** Display label */
  label: string;
  /** Unique tab identifier */
  value: string;
  /** Count shown beside the label, e.g. the number of notifications in this filter. */
  count?: number;
  /** Draws the count as the nav's count badge, for notifications that wait on the reader. */
  attention?: boolean;
}

/** Props owned by NotificationItem itself — everything else falls through to the root element. */
type NotificationItemOwnProps = {
  /**
   * One-line headline, e.g. who did what. A title longer than the row is
   * cut with an ellipsis and keeps its full text as the hover tooltip; put
   * the detail in the copy, which wraps in full.
   * Note: this shadows the native `title` tooltip attribute, which NotificationItem does not expose.
   */
  title: string;
  /** When it happened, as already-formatted text like "2m" or "Mon". */
  time?: string;
  /** Marks the notification as not yet read: a dot beside the time, an emphasised title, and the title and copy in the primary text colour. */
  unread?: boolean;
  /** Visually hidden text announcing the unread dot. Defaults to "Unread". */
  unreadLabel?: string;
  /**
   * Leading visual: a Material Symbol name (string), drawn on an icon tile,
   * or a custom element with a ground of its own, such as an Avatar or a
   * logo tile. A mark never stands bare in a row.
   */
  media?: string | React.ReactNode;
  /**
   * Action row under the body: compact Buttons, each with a leading icon, in one of three forms, the
   * primary, the neutral primary (`variant="primary" tone="neutral"`) or
   * the neutral secondary (`variant="secondary" tone="neutral"`).
   */
  actions?: React.ReactNode;
  /**
   * Opens the notification. The title becomes a button whose hit area
   * covers the whole row, so the row hovers and clicks as one; the action
   * row stays clickable on its own. Replaces the native `onSelect`
   * attribute, which fires on text selection inside an input.
   */
  onSelect?: () => void;
  /** Opens the notification at this address instead: the title becomes a link covering the row. */
  href?: string;
  /**
   * Clears this one notification, as the last item of the row's options
   * menu. The row fades and folds shut first, and this fires once it has
   * gone, so the rows under it slide up instead of jumping. With any of `onDismiss`, `onMarkRead`, `onMarkUnread` or
   * `menuItems`, a compact options button takes the place of the time and
   * the unread dot at the row's end while the row is hovered or holds focus,
   * above the row's own click; on a touch screen it always shows, beside
   * them.
   */
  onDismiss?: () => void;
  /** The options menu's dismiss item. Default "Dismiss". */
  dismissItemLabel?: string;
  /**
   * No longer drawn: the dismiss is an item of the row's options menu,
   * labelled by `dismissItemLabel`.
   *
   * @deprecated Use `dismissItemLabel` and `optionsLabel` instead.
   */
  dismissLabel?: (title: string) => string;
  /** Marks this one notification as read: the first item of the row's options menu while the item is `unread`. */
  onMarkRead?: () => void;
  /** The options menu's mark-as-read item. Default "Mark as read". */
  markReadLabel?: string;
  /** Marks this one notification as unread again: the first item of the row's options menu once the item is read. */
  onMarkUnread?: () => void;
  /** The options menu's mark-as-unread item. Default "Mark as unread". */
  markUnreadLabel?: string;
  /**
   * More items for the row's options menu, after the read item and before
   * Dismiss: repeat the row's `actions` here, so every action is in the
   * menu as well as on the row.
   */
  menuItems?: DropdownMenuEntry[];
  /** The options button's accessible name and tooltip, from the title. Default "Options for <title>". */
  optionsLabel?: (title: string) => string;
  /**
   * The component the row's link renders with, such as Next.js's `Link`, so
   * it navigates through the app's router. Wins over a LinkProvider's; a
   * plain `<a>` when neither is set.
   */
  linkComponent?: LinkComponent;
  /** Additional CSS classes */
  className?: string;
  /** Supporting copy under the title. */
  children?: React.ReactNode;
};

export interface NotificationItemProps
  extends NotificationItemOwnProps,
    Omit<React.ComponentPropsWithoutRef<'article'>, keyof NotificationItemOwnProps> {}

/**
 * NotificationItem is one row of a NotificationCenter: a leading visual, a
 * headline with its time, supporting copy, and an optional row of actions.
 * An unread item takes a dot and an emphasised title.
 */
export const NotificationItem = React.forwardRef<HTMLElement, NotificationItemProps>(
  (
    {
      title,
      time,
      unread = false,
      unreadLabel = 'Unread',
      media,
      actions,
      onSelect,
      href,
      onDismiss,
      dismissItemLabel = 'Dismiss',
      dismissLabel: _dismissLabel,
      onMarkRead,
      markReadLabel = 'Mark as read',
      onMarkUnread,
      markUnreadLabel = 'Mark as unread',
      menuItems = [],
      optionsLabel = (itemTitle: string) => `Options for ${itemTitle}`,
      linkComponent,
      className = '',
      children,
      ...rest
    },
    ref,
  ) => {
    const baseClass = 'ds-notification-item';
    const Link = useLinkComponent(linkComponent);
    const interactive = Boolean(href || onSelect);

    // Dismissing plays the row's exit before the host is told: the row's
    // height is pinned where it stands, the leaving class folds it shut,
    // and `onDismiss` fires when the exit has run.
    const rowRef = useRef<HTMLElement | null>(null);
    const setRowRef = (node: HTMLElement | null) => {
      rowRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    };
    const [leaving, setLeaving] = useState(false);
    const leaveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
    useEffect(() => () => clearTimeout(leaveTimer.current), []);
    const dismiss = () => {
      if (!onDismiss || leaving) return;
      const row = rowRef.current;
      if (row) row.style.setProperty('--ds-notification-item-height', `${row.offsetHeight}px`);
      setLeaving(true);
      leaveTimer.current = setTimeout(onDismiss, MOTION_EXIT_SYNC_MS);
    };
    // The row's options menu: the read item its state offers, the host's
    // items (the row's own actions, repeated), then Dismiss set apart.
    const lead: DropdownMenuEntry[] = [
      ...(unread && onMarkRead ? [{ label: markReadLabel, icon: 'mark_email_read', onClick: onMarkRead }] : []),
      ...(!unread && onMarkUnread ? [{ label: markUnreadLabel, icon: 'mark_email_unread', onClick: onMarkUnread }] : []),
      ...menuItems,
    ];
    const options: DropdownMenuEntry[] = [
      ...lead,
      ...(onDismiss
        ? [
            ...(lead.length > 0 ? [{ type: 'separator' as const }] : []),
            { label: dismissItemLabel, icon: 'close', onClick: dismiss },
          ]
        : []),
    ];
    const hasOptions = options.length > 0;

    const classes = [baseClass, unread ? `${baseClass}--unread` : '', interactive ? `${baseClass}--interactive` : '', leaving ? `${baseClass}--leaving` : '', className]
      .filter(Boolean)
      .join(' ');

    return (
      <article {...rest} ref={setRowRef} className={classes}>
        {media && (
          <span className={`${baseClass}__media`} aria-hidden="true">
            {typeof media === 'string' ? (
              <Icon name={media} size="500" tile />
            ) : (
              media
            )}
          </span>
        )}
        <div className={`${baseClass}__body`}>
          <div className={`${baseClass}__top`}>
            {href ? (
              <Link href={href} className={`${baseClass}__title ${baseClass}__open`} title={title} onClick={onSelect}>
                {title}
              </Link>
            ) : onSelect ? (
              <button type="button" className={`${baseClass}__title ${baseClass}__open`} title={title} onClick={onSelect}>
                {title}
              </button>
            ) : (
              <span className={`${baseClass}__title`} title={title}>{title}</span>
            )}
            {(hasOptions || time || unread) && (
              <span className={`${baseClass}__end`}>
                {/* Where there is a hover, the options button lies over the
                    time and the dot and takes their place while the row is
                    hovered, holds focus or has its menu open; with nothing
                    to cover, or on a touch screen, it sits beside them. */}
                {hasOptions && (
                  <span
                    className={`${baseClass}__dismiss${time || unread ? ` ${baseClass}__dismiss--over` : ''}`}
                  >
                    <DropdownMenu
                      align="end"
                      items={options}
                      trigger={<IconButton icon="more_horiz" label={optionsLabel(title)} variant="tertiary" size="compact" />}
                    />
                  </span>
                )}
                {time && <span className={`${baseClass}__time`}>{time}</span>}
                {unread && (
                  <span className={`${baseClass}__dot`}>
                    <span className="ds-visually-hidden">{unreadLabel}</span>
                  </span>
                )}
              </span>
            )}
          </div>
          {children && <div className={`${baseClass}__text`}>{children}</div>}
          {actions && <div className={`${baseClass}__actions`}>{actions}</div>}
        </div>
      </article>
    );
  },
);

NotificationItem.displayName = 'NotificationItem';

/** Props owned by NotificationCenter itself — everything else falls through to the root element. */
type NotificationCenterOwnProps = {
  /**
   * Heading shown in the header.
   * Note: this shadows the native `title` tooltip attribute, which NotificationCenter does not expose.
   */
  title?: string;
  /** How many notifications are unread, shown as a badge beside the title (only announced when filter tabs carry the count). Omit to hide it. */
  unreadCount?: number;
  /** The unread count's text, given the count. Defaults to "<count> unread". */
  unreadCountLabel?: (count: number) => string;
  /** Accessible name of the filter tablist. Defaults to "<title> filters". */
  tabsLabel?: string;
  /**
   * Fires when Mark all as read is chosen from the header's options menu.
   * The item is disabled while `unreadCount` is zero.
   */
  onMarkAllRead?: () => void;
  /** The options menu's mark-all-read item. Default "Mark all as read". */
  markAllLabel?: string;
  /**
   * Fires when Mark all as unread is chosen from the header's options menu,
   * the item after Mark all as read. Disabled while the list is empty.
   */
  onMarkAllUnread?: () => void;
  /** The options menu's mark-all-unread item. Default "Mark all as unread". */
  markAllUnreadLabel?: string;
  /** Fires when Clear all is chosen from the header's options menu, a destructive item that empties the inbox. */
  onClearAll?: () => void;
  /** The options menu's clear-all item. Default "Clear all". */
  clearAllLabel?: string;
  /**
   * More items for the header's options menu, after Mark all as read and
   * before Clear all, such as notification settings or a link to the full
   * page.
   */
  menuItems?: DropdownMenuEntry[];
  /** The options button's accessible name and tooltip. Default "Notification options". */
  optionsLabel?: string;
  /** Filter tabs under the header, each with an optional count. */
  tabs?: NotificationCenterTab[];
  /**
   * Value of the active filter tab, for controlled use. Leave it undefined to
   * let the component keep its own selection, seeded from `defaultValue`.
   */
  value?: string;
  /**
   * Value of the tab active on first render when the tabs are uncontrolled.
   * Falls back to the first tab.
   */
  defaultValue?: string;
  /** Fires with the newly selected tab's value. */
  onValueChange?: (value: string) => void;
  /**
   * Legacy name for `value`; `value` wins when both are set.
   *
   * @deprecated Use `value` instead.
   */
  activeTab?: string;
  /**
   * Legacy name for `defaultValue`; `defaultValue` wins when both are set.
   *
   * @deprecated Use `defaultValue` instead.
   */
  defaultTab?: string;
  /**
   * Legacy change callback; fires alongside `onValueChange`.
   *
   * @deprecated Use `onValueChange` instead.
   */
  onTabChange?: (value: string) => void;
  /**
   * Opens the full list of notifications. When given (or `seeAllHref`), a
   * footer under the list carries a See all button.
   */
  onSeeAll?: () => void;
  /** Opens the full list at this address instead: the See all button becomes a link. */
  seeAllHref?: string;
  /** The See all button's label. Default "See all". */
  seeAllLabel?: string;
  /**
   * The component the See all link renders with, such as Next.js's `Link`.
   * Wins over a LinkProvider's; a plain `<a>` when neither is set.
   */
  linkComponent?: LinkComponent;
  /** What to render when there are no children — defaults to a built-in empty state. */
  emptyState?: React.ReactNode;
  /**
   * The built-in empty state's copy, merged over the English defaults: title
   * "Nothing new", description "Notifications will collect here as they
   * arrive." Ignored when `emptyState` is set.
   */
  emptyStateLabels?: Partial<Pick<EmptyStateProps, 'title' | 'description'>>;
  /** The BCP 47 locale the tab counts are written in, such as `ar-EG`. Defaults to the nearest LocaleProvider's, else `en-US`. */
  locale?: string;
  /**
   * How many rows the list shows at full height before it scrolls: up to
   * six by default, whatever their heights, with no scrollbar; from the
   * seventh on, the list stays as tall as its first six and the rest are a
   * scroll away behind a thin scrollbar. Pass `Infinity` to show every
   * row, up to `maxHeight` or the screen's own height.
   */
  maxVisibleItems?: number;
  /**
   * The tallest the panel may be, a CSS length such as `50dvh` or a number of pixels: the list
   * scrolls under a header, tabs and footer that stay put. For rows too tall
   * or too uneven for `maxVisibleItems` alone. Never taller than the screen
   * whatever it says, which is the limit when left out.
   */
  maxHeight?: number | string;
  /**
   * Draws every mark in the rows (an Avatar, an icon tile, a logo) as a true
   * circle whatever the theme's radius, through the shared mark hook,
   * `--ds-mark-radius`, as Table's `roundMarks` does. On by default; pass
   * `false` to give the marks the theme's own radius.
   */
  roundMarks?: boolean;
  /** Holds three placeholder rows, a mark beside two lines, in the list while the notifications are being fetched. The header, tabs and footer stay. */
  loading?: boolean;
  /** Accessible name announced while `loading`. */
  loadingLabel?: string;
  /** Additional CSS classes */
  className?: string;
  /** The notifications, newest first — typically NotificationItems. */
  children?: React.ReactNode;
};

export interface NotificationCenterProps
  extends NotificationCenterOwnProps,
    Omit<React.ComponentPropsWithoutRef<'section'>, keyof NotificationCenterOwnProps> {}

/** The title and body widths of the rows a loading list holds. */
const LOADING_ROW_WIDTHS = [
  ['58%', '82%'],
  ['46%', '70%'],
  ['64%', '76%'],
];

/**
 * NotificationCenter is the persistent inbox for everything that happened
 * while the user was away: a header with the unread count and a mark-all-read
 * control, optional filter tabs with counts, and a scrollable list of
 * NotificationItems. Filtering is the consumer's job — swap the children when
 * the tab changes.
 *
 * Toast interrupts; this accumulates.
 */
export const NotificationCenter = React.forwardRef<HTMLElement, NotificationCenterProps>(
  (
    {
      title = 'Notifications',
      unreadCount,
      unreadCountLabel = (count) => `${count} unread`,
      tabsLabel,
      onMarkAllRead,
      markAllLabel = 'Mark all as read',
      onMarkAllUnread,
      markAllUnreadLabel = 'Mark all as unread',
      onClearAll,
      clearAllLabel = 'Clear all',
      menuItems = [],
      optionsLabel = 'Notification options',
      tabs,
      value,
      defaultValue,
      onValueChange,
      activeTab,
      defaultTab,
      onTabChange,
      emptyState,
      emptyStateLabels,
      onSeeAll,
      seeAllHref,
      seeAllLabel = 'See all',
      linkComponent,
      locale: localeProp,
      maxVisibleItems = 6,
      maxHeight,
      roundMarks = true,
      loading = false,
      loadingLabel = 'Loading',
      className = '',
      style,
      children,
      ...rest
    },
    ref,
  ) => {
    const locale = useLocale(localeProp);
    const baseClass = 'ds-notification-center';

    // `activeTab` and `defaultTab` are the deprecated spellings of `value`
    // and `defaultValue`; the new names win when both are set.
    const controlledTab = value ?? activeTab;
    const isTabControlled = controlledTab !== undefined;
    const [uncontrolledTab, setUncontrolledTab] = useState(
      defaultValue ?? defaultTab ?? tabs?.[0]?.value,
    );
    const currentTab = isTabControlled ? controlledTab : uncontrolledTab;

    // Ids tying each tab to the list as its tabpanel. Index-based, because
    // tab values are consumer strings and not guaranteed id-safe.
    const idBase = useId();
    const panelId = `${idBase}-panel`;
    const activeTabIndex = tabs?.findIndex((tab) => tab.value === currentTab) ?? -1;
    const hasTabs = !!tabs && tabs.length > 0;

    const selectTab = (next: string) => {
      if (!isTabControlled) setUncontrolledTab(next);
      onValueChange?.(next);
      onTabChange?.(next);
    };

    const hasItems = React.Children.count(children) > 0;

    // The list is held to the height of its first `maxVisibleItems` rows,
    // and scrolls to the rest. Rows differ in height, so the cap is
    // measured, after every render (rows arrive, leave and change) and when
    // the list's width changes (copy rewraps), and written to the DOM,
    // never to state.
    const listRef = useRef<HTMLDivElement | null>(null);
    useLayoutEffect(() => {
      const list = listRef.current;
      if (!list) return;
      const measure = () => {
        const rows = list.querySelectorAll<HTMLElement>(':scope > .ds-notification-item');
        if (loading || !(maxVisibleItems >= 1) || rows.length <= maxVisibleItems) {
          list.style.maxHeight = '';
          return;
        }
        const last = rows[Math.floor(maxVisibleItems) - 1];
        const inset = parseFloat(getComputedStyle(list).paddingBottom) || 0;
        const height = last.getBoundingClientRect().bottom - list.getBoundingClientRect().top + list.scrollTop + inset;
        list.style.maxHeight = `${Math.ceil(height)}px`;
      };
      measure();
      if (typeof ResizeObserver === 'undefined') return;
      let width = list.clientWidth;
      const observer = new ResizeObserver(() => {
        if (list.clientWidth === width) return;
        width = list.clientWidth;
        measure();
      });
      observer.observe(list);
      return () => observer.disconnect();
    });

    // The header's options menu: Mark all as read first, the host's items,
    // then Clear all set apart as the destructive one.
    const options: DropdownMenuEntry[] = [
      ...(onMarkAllRead
        ? [{ label: markAllLabel, icon: 'done_all', onClick: onMarkAllRead, disabled: unreadCount === 0 }]
        : []),
      ...(onMarkAllUnread
        ? [{ label: markAllUnreadLabel, icon: 'mark_email_unread', onClick: onMarkAllUnread, disabled: !hasItems }]
        : []),
      ...menuItems,
      ...(onClearAll
        ? [
            ...(onMarkAllRead || onMarkAllUnread || menuItems.length > 0 ? [{ type: 'separator' as const }] : []),
            { label: clearAllLabel, icon: 'delete_sweep', onClick: onClearAll, destructive: true, disabled: !hasItems },
          ]
        : []),
    ];

    const classes = [baseClass, roundMarks ? `${baseClass}--round-marks` : '', className].filter(Boolean).join(' ');

    return (
      <section
        {...rest}
        ref={ref}
        className={classes}
        style={maxHeight !== undefined ? ({ '--ds-notification-center-max-height': typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight, ...style } as React.CSSProperties) : style}
      >
        <header className={`${baseClass}__header`}>
          <div className={`${baseClass}__heading`}>
            <span className={`${baseClass}__title`} title={title}>{title}</span>
            {/* The live region stays mounted, so the count reaching zero is
                announced as well as each step down to it. */}
            {/* With filter tabs the Unread tab carries the count, so the
                badge leaves the header and the count is only announced. */}
            <span className={hasTabs ? 'ds-visually-hidden' : `${baseClass}__unread`} aria-live="polite">
              {unreadCount !== undefined && unreadCount > 0 ? (
                hasTabs ? (
                  unreadCountLabel(unreadCount)
                ) : (
                  <Badge variant="info" label={unreadCountLabel(unreadCount)} />
                )
              ) : null}
            </span>
          </div>
          {options.length > 0 ? (
            <DropdownMenu
              className={`${baseClass}__options`}
              align="end"
              items={options}
              trigger={<IconButton icon="more_horiz" label={optionsLabel} variant="tertiary" size="compact" />}
            />
          ) : null}
        </header>

        {hasTabs && (
          // The library's Tabs, compact, driving the list below as their
          // panel: it owns the keys (arrows, Home and End) and the counts.
          <Tabs
            className={`${baseClass}__tabs`}
            size="compact"
            aria-label={tabsLabel ?? `${title} filters`}
            tabs={tabs.map((tab) => ({ value: tab.value, label: tab.label, count: tab.count, attention: tab.attention, panelId }))}
            value={currentTab}
            onValueChange={selectTab}
            locale={locale}
          />
        )}

        {/* The list is the panel the tabs control — tabpanel only when tabs exist. */}
        <div
          ref={listRef}
          className={`${baseClass}__list`}
          role={hasTabs ? 'tabpanel' : undefined}
          id={hasTabs ? panelId : undefined}
          aria-label={hasTabs && activeTabIndex >= 0 ? tabs[activeTabIndex].label : undefined}
          aria-busy={loading || undefined}
        >
          {loading
            ? LOADING_ROW_WIDTHS.map(([titleWidth, bodyWidth], index) => (
                <div key={index} className="ds-notification-item ds-notification-item--loading">
                  <span className="ds-notification-item__media">
                    <Skeleton variant="circular" aria-hidden="true" />
                  </span>
                  <div className={`${baseClass}__placeholder`}>
                    {/* One placeholder carries the name; the rest are decoration. */}
                    <Skeleton
                      variant="text"
                      width={titleWidth}
                      {...(index === 0 ? { loadingLabel } : { 'aria-hidden': true })}
                    />
                    <Skeleton variant="text" width={bodyWidth} aria-hidden="true" />
                  </div>
                </div>
              ))
            : hasItems
            ? children
            : emptyState ?? (
                <EmptyState
                  icon="notifications"
                  title={emptyStateLabels?.title ?? 'Nothing new'}
                  description={
                    emptyStateLabels?.description ??
                    'Notifications will collect here as they arrive.'
                  }
                  size="compact"
                />
              )}
        </div>

        {onSeeAll || seeAllHref ? (
          <footer className={`${baseClass}__footer`}>
            <Button
              variant="tertiary"
              size="compact"
              label={seeAllLabel}
              iconRight="arrow_forward"
              href={seeAllHref}
              linkComponent={linkComponent}
              onClick={onSeeAll}
            />
          </footer>
        ) : null}
      </section>
    );
  },
);

NotificationCenter.displayName = 'NotificationCenter';
