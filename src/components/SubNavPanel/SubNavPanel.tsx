'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { MOTION_SCROLL_SETTLE_MS } from '../../tokens/motion';
import { useLinkComponent, type LinkComponent } from '../../behaviors/LinkProvider';
import { useAppShellSize, type AppShellSize } from '../../behaviors/AppShellSize';
import './SubNavPanel.css';
import { ChosenMark } from '../Dropdown/Dropdown';
import { mirrorClass } from '../../behaviors/direction';
import { Tooltip } from '../Tooltip/Tooltip';
import '../../fonts/material-symbols.css';

/* ============================================
   TYPES
   ============================================ */

export interface SubNavPanelItem {
  /** Unique key for this item */
  key: string;
  /** Display label */
  label: string;
  /** Renders the item as a real link to this URL instead of a button. Ignored when the item has children, whose row is the accordion toggle */
  href?: string;
  /** Click handler — also fires on a link item, so a consumer can route client-side */
  onClick?: () => void;
  /** Trailing pill, e.g. unread items. A count takes the count badge colours; a word stays a quiet pill */
  badge?: string | number;
  /** A second line under the label, such as what a choice does */
  description?: string;
  /** Icon before the label: a Material Symbol name (string) or a custom element, such as a swatch */
  icon?: string | React.ReactNode;
  /** In a list of choices, whether this row is the chosen one: true carries the chosen mark, and either value sets `aria-pressed`. Picking a choice is an action, so the panel stays open */
  selected?: boolean;
  /** Group heading this item sits under; consecutive items sharing a group render beneath one heading */
  group?: string;
  /** Nested items — turns this row into an accordion. One level deep: grandchildren are not rendered */
  children?: SubNavPanelItem[];
}

type SubNavPanelOwnProps = {
  /** Items to list, optionally grouped with `group` and nested one level with `children` */
  items: SubNavPanelItem[];
  /**
   * Heading at the top of the panel, usually the label of the item that opened it. Also the panel's accessible name, after a native `aria-label`; with neither, the panel is named "Section navigation".
   * Note: this shadows the native `title` tooltip attribute, which SubNavPanel does not expose.
   */
  title?: string;
  /** Key of the item for the current page. Its accordion parent starts open */
  activeKey?: string;
  /** Keys of the accordion rows open on first render, in addition to the active item's parent */
  defaultOpenKeys?: string[];
  /** Renders a collapse button beside the heading and calls this when it is pressed */
  onCollapse?: () => void;
  /** Accessible name of the collapse button. Defaults to "Collapse <title>", or "Collapse panel" when there is no title */
  collapseLabel?: string;
  /**
   * Draws the panel as a strip of icons, never labels: only the rows that
   * have an icon show, each named by its label and wearing it as a tooltip,
   * with a hairline between groups; a row with no icon, and a group left
   * with none, is left out. Its width
   * is the rail's collapsed width beside an AppSidebar (`panelCollapse`
   * there). Fully controlled: pair it with `onExpand`.
   */
  collapsed?: boolean;
  /** Renders an expand button at the top of the collapsed strip and calls this when it is pressed */
  onExpand?: () => void;
  /** Accessible name of the expand button. Defaults to "Expand <title>", or "Expand panel" when there is no title */
  expandLabel?: string;
  /** Renders a back row above the heading and calls this when it is pressed, for a host that drills into the panel as a screen of its own */
  onBack?: () => void;
  /** Label of the back row */
  backLabel?: string;
  /** Additional CSS classes */
  className?: string;
  /**
   * The component its links render with, such as Next.js's `Link`, so they
   * navigate through the app's router. Wins over a LinkProvider's; a plain
   * `<a>` when neither is set.
   */
  linkComponent?: LinkComponent;
  /**
   * The density of the rows, on the row-control scale: `default` rows are
   * 40px, `compact` 32px with the small paragraph type. Beside an
   * AppSidebar or inside an AppLayout it takes their size when it is given
   * none, so the two columns stay at one density.
   * @default 'default'
   */
  size?: AppShellSize;
};

export interface SubNavPanelProps
  extends SubNavPanelOwnProps,
    Omit<React.ComponentPropsWithoutRef<'nav'>, keyof SubNavPanelOwnProps> {}

/** A badge that is a count (`3`, `"12"`, `"99+"`), which takes the count
    badge pair; a word such as "New" keeps the quiet pill. */
function isCount(badge: string | number) {
  return typeof badge === 'number' || /^\d+\+?$/.test(badge.trim());
}

/** Splits items into runs that share a group, preserving order. */
function groupRuns(items: SubNavPanelItem[]) {
  const runs: { group?: string; items: SubNavPanelItem[] }[] = [];
  for (const item of items) {
    const last = runs[runs.length - 1];
    if (last && last.group === item.group) last.items.push(item);
    else runs.push({ group: item.group, items: [item] });
  }
  return runs;
}

/* ============================================
   COMPONENT
   ============================================ */

