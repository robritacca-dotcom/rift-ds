import React from 'react';
import type { LinkComponent } from '../../behaviors/LinkProvider';
import { BreadcrumbTrail } from './BreadcrumbTrail';
import { CrumbIcon } from './CrumbIcon';
import './Breadcrumb.css';
import '../../fonts/material-symbols.css';

export interface BreadcrumbItem {
  /** Display label */
  label: string;
  /** Link href — omit for the current / last item */
  href?: string;
  /**
   * A mark before the label: a Material Symbol by name, or a node such as a
   * company's logo, an `Icon` at size `500`. Decorative. With
   * `overflow="collapse"` the first level keeps its icon when its label no
   * longer fits, so where the trail starts is always in view.
   */
  icon?: string | React.ReactNode;
}

/** Props owned by Breadcrumb itself — everything else falls through to the nav landmark. */
type BreadcrumbOwnProps = {
  /** Ordered list of breadcrumb items */
  items: BreadcrumbItem[];
  /** Maximum visible items before collapsing (min 2: first + last) */
  maxItems?: number;
  /**
   * What a trail too long for its row does. `wrap` (the default) runs it on
   * to a second line. `collapse` keeps it on one: the levels in the middle
   * fold behind an ellipsis button that lists them as links, the first level
   * and the current page staying in view, and the current page is cut with an
   * ellipsis only when it cannot fit alone. Use it wherever the row can be
   * narrow: a phone, an app bar, a side panel. It fills its row to measure
   * it, and `maxItems` still caps how many levels show.
   * @default 'wrap'
   */
  overflow?: 'wrap' | 'collapse';
  /** Accessible name of the button that lists the folded levels, with `overflow="collapse"`. */
  moreLabel?: string;
  /** Additional CSS classes */
  className?: string;
  /**
   * Legacy accessible-name prop for the nav landmark.
   *
   * @deprecated Pass the native `aria-label` attribute instead.
   */
  ariaLabel?: string;
  /**
   * The component its links render with, such as Next.js's `Link`, so they
   * navigate through the app's router; a plain `<a>` when unset. This
   * component can render on the server, so it never reads a LinkProvider:
   * pass the prop even under one.
   */
  linkComponent?: LinkComponent;
};

export interface BreadcrumbProps
  extends BreadcrumbOwnProps,
    Omit<React.ComponentPropsWithoutRef<'nav'>, keyof BreadcrumbOwnProps | 'children'> {}

/**
 * Breadcrumb shows the user's location within a page hierarchy.
 * Supports automatic collapsing of middle items when the list exceeds maxItems,
 * or whenever the row is too narrow for them (`overflow="collapse"`).
 *
 * Forwards a ref to the `<nav>` landmark and spreads unrecognised props onto
 * it. The landmark is named "Breadcrumb" unless a native `aria-label` or
 * `aria-labelledby` says otherwise; pass one when more than one Breadcrumb
 * can appear on a page, since identically named landmarks are
 * indistinguishable to assistive technology.
 */
export const Breadcrumb = React.forwardRef<HTMLElement, BreadcrumbProps>(
  ({ items, maxItems, overflow = 'wrap', moreLabel = 'Show the levels between', className = '', ariaLabel, linkComponent, ...rest }, ref) => {
    const baseClass = 'ds-breadcrumb';
    const Link = linkComponent ?? 'a';
    const classes = [baseClass, overflow === 'collapse' ? `${baseClass}--collapse` : '', className].filter(Boolean).join(' ');

    if (overflow === 'collapse') {
      /* Drawn here and handed over finished: a server component cannot pass the link component itself to a client one. */
      const level = (item: BreadcrumbItem, className: string) => {
        const content = (
          <>
            <CrumbIcon name={item.icon} />
            {item.label}
          </>
        );
        return item.href ? (
          <Link href={item.href} className={className}>
            {content}
          </Link>
        ) : (
          <span className={className}>{content}</span>
        );
      };
      const iconLevel = (item: BreadcrumbItem) => {
        const named = { className: `${baseClass}__link ${baseClass}__link--icon`, 'aria-label': item.label };
        return item.href ? (
          <Link href={item.href} {...named}>
            <CrumbIcon name={item.icon} />
          </Link>
        ) : (
          <span role="img" {...named}>
            <CrumbIcon name={item.icon} />
          </span>
        );
      };
      const levels = items.map((item, i) => ({
        label: item.label,
        icon: item.icon,
        link: level(item, `${baseClass}__link`),
        folded: level(item, `${baseClass}__folded-link`),
        iconLink: i === 0 && item.icon ? iconLevel(item) : undefined,
      }));
      return (
        <nav aria-label={ariaLabel || 'Breadcrumb'} {...rest} ref={ref} className={classes}>
          <BreadcrumbTrail levels={levels} maxItems={maxItems} moreLabel={moreLabel} />
        </nav>
      );
    }

    const shouldCollapse = maxItems !== undefined && maxItems >= 2 && items.length > maxItems;

    let visibleItems: (BreadcrumbItem | 'ellipsis')[];

    if (shouldCollapse) {
      /* Show first item, ellipsis, then last (maxItems - 1) items */
      const tailCount = maxItems - 1;
      visibleItems = [
        items[0],
        'ellipsis' as const,
        ...items.slice(-tailCount),
      ];
    } else {
      visibleItems = [...items];
    }

    return (
      <nav aria-label={ariaLabel || 'Breadcrumb'} {...rest} ref={ref} className={classes}>
        <ol className={`${baseClass}__list`}>
          {visibleItems.map((item, index) => {
            const isLast = index === visibleItems.length - 1;

            if (item === 'ellipsis') {
              return (
                <li key="ellipsis" className={`${baseClass}__item`} aria-hidden="true">
                  <span className={`${baseClass}__separator material-symbols-rounded ds-mirror-rtl`}>chevron_right</span>
                  <span className={`${baseClass}__ellipsis`}>&hellip;</span>
                </li>
              );
            }

            return (
              <li key={index} className={`${baseClass}__item`}>
                {index > 0 && (
                  <span className={`${baseClass}__separator material-symbols-rounded ds-mirror-rtl`} aria-hidden="true">
                    chevron_right
                  </span>
                )}
                {isLast || !item.href ? (
                  <span className={`${baseClass}__current`} aria-current="page">
                    <CrumbIcon name={item.icon} />
                    {item.label}
                  </span>
                ) : (
                  <Link href={item.href} className={`${baseClass}__link`}>
                    <CrumbIcon name={item.icon} />
                    {item.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    );
  },
);

Breadcrumb.displayName = 'Breadcrumb';
