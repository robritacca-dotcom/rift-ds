import React, { useId } from 'react';
import type { LinkComponent } from '../../behaviors/LinkProvider';
import './Widget.css';
import { DEFAULT_LOCALE, formatNumber } from '../../behaviors/locale';
import { WidgetDisclosure } from './WidgetDisclosure';
import { warnOnce } from '../../behaviors/devWarning';
import { Skeleton } from '../Skeleton/Skeleton';
import '../../fonts/material-symbols.css';

/* ============================================
   Widget — the tile
   ============================================ */

/** Props owned by Widget itself — everything else falls through to the root `<section>`. */
type WidgetOwnProps = {
  /** The tile's heading. Also the section's accessible name, unless an `aria-label` is passed. Note: this shadows the native `title` tooltip attribute, which Widget does not expose. */
  title: string;
  /** A quiet figure after the title: how many rows the tile holds, how many are open. */
  count?: number;
  /** Trailing header slot, opposite the title — a compact button, a link, a period label. */
  action?: React.ReactNode;
  /** Heading element for the title, so the tile takes its place in the page's outline. */
  titleAs?: 'h2' | 'h3' | 'h4';
  /** A line of quieter text under the title, saying what the section holds. It also describes the section to a screen reader. */
  description?: React.ReactNode;
  /** A slot under the body, behind a divider: the section's actions (Save, Cancel), a total, a link to everything. */
  footer?: React.ReactNode;
  /** The inset: `default` the tile's own, `compact` a step tighter for dense settings, `none` for a body that runs edge to edge (a table, a map) while the header and footer keep the default inset. */
  padding?: 'default' | 'compact' | 'none';
  /** The body takes the height the tile is given, for a tile stretched beside a taller one: a list that scrolls inside it, a chart that fills it. */
  fill?: boolean;
  /** Let the reader fold the section away: the title becomes a button that shows and hides the body and footer, which leave the tab order and the accessibility tree while hidden. */
  collapsible?: boolean;
  /** Whether a collapsible section is open (controlled). Pair with `onOpenChange`. */
  open?: boolean;
  /** Whether a collapsible section starts open (uncontrolled). Defaults to true. */
  defaultOpen?: boolean;
  /** Called with the new open state when the reader folds or unfolds a collapsible section. */
  onOpenChange?: (open: boolean) => void;
  /** The tile's body: WidgetRows, WidgetGroups, a chart, a figure, a form, anything. */
  children?: React.ReactNode;
  /** The BCP 47 locale the count is written in, such as `ar-EG`. Defaults to `en-US`. This component can render from a Server Component, so it takes the prop alone and reads no LocaleProvider. */
  locale?: string;
  /** Holds three placeholder rows in the body, in place of `children`, while the tile's content is being fetched. The header and footer stay. */
  loading?: boolean;
  /** Accessible name announced while `loading`. */
  loadingLabel?: string;
  /** Additional CSS classes */
  className?: string;
};

export interface WidgetProps
  extends WidgetOwnProps,
    Omit<React.ComponentPropsWithoutRef<'section'>, keyof WidgetOwnProps> {}

/** The title and description widths of the rows a loading tile holds. */
const LOADING_ROW_WIDTHS = [
  ['56%', '36%'],
  ['44%', '52%'],
  ['62%', '30%'],
];

/**
 * Widget — a titled tile for a dashboard or a home screen: a heading with an
 * optional count, then whatever the tile is about. The surface is the
 * system's translucent container behind a hairline, so a board of them sits
 * over an ambient background without going flat. Compose the body from
 * WidgetRow and WidgetGroup for lists, or pass a chart or a figure.
 *
 * Purely presentational: safe to render from a Server Component.
 */