/**
 * SubNavPanel — the secondary column of app navigation. Lists the pages
 * inside one section, with optional group headings and one level of
 * accordion nesting. Stands alone, or opens beside `AppSidebar` when its
 * items carry deeper levels (see `subNav` there).
 */
export const SubNavPanel = React.forwardRef<HTMLElement, SubNavPanelProps>(
  (
    {
      items,
      title,
      activeKey,
      defaultOpenKeys,
      onCollapse,
      collapseLabel,
      collapsed = false,
      onExpand,
      expandLabel,
      onBack,
      backLabel = 'Back',
      className = '',
      linkComponent,
      size: sizeProp,
      ...rest
    },
    ref,
  ) => {
    const baseClass = 'ds-sub-nav-panel';
    const size = useAppShellSize(sizeProp);
    const Link = useLinkComponent(linkComponent);
    const uid = useId();

    /* The body's scrollbar stays out of sight until it scrolls, SideNav's
       rule: a scroll marks it (straight on the DOM, so a scroll re-renders
       nothing) and the mark clears once the scroll settles. */
    const bodyRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
      const body = bodyRef.current;
      if (!body) return;
      let settle: ReturnType<typeof setTimeout> | undefined;
      const onScroll = () => {
        body.setAttribute('data-scrolling', '');
        clearTimeout(settle);
        settle = setTimeout(() => body.removeAttribute('data-scrolling'), MOTION_SCROLL_SETTLE_MS);
      };
      body.addEventListener('scroll', onScroll, { passive: true });
      return () => {
        body.removeEventListener('scroll', onScroll);
        clearTimeout(settle);
      };
    }, []);

    /* The accordion holding the current page starts open, so the reader
       lands with their position already showing. */
    const [openKeys, setOpenKeys] = useState<Set<string>>(() => {
      const initial = new Set(defaultOpenKeys ?? []);
      if (activeKey) {
        for (const item of items) {
          if (item.children?.some((child) => child.key === activeKey)) initial.add(item.key);
        }
      }
      return initial;
    });

    const toggle = useCallback((key: string) => {
      setOpenKeys((prev) => {
        const next = new Set(prev);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        return next;
      });
    }, []);

    const renderLeaf = (item: SubNavPanelItem, nested: boolean) => {
      const isActive = item.key === activeKey;
      const classes = [
        `${baseClass}__row`,
        nested ? `${baseClass}__row--nested` : '',
        item.description ? `${baseClass}__row--two-line` : '',
        isActive ? `${baseClass}__row--active` : '',
      ]
        .filter(Boolean)
        .join(' ');
      const content = (
        <>
          {item.icon != null && (
            <span className={`${baseClass}__icon`} aria-hidden="true">
              {typeof item.icon === 'string' ? (
                <span className={`material-symbols-rounded ${mirrorClass(item.icon)}`}>{item.icon}</span>
              ) : (
                item.icon
              )}
            </span>
          )}
          {item.description ? (
            <span className={`${baseClass}__text`}>
              <span className={`${baseClass}__label`}>{item.label}</span>
              <span className={`${baseClass}__description`}>{item.description}</span>
            </span>
          ) : (
            <span className={`${baseClass}__label`}>{item.label}</span>
          )}
          {item.badge !== undefined && (
            <span className={`${baseClass}__badge${isCount(item.badge) ? ` ${baseClass}__badge--count` : ''}`}>
              {item.badge}
            </span>
          )}
          {item.selected && <ChosenMark className={`${baseClass}__chosen`} />}
        </>
      );
      return item.href ? (
        <Link
          className={classes}
          href={item.href}
          onClick={() => item.onClick?.()}
          aria-current={isActive ? 'page' : undefined}
        >
          {content}
        </Link>
      ) : (
        <button
          type="button"
          className={classes}
          onClick={() => item.onClick?.()}
          aria-current={isActive ? 'page' : undefined}
          aria-pressed={item.selected}
        >
          {content}
        </button>
      );
    };

    /* The collapsed strip: one glyph per row, its label only as a tooltip
       and its accessible name. A row with children expands the panel and
       opens them, since its children cannot be listed as glyphs. */
    const renderGlyph = (item: SubNavPanelItem) => {
      const children = item.children ?? [];
      const isActive = item.key === activeKey || children.some((child) => child.key === activeKey);
      const classes = [`${baseClass}__glyph`, isActive ? `${baseClass}__glyph--active` : '']
        .filter(Boolean)
        .join(' ');
      const mark =
        typeof item.icon === 'string' ? (
          <span className={`material-symbols-rounded ${mirrorClass(item.icon)}`} aria-hidden="true">
            {item.icon}
          </span>
        ) : (
          <span className={`${baseClass}__glyph-mark`} aria-hidden="true">{item.icon}</span>
        );
      const press = () => {
        if (children.length > 0) {
          setOpenKeys((prev) => new Set(prev).add(item.key));
          onExpand?.();
        }
        item.onClick?.();
      };
      const control =
        item.href && children.length === 0 ? (
          <Link
            className={classes}
            href={item.href}
            onClick={() => item.onClick?.()}
            aria-label={item.label}
            aria-current={isActive ? 'page' : undefined}
          >
            {mark}
          </Link>
        ) : (
          <button
            type="button"
            className={classes}
            onClick={press}
            aria-label={item.label}
            aria-current={isActive && children.length === 0 ? 'page' : undefined}
            aria-pressed={item.selected}
          >
            {mark}
          </button>
        );
      return (
        <li key={item.key}>
          <Tooltip content={item.label} position="end">
            {control}
          </Tooltip>
        </li>
      );
    };

    const renderItem = (item: SubNavPanelItem) => {
      const children = item.children ?? [];
      if (children.length === 0) {
        return <li key={item.key}>{renderLeaf(item, false)}</li>;
      }
      const isOpen = openKeys.has(item.key);
      const holdsActive = children.some((child) => child.key === activeKey);
      const regionId = `${uid}-${item.key.replace(/\s+/g, '-')}`;
      return (
        <li key={item.key}>
          <button
            type="button"
            className={[
              `${baseClass}__row`,
              `${baseClass}__row--parent`,
              holdsActive && !isOpen ? `${baseClass}__row--holds-active` : '',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-expanded={isOpen}
            aria-controls={regionId}
            onClick={() => {
              toggle(item.key);
              item.onClick?.();
            }}
          >
            <span className={`${baseClass}__label`}>{item.label}</span>
            {item.badge !== undefined && (
            <span className={`${baseClass}__badge${isCount(item.badge) ? ` ${baseClass}__badge--count` : ''}`}>
              {item.badge}
            </span>
          )}
            <span
              className={[
                `${baseClass}__chevron material-symbols-rounded`,
                isOpen ? `${baseClass}__chevron--open` : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-hidden="true"
            >
              expand_more
            </span>
          </button>
          {/* Kept mounted so the height can animate; inert while closed so
              the hidden rows leave the tab order and the accessibility tree. */}
          <div
            id={regionId}
            className={[`${baseClass}__nested`, isOpen ? `${baseClass}__nested--open` : '']
              .filter(Boolean)
              .join(' ')}
            inert={!isOpen}
          >
            <ul className={`${baseClass}__nested-list`}>
              {children.map((child) => (
                <li key={child.key}>{renderLeaf(child, true)}</li>
              ))}
            </ul>
          </div>
        </li>
      );
    };

    return (
      <nav
        {...rest}
        ref={ref}
        className={[
          baseClass,
          size !== 'default' ? `${baseClass}--${size}` : '',
          collapsed ? `${baseClass}--collapsed` : '',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        aria-label={rest['aria-label'] ?? title ?? 'Section navigation'}
      >
        {onBack && (
          <button type="button" className={`${baseClass}__back`} onClick={onBack}>
            <span className={`${baseClass}__back-icon material-symbols-rounded ds-mirror-rtl`} aria-hidden="true">
              chevron_left
            </span>
            <span className={`${baseClass}__label`}>{backLabel}</span>
          </button>
        )}

        {collapsed ? (
          onExpand && (
            <div className={`${baseClass}__header`}>
              <Tooltip content={expandLabel ?? (title ? `Expand ${title}` : 'Expand panel')} position="end">
                <button
                  type="button"
                  className={`${baseClass}__collapse`}
                  onClick={onExpand}
                  aria-label={expandLabel ?? (title ? `Expand ${title}` : 'Expand panel')}
                >
                  <span className="material-symbols-rounded ds-mirror-rtl" aria-hidden="true">
                    left_panel_open
                  </span>
                </button>
              </Tooltip>
            </div>
          )
        ) : (title || onCollapse) && (
          <div className={`${baseClass}__header`}>
            {title && <h2 className={`${baseClass}__title`}>{title}</h2>}
            {onCollapse && (
              <button
                type="button"
                className={`${baseClass}__collapse`}
                onClick={onCollapse}
                aria-label={collapseLabel ?? (title ? `Collapse ${title}` : 'Collapse panel')}
              >
                <span className="material-symbols-rounded ds-mirror-rtl" aria-hidden="true">
                  left_panel_close
                </span>
              </button>
            )}
          </div>
        )}

        <div ref={bodyRef} className={`${baseClass}__body`}>
          {groupRuns(collapsed ? items.filter((item) => item.icon != null) : items).map((run, i) => (
            <div key={`${run.group ?? ''}-${i}`} className={`${baseClass}__group`}>
              {run.group && !collapsed && <div className={`${baseClass}__group-label`}>{run.group}</div>}
              <ul className={`${baseClass}__list`}>{run.items.map(collapsed ? renderGlyph : renderItem)}</ul>
            </div>
          ))}
        </div>
      </nav>
    );
  },
);

SubNavPanel.displayName = 'SubNavPanel';
