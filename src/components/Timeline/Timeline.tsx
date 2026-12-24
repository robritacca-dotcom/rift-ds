import React from 'react';
import './Timeline.css';
import '../../fonts/material-symbols.css';
import { mirrorClass } from '../../behaviors/direction';
import { DEFAULT_LOCALE, formatNumber } from '../../behaviors/locale';
import { Skeleton } from '../Skeleton/Skeleton';

export interface TimelineItem {
  /** Step or event title */
  title: string;
  /** Small line above the title, e.g. a date range or stage tag */
  meta?: string;
  /** Body content under the title */
  description?: React.ReactNode;
  /** Icon shown in the marker (overrides dot/number) — Material Symbol name (string) or custom element (ReactNode) */
  icon?: string | React.ReactNode;
}

/** A single role/position within a company entry (`company` variant). */
export interface TimelineRole {
  /** Role or position title */
  title: string;
  /** Secondary line under the title, e.g. the team, org, or product the role sat in */
  subtitle?: React.ReactNode;
  /** Start of the date range, e.g. "May 2024" (omit for entries with no dates) */
  start?: string;
  /** End of the date range, e.g. "Jan 2026" (ignored when `present` is set) */
  end?: string;
  /** Renders a green "Present" in place of `end` for current roles */
  present?: boolean;
  /** Optional summary paragraph under the role header */
  description?: React.ReactNode;
  /** Optional bullet points; each entry is rendered as an `<li>` */
  bullets?: React.ReactNode[];
}

/** A company/tool entry grouping one or more roles under a logo (`company` variant). */
export interface TimelineCompany {
  /** What the entry groups under, shown beside its marker: a company or tool name, or a day. Pass a Heading to put it in the page's outline. */
  name: React.ReactNode;
  /** The marker at the top of the entry's stem, 32px: a logo image, or an Icon tile. With none, the marker is the plain dot the default layout draws, for a log grouped by day or period. */
  logo?: React.ReactNode;
  /** One or more roles nested under this entry */
  roles?: TimelineRole[];
  /** Anything else the entry holds beside its stem, after any roles: a day's list of changes. */
  content?: React.ReactNode;
}

/** Default variant — a flat sequence of steps/events with dot, badge, or icon markers. */
export interface TimelineDefaultProps {
  /** Which layout the timeline draws. Omitted or `default`: a flat sequence of steps or events with dot, number or icon markers. */
  variant?: 'default';
  /** The entries, in order. Their shape follows `variant`: in the default layout, steps or events (`TimelineItem`). */
  items: TimelineItem[];
  /** `vertical` timeline (default) or `horizontal` stepper */
  orientation?: 'vertical' | 'horizontal';
  /** Number the markers 1..n instead of dots */
  numbered?: boolean;
  /** `compact` sets the titles and descriptions a step smaller and the entries closer, for a panel or a card. Default layout only: the `company` layout has one size. */
  size?: 'default' | 'compact';
  /** The BCP 47 locale the marker numbers are written in, such as `ar-EG`. Defaults to `en-US`. Timeline can render from a Server Component, so it takes the prop alone and reads no LocaleProvider. */
  locale?: string;
  /** Holds placeholder entries, a marker beside two lines, while the entries are being fetched: as many as `items` holds, or three when it is empty. */
  loading?: boolean;
  /** Accessible name announced while `loading`. */
  loadingLabel?: string;
  /** Additional CSS classes */
  className?: string;
}