export const Widget = React.forwardRef<HTMLElement, WidgetProps>(
  (
    {
      title,
      count,
      action,
      titleAs: Title = 'h3',
      description,
      footer,
      padding = 'default',
      fill = false,
      collapsible = false,
      open,
      defaultOpen = true,
      onOpenChange,
      children,
      locale = DEFAULT_LOCALE,
      loading = false,
      loadingLabel = 'Loading',
      className = '',
      ...rest
    },
    ref,
  ) => {
    const baseClass = 'ds-widget';
    const body = loading
      ? LOADING_ROW_WIDTHS.map(([title, description], index) => (
          <div key={index} className="ds-widget-row ds-widget-row--loading">
            <span className="ds-widget-row__main">
              {/* One placeholder carries the name; the rest are decoration. */}
              <Skeleton variant="text" width={title} {...(index === 0 ? { loadingLabel } : { 'aria-hidden': true })} />
              <Skeleton variant="text" width={description} aria-hidden="true" />
            </span>
          </div>
        ))
      : children;
    const hasDescription = description != null && description !== false && description !== '';
    const hasFooter = footer != null && footer !== false;
    // useId is one of the hooks a Server Component may call, so the tile
    // stays server-renderable.
    const idBase = useId();
    const descriptionId = hasDescription ? `${idBase}-description` : undefined;
    const countText = count !== undefined ? formatNumber(count, locale) : undefined;

    const classes = [
      baseClass,
      padding !== 'default' && `${baseClass}--padding-${padding}`,
      fill && `${baseClass}--fill`,
      collapsible && `${baseClass}--collapsible`,
      className,
    ]
      .filter(Boolean)
      .join(' ');

    const descriptionNode = hasDescription ? (
      <p className={`${baseClass}__description`} id={descriptionId}>
        {description}
      </p>
    ) : null;
    const footerNode = hasFooter ? <footer className={`${baseClass}__footer`}>{footer}</footer> : null;

    return (
      <section
        aria-label={title}
        aria-describedby={descriptionId}
        {...rest}
        ref={ref}
        className={classes}
      >
        {collapsible ? (
          <WidgetDisclosure
            idBase={idBase}
            title={title}
            titleAs={Title}
            count={countText}
            action={action}
            description={descriptionNode}
            open={open}
            defaultOpen={defaultOpen}
            onOpenChange={onOpenChange}
          >
            <div className={`${baseClass}__body`} aria-busy={loading || undefined}>
              {body}
            </div>
            {footerNode}
          </WidgetDisclosure>
        ) : (
          <>
            <header className={`${baseClass}__header`}>
              <div className={`${baseClass}__heading`}>
                <Title className={`${baseClass}__title`}>
                  {title}
                  {countText !== undefined && <span className={`${baseClass}__count`}>{countText}</span>}
                </Title>
                {descriptionNode}
              </div>
              {action && <span className={`${baseClass}__action`}>{action}</span>}
            </header>
            <div className={`${baseClass}__body`} aria-busy={loading || undefined}>
              {body}
            </div>
            {footerNode}
          </>
        )}
      </section>
    );
  },
);

Widget.displayName = 'Widget';

/* ============================================
   WidgetGroup — a labelled run of rows
   ============================================ */

/** Props owned by WidgetGroup itself — everything else falls through to the root `<div>`. */
type WidgetGroupOwnProps = {
  /** The run's quiet label, e.g. "Waiting on you". */
  label: string;
  /** The rows in this run. */
  children?: React.ReactNode;
  /** Additional CSS classes */
  className?: string;
};

export interface WidgetGroupProps
  extends WidgetGroupOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof WidgetGroupOwnProps> {}

/** WidgetGroup — splits a Widget's rows into labelled runs. */
export const WidgetGroup = React.forwardRef<HTMLDivElement, WidgetGroupProps>(
  ({ label, children, className = '', ...rest }, ref) => {
    const baseClass = 'ds-widget-group';

    return (
      <div
        role="group"
        aria-label={label}
        {...rest}
        ref={ref}
        className={[baseClass, className].filter(Boolean).join(' ')}
      >
        <span className={`${baseClass}__label`} aria-hidden="true">
          {label}
        </span>
        {children}
      </div>
    );
  },
);

WidgetGroup.displayName = 'WidgetGroup';

/* ============================================
   WidgetRow — one line of a tile
   ============================================ */

/** Props owned by WidgetRow itself — everything else falls through to the root element. */
type WidgetRowOwnProps = {
  /** The row's main line. Note: this shadows the native `title` tooltip attribute, which WidgetRow does not expose. */
  title: string;
  /** A quiet second line under the title: who, where, or how much. */
  description?: string;
  /** Leading mark — a StatusDot, a PixelAvatar, an Avatar, a Spinner, an icon. Decorative unless the element names itself. */
  leading?: React.ReactNode;
  /** Trailing fact in the caption face: a date, an amount, a state. */
  meta?: React.ReactNode;
  /** Controls at the row's end, after the meta: an Approve and a Decline button on a request, say. A row with actions is not itself a link or a button, since a control cannot hold others, so it takes no `href` or `onClick`. */
  actions?: React.ReactNode;
  /** Renders the row as a link to this URL. */
  href?: string;
  /** A trailing chevron saying the row goes somewhere, mirrored in a right-to-left context. Defaults to on for a row with `href` and off otherwise; a row whose `onClick` opens a page of its own can turn it on. */
  chevron?: boolean;
  /** Additional CSS classes */
  className?: string;
  /**
   * The component its links render with, such as Next.js's `Link`, so they
   * navigate through the app's router; a plain `<a>` when unset. This
   * component can render on the server, so it never reads a LinkProvider:
   * pass the prop even under one.
   */
  linkComponent?: LinkComponent;
};

