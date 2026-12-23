'use client';

import React from 'react';
import type { LinkComponent } from '../../behaviors/LinkProvider';
import { Popover } from '../Popover/Popover';
import { Tooltip } from '../Tooltip/Tooltip';
import type { BreadcrumbItem } from './Breadcrumb';
import { foldTrail } from './foldTrail';

const Chevron = () => (
  <span className="ds-breadcrumb__separator material-symbols-rounded ds-mirror-rtl" aria-hidden="true">
    chevron_right
  </span>
);

/** A level's icon, before its label. */
export const CrumbIcon = ({ name }: { name?: React.ReactNode }) =>
  typeof name === 'string' && name ? (
    <span className="ds-breadcrumb__icon material-symbols-rounded" aria-hidden="true">
      {name}
    </span>
  ) : name ? (
    <span className="ds-breadcrumb__icon ds-breadcrumb__icon--mark" aria-hidden="true">
      {name}
    </span>
  ) : null;

/**
 * The trail on one line (`overflow="collapse"`): the levels that do not fit
 * fold behind an ellipsis button, whose panel lists them as links. Measured
 * from an unseen copy of the labels, drawn by the stylesheet so its words are
 * in no reading order, and measured again as the room or the type changes.
 */
export function BreadcrumbTrail({ items, maxItems, linkComponent, moreLabel }: { items: BreadcrumbItem[]; maxItems?: number; linkComponent?: LinkComponent; moreLabel: string }) {
  const Link = linkComponent ?? 'a';
  const base = 'ds-breadcrumb';
  const rulerRef = React.useRef<HTMLSpanElement>(null);
  const [fold, setFold] = React.useState<{ count: number; first: boolean } | null>(null);
  const [open, setOpen] = React.useState(false);
  const least = maxItems !== undefined && maxItems >= 2 ? Math.max(0, items.length - maxItems) : 0;
  const labels = items.map((item) => item.label).join('\n');
  const icon = Boolean(items[0]?.icon);

  React.useLayoutEffect(() => {
    const ruler = rulerRef.current;
    if (!ruler) return;
    const measure = () => {
      const [more, ...widths] = [...ruler.children].map((child) => child.getBoundingClientRect().width);
      if (!ruler.clientWidth) return;
      const next = foldTrail(widths, more, ruler.clientWidth, least, icon);
      setFold((was) => (was && was.count === next.count && was.first === next.first ? was : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(ruler);
    for (const child of ruler.children) observer.observe(child);
    return () => observer.disconnect();
  }, [labels, least, icon]);

  /* The first level, folded: to its icon when it has one, else behind the ellipsis with the rest. */
  const iconOnly = Boolean(fold?.first && icon);
  const from = fold?.first && !icon ? 0 : 1;
  const to = Math.min(items.length - 1, 1 + (fold?.count ?? least));
  const hidden = items.slice(from, to);
  const shown = items.map((item, i) => ({ item, i })).filter(({ i }) => i < from || i >= to);

  /* Every level is a link or plain text, wherever it is drawn. */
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
  /* The first level as its icon alone, named by its label, which a tooltip shows. */
  const iconLevel = (item: BreadcrumbItem) => (
    <Tooltip content={item.label} position="bottom">
      {item.href ? (
        <Link href={item.href} className={`${base}__link ${base}__link--icon`} aria-label={item.label}>
          <CrumbIcon name={item.icon} />
        </Link>
      ) : (
        <span className={`${base}__link ${base}__link--icon`} role="img" aria-label={item.label}>
          <CrumbIcon name={item.icon} />
        </span>
      )}
    </Tooltip>
  );
  const more = (
    <li key="more" className={`${base}__item ${base}__item--more`}>
      {from > 0 && <Chevron />}
      <Popover
        open={open}
        onOpenChange={setOpen}
        surface="menu"
        aria-label={moreLabel}
        content={
          /* A link pressed here may open under a trail that stays mounted, so the panel closes with it. */
          <ul className={`${base}__folded`} onClick={(event) => (event.target as Element).closest('a') && setOpen(false)}>
            {hidden.map((item, i) => (
              <li key={i}>{level(item, `${base}__folded-link`)}</li>
            ))}
          </ul>
        }
      >
        <button type="button" className={`${base}__more`} aria-label={moreLabel}>
          &hellip;
        </button>
      </Popover>
    </li>
  );

  return (
    <>
      <span ref={rulerRef} className={`${base}__ruler`} aria-hidden="true">
        <span className={`${base}__item`}>
          <Chevron />
          <span className={`${base}__more`} />
        </span>
        {items.map((item, i) => (
          <span key={i} className={`${base}__item`}>
            {i > 0 && <Chevron />}
            <span className={i === items.length - 1 ? `${base}__current` : `${base}__link`} data-label={item.label}>
              <CrumbIcon name={item.icon} />
            </span>
          </span>
        ))}
      </span>
      <ol className={`${base}__list`} data-measured={fold ? '' : undefined}>
        {hidden.length > 0 && from === 0 && more}
        {shown.map(({ item, i }) => (
          <React.Fragment key={i}>
            <li className={`${base}__item`}>
              {i > 0 && <Chevron />}
              {i === items.length - 1 ? (
                <span className={`${base}__current`} aria-current="page">
                  <CrumbIcon name={item.icon} />
                  {item.label}
                </span>
              ) : i === 0 && iconOnly ? (
                iconLevel(item)
              ) : (
                level(item, `${base}__link`)
              )}
            </li>
            {hidden.length > 0 && from > 0 && i === from - 1 && more}
          </React.Fragment>
        ))}
      </ol>
    </>
  );
}