/** Company variant — grouped roles under a logo, for résumé/pipeline histories. */
export interface TimelineCompanyProps {
  /** `company`: roles grouped under a company logo, for résumé and pipeline histories. */
  variant: 'company';
  /** In the `company` layout, companies with their roles (`TimelineCompany`). */
  items: TimelineCompany[];
  /** Text shown in place of the end date for a role marked `present` */
  presentLabel?: string;
  /** Holds placeholder entries, a marker beside two lines, while the entries are being fetched: as many as `items` holds, or three when it is empty. */
  loading?: boolean;
  /** Accessible name announced while `loading`. */
  loadingLabel?: string;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Timeline props: one of the two variants' own props, plus the native `<ol>`
 * attributes, which reach the list in both variants.
 */
export type TimelineProps = (TimelineDefaultProps | TimelineCompanyProps) &
  Omit<React.ComponentPropsWithoutRef<'ol'>, keyof TimelineDefaultProps | keyof TimelineCompanyProps | 'children'>;

const BASE_CLASS = 'ds-timeline';

const renderRoleDates = (role: TimelineRole, presentLabel: string) => {
  if (!role.start) return null;
  return (
    <span className={`${BASE_CLASS}__role-dates`}>
      {role.start} –{' '}
      {role.present ? (
        <span className={`${BASE_CLASS}__present`}>{presentLabel}</span>
      ) : (
        role.end
      )}
    </span>
  );
};

const CompanyTimeline = React.forwardRef<HTMLOListElement, Extract<TimelineProps, { variant: 'company' }>>(
  // `variant` is the discriminant, not an <ol> attribute, so it is held back from the spread.
  ({ variant: _variant, items, presentLabel = 'Present', className = '', ...rest }, ref) => {
    const classes = [BASE_CLASS, `${BASE_CLASS}--vertical`, `${BASE_CLASS}--company`, className]
      .filter(Boolean)
      .join(' ');

    return (
      <ol {...rest} ref={ref} className={classes}>
        {items.map((company, index) => (
          <li key={index} className={`${BASE_CLASS}__item${company.logo ? '' : ` ${BASE_CLASS}__item--dot`}`}>
            <span className={`${BASE_CLASS}__marker${company.logo ? ` ${BASE_CLASS}__marker--logo` : ''}`} aria-hidden="true">
              {company.logo}
            </span>
            <div className={`${BASE_CLASS}__content`}>
              <span className={`${BASE_CLASS}__company-name`}>{company.name}</span>
              {company.roles && company.roles.length > 0 && <div className={`${BASE_CLASS}__roles`}>
                {company.roles.map((role, roleIndex) => (
                  <div key={`${role.title}-${roleIndex}`} className={`${BASE_CLASS}__role`}>
                    <div className={`${BASE_CLASS}__role-header`}>
                      <h3 className={`${BASE_CLASS}__role-title`}>{role.title}</h3>
                      {renderRoleDates(role, presentLabel)}
                    </div>
                    {role.subtitle && (
                      <p className={`${BASE_CLASS}__role-subtitle`}>{role.subtitle}</p>
                    )}
                    {role.description && (
                      <p className={`${BASE_CLASS}__role-description`}>{role.description}</p>
                    )}
                    {role.bullets && role.bullets.length > 0 && (
                      <ul className={`${BASE_CLASS}__role-bullets`}>
                        {role.bullets.map((bullet, bulletIndex) => (
                          <li key={bulletIndex}>{bullet}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>}
              {company.content}
            </div>
          </li>
        ))}
      </ol>
    );
  },
);

CompanyTimeline.displayName = 'CompanyTimeline';

/**
 * Timeline component — an ordered sequence of steps or events with
 * connected markers. Vertical for histories and process narratives,
 * horizontal for compact steppers. The `company` variant groups one or
 * more roles under a logo marker for résumé/pipeline histories.
 *
 * The forwarded ref and any unrecognised props target the `<ol>` in both
 * variants.
 */
// The defaults sit in the parameter, where docgen reads them for the props
// tables and the published contract. The parameter type names each variant's
// layout props on both, only so they can be destructured before the split.
export const Timeline = React.forwardRef<HTMLOListElement, TimelineProps>((
  {
    orientation = 'vertical',
    numbered = false,
    size = 'default',
    locale = DEFAULT_LOCALE,
    presentLabel = 'Present',
    loading = false,
    loadingLabel = 'Loading',
    className = '',
    ...props
  }: TimelineProps &
    Pick<TimelineDefaultProps, 'orientation' | 'numbered' | 'size' | 'locale'> &
    Pick<TimelineCompanyProps, 'presentLabel'>,
  ref,
) => {
  if (loading) {
    const { variant, items, ...rest } = props;
    const company = variant === 'company';
    /* The marker each entry will have: a logo's place, unless the entry given has none. */
    const logoAt = (index: number) => company && (!items[index] || Boolean((items[index] as TimelineCompany).logo));
    const classes = [
      BASE_CLASS,
      `${BASE_CLASS}--${company ? 'vertical' : orientation}`,
      company && `${BASE_CLASS}--company`,
      `${BASE_CLASS}--loading`,
      className,
    ]
      .filter(Boolean)
      .join(' ');
    return (
      <ol {...rest} ref={ref} className={classes} aria-busy="true">
        {Array.from({ length: items.length || 3 }, (_, index) => (
          <li key={index} className={`${BASE_CLASS}__item${company && !logoAt(index) ? ` ${BASE_CLASS}__item--dot` : ''}`}>
            <span className={`${BASE_CLASS}__marker${logoAt(index) ? ` ${BASE_CLASS}__marker--logo` : ''}`} aria-hidden="true">
              {logoAt(index) && <Skeleton variant="circular" aria-hidden="true" />}
            </span>
            <div className={`${BASE_CLASS}__content ${BASE_CLASS}__content--loading`}>
              {/* One placeholder carries the name; the rest are decoration. */}
              <Skeleton variant="text" width="40%" {...(index === 0 ? { loadingLabel } : { 'aria-hidden': true })} />
              <Skeleton variant="text" width="80%" aria-hidden="true" />
            </div>
          </li>
        ))}
      </ol>
    );
  }

  if (props.variant === 'company') {
    return <CompanyTimeline {...props} presentLabel={presentLabel} className={className} ref={ref} />;
  }

  const { variant: _variant, items, ...rest } = props;

  const classes = [
    BASE_CLASS,
    `${BASE_CLASS}--${orientation}`,
    numbered && `${BASE_CLASS}--numbered`,
    size === 'compact' && `${BASE_CLASS}--compact`,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const renderMarker = (item: TimelineItem, index: number) => {
    if (item.icon) {
      if (typeof item.icon === 'string') {
        return (
          <span className={`material-symbols-rounded ${BASE_CLASS}__marker-icon ${mirrorClass(item.icon)}`} aria-hidden="true">
            {item.icon}
          </span>
        );
      }
      return (
        <span className={`${BASE_CLASS}__marker-icon`} aria-hidden="true">
          {item.icon}
        </span>
      );
    }
    if (numbered) {
      return <span aria-hidden="true">{formatNumber(index + 1, locale)}</span>;
    }
    return null;
  };

  return (
    <ol {...rest} ref={ref} className={classes}>
      {items.map((item, index) => (
        <li key={`${item.title}-${index}`} className={`${BASE_CLASS}__item`}>
          <span
            className={`${BASE_CLASS}__marker${
              item.icon
                ? ` ${BASE_CLASS}__marker--icon`
                : numbered
                  ? ` ${BASE_CLASS}__marker--badge`
                  : ''
            }`}
          >
            {renderMarker(item, index)}
          </span>
          <div className={`${BASE_CLASS}__content`}>
            {item.meta && <span className={`${BASE_CLASS}__meta`}>{item.meta}</span>}
            <span className={`${BASE_CLASS}__title`}>{item.title}</span>
            {item.description && (
              <div className={`${BASE_CLASS}__description`}>{item.description}</div>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
});

Timeline.displayName = 'Timeline';
