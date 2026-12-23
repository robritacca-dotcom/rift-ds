'use client';

import React from 'react';
import { Popover } from '../Popover/Popover';
import { Tooltip } from '../Tooltip/Tooltip';
import { CrumbIcon } from './CrumbIcon';
import { foldTrail } from './foldTrail';

const Chevron = () => (
  <span className="ds-breadcrumb__separator material-symbols-rounded ds-mirror-rtl" aria-hidden="true">
    chevron_right
  </span>
);

/** One level, each way the trail may show it, already drawn by Breadcrumb. */
export interface TrailLevel {
  label: string;
  icon?: React.ReactNode;
  /** In the row. */
  link: React.ReactNode;
  /** In the panel the ellipsis opens. */
  folded: React.ReactNode;
  /** The first level as its icon alone, named by its label. */
  iconLink?: React.ReactNode;
}

/** The ellipsis button and the panel that lists the folded levels. Its own component, so whether it is open goes with it when the row widens. */
function FoldedLevels({ levels, moreLabel }: { levels: TrailLevel[]; moreLabel: string }) {
  const [open, setOpen] = React.useState(false);
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      surface="menu"
      aria-label={moreLabel}
      content={
        /* A link pressed here may open under a trail that stays mounted, so the panel closes with it. */
        <ul className="ds-breadcrumb__folded" onClick={(event) => (event.target as Element).closest('a') && setOpen(false)}>
          {levels.map((item, i) => (
            <li key={i}>{item.folded}</li>
          ))}
        </ul>
      }
    >
      <button type="button" className="ds-breadcrumb__more" aria-label={moreLabel}>
        &hellip;
      </button>
    </Popover>
  );
}

/**
 * The trail on one line (`overflow="collapse"`): the levels that do not fit
 * fold behind an ellipsis button, whose panel lists them as links. Measured
 * from an unseen copy of the labels, drawn by the stylesheet so its words are
 * in no reading order, and measured again as the room or the type changes.
 */
export function BreadcrumbTrail({ levels, maxItems, moreLabel }: { levels: TrailLevel[]; maxItems?: number; moreLabel: string }) {
  const base = 'ds-breadcrumb';
  const rulerRef = React.useRef<HTMLSpanElement>(null);
  const [fold, setFold] = React.useState<{ count: number; first: boolean } | null>(null);
  const least = maxItems !== undefined && maxItems >= 2 ? Math.max(0, levels.length - maxItems) : 0;
  const labels = levels.map((item) => item.label).join('\n');
  const icon = Boolean(levels[0]?.icon);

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
  const to = Math.min(levels.length - 1, 1 + (fold?.count ?? least));
  const hidden = levels.slice(from, to);
  const shown = levels.map((item, i) => ({ item, i })).filter(({ i }) => i < from || i >= to);

  const more = (
    <li key="more" className={`${base}__item ${base}__item--more`}>
      {from > 0 && <Chevron />}
      <FoldedLevels levels={hidden} moreLabel={moreLabel} />
    </li>
  );

  return (
    <>
      <span ref={rulerRef} className={`${base}__ruler`} aria-hidden="true">
        <span className={`${base}__item`}>
          <Chevron />
          <span className={`${base}__more`} />
        </span>
        {levels.map((item, i) => (
          <span key={i} className={`${base}__item`}>
            {i > 0 && <Chevron />}
            <span className={i === levels.length - 1 ? `${base}__current` : `${base}__link`} data-label={item.label}>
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
              {i === levels.length - 1 ? (
                <span className={`${base}__current`} aria-current="page">
                  <CrumbIcon name={item.icon} />
                  {item.label}
                </span>
              ) : i === 0 && iconOnly ? (
                /* A tooltip shows the name the icon stands for; the span takes what it adds, since the link may come from the server. */
                <Tooltip content={item.label} position="bottom">
                  <span>{item.iconLink}</span>
                </Tooltip>
              ) : (
                item.link
              )}
            </li>
            {hidden.length > 0 && from > 0 && i === from - 1 && more}
          </React.Fragment>
        ))}
      </ol>
    </>
  );
}