export interface WidgetRowProps
  extends WidgetRowOwnProps,
    Omit<React.HTMLAttributes<HTMLElement>, keyof WidgetRowOwnProps> {}

/**
 * WidgetRow — one line inside a Widget: a leading mark, a title over an
 * optional description, and a trailing fact. It is a link when given an
 * `href`, a button when given an `onClick`, and a plain row otherwise, so a
 * list only offers a target where there is somewhere to go.
 */
export const WidgetRow = React.forwardRef<HTMLElement, WidgetRowProps>(
  ({ title, description, leading, meta, actions, href, chevron, className = '', onClick, linkComponent, ...rest }, ref) => {
    const baseClass = 'ds-widget-row';
    const Link = linkComponent ?? 'a';
    const hasActions = actions != null && actions !== false;
    if (hasActions && (href || onClick)) {
      warnOnce('WidgetRow: a row with `actions` takes no `href` or `onClick`, since a control cannot hold others. They are ignored.');
    }
    const interactive = !hasActions && Boolean(href || onClick);

    const classes = [baseClass, interactive ? `${baseClass}--interactive` : '', className]
      .filter(Boolean)
      .join(' ');

    const content = (
      <>
        {leading && <span className={`${baseClass}__leading`}>{leading}</span>}
        <span className={`${baseClass}__main`}>
          <span className={`${baseClass}__title`}>{title}</span>
          {description && <span className={`${baseClass}__description`}>{description}</span>}
        </span>
        {meta !== undefined && meta !== null && (
          <span className={`${baseClass}__meta`}>{meta}</span>
        )}
        {hasActions && <span className={`${baseClass}__actions`}>{actions}</span>}
        {interactive && (chevron ?? Boolean(href)) && (
          <span className={`${baseClass}__chevron material-symbols-rounded ds-mirror-rtl`} aria-hidden="true">
            chevron_right
          </span>
        )}
      </>
    );

    if (interactive && href) {
      return (
        <Link
          {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
          ref={ref as React.Ref<HTMLAnchorElement>}
          href={href}
          className={classes}
          onClick={onClick as React.MouseEventHandler<HTMLAnchorElement> | undefined}
        >
          {content}
        </Link>
      );
    }

    if (interactive && onClick) {
      return (
        <button
          {...(rest as React.ButtonHTMLAttributes<HTMLButtonElement>)}
          ref={ref as React.Ref<HTMLButtonElement>}
          type="button"
          className={classes}
          onClick={onClick as React.MouseEventHandler<HTMLButtonElement>}
        >
          {content}
        </button>
      );
    }

    return (
      <div {...rest} ref={ref as React.Ref<HTMLDivElement>} className={classes}>
        {content}
      </div>
    );
  },
);

WidgetRow.displayName = 'WidgetRow';

/* ============================================
   WidgetGrid — a board of tiles
   ============================================ */

/** Props owned by WidgetGrid itself — everything else falls through to the root `<div>`. */
type WidgetGridOwnProps = {
  /** The most columns the board runs to. It folds to fewer as its own width narrows. */
  columns?: 1 | 2 | 3;
  /** The Widgets on the board, in reading order: they fill the first column, then the next. */
  children?: React.ReactNode;
  /** Additional CSS classes */
  className?: string;
};

export interface WidgetGridProps
  extends WidgetGridOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof WidgetGridOwnProps> {}

/**
 * WidgetGrid — lays Widgets out as a board. Tiles of different heights pack
 * into columns with no holes beside the tall ones, and the board folds to
 * fewer columns as it narrows, with no breakpoint to configure.
 */
export const WidgetGrid = React.forwardRef<HTMLDivElement, WidgetGridProps>(
  ({ columns = 2, children, className = '', ...rest }, ref) => {
    const baseClass = 'ds-widget-grid';

    return (
      <div
        {...rest}
        ref={ref}
        className={[baseClass, `${baseClass}--columns-${columns}`, className]
          .filter(Boolean)
          .join(' ')}
      >
        {children}
      </div>
    );
  },
);

WidgetGrid.displayName = 'WidgetGrid';
