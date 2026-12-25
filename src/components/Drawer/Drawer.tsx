'use client';

import React, { useContext, useRef, useId, useSyncExternalStore } from 'react';
import { IconButton } from '../IconButton/IconButton';
import { Breadcrumb, type BreadcrumbItem } from '../Breadcrumb/Breadcrumb';
import { useLinkComponent, type LinkComponent } from '../../behaviors/LinkProvider';
import ReactDOM from 'react-dom';
import './Drawer.css';
import '../../behaviors/direction.css';
import '../../behaviors/visually-hidden.css';
import '../../fonts/material-symbols.css';
import { BREAKPOINT_MOBILE_PX, mediaBelow } from '../../tokens/breakpoints';
import { ShellSeatContext } from '../../behaviors/shellSeat';
import { useOpenPanel } from '../../behaviors/openPanel';
import { useMounted } from '../../behaviors/useMounted';
import { useLayer } from '../../behaviors/useLayer';
import { useFocusScope } from '../../behaviors/useFocusScope';
import { useScrollLock } from '../../behaviors/useScrollLock';

/* A phone has no room beside the page, so a docked panel covers it there. */
const PHONE_QUERY = mediaBelow(BREAKPOINT_MOBILE_PX);
const subscribePhone = (onChange: () => void) => {
  /* A test's DOM may have none: it is never a phone there. */
  if (typeof window.matchMedia !== 'function') return () => {};
  const media = window.matchMedia(PHONE_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};
const readPhone = () => typeof window.matchMedia === 'function' && window.matchMedia(PHONE_QUERY).matches;

/** Props owned by Drawer itself — everything else falls through to the panel. */
type DrawerOwnProps = {
  /** Whether the drawer is open */
  open: boolean;
  /** Callback when the drawer requests to close */
  onOpenChange: (open: boolean) => void;
  /**
   * Drawer title.
   * Note: this shadows the native `title` tooltip attribute, which Drawer does not expose.
   */
  title: string;
  /** Optional subtitle under the title */
  description?: string;
  /**
   * Content shown in place of the title text, such as a site's logo. The
   * `title` still names the dialog, read by assistive tech from a visually
   * hidden heading.
   */
  heading?: React.ReactNode;
  /** A mark for what the panel shows, such as a company's logo or a person's Avatar: it stands before the title, with the description under the title and never under the mark. */
  media?: React.ReactNode;
  /**
   * Controls at the end of the header, before the close button: compact
   * IconButtons, such as one that opens the same content as a full page.
   */
  actions?: React.ReactNode;
  /**
   * The way the reader came to what the panel shows, drawn at the start of
   * the header's row of buttons, as a page's trail sits in the app bar; the
   * title then takes the header's full width under it. Each thing they
   * opened, in order, ending on the one in view. For a panel whose content
   * links on to more content (a client, then one of its invoices), so they
   * can step back. An item with an `href` is a link, drawn through
   * `linkComponent`; the last is the current one. It keeps to one line: the
   * levels that do not fit fold behind an ellipsis button. A trail of one
   * item draws nothing; start it with the page behind the panel for a trail
   * that is always there.
   */
  breadcrumb?: BreadcrumbItem[];
  /** Accessible name of the breadcrumb's landmark, apart from the page's own. */
  breadcrumbLabel?: string;
  /** Accessible name of the button that lists the breadcrumb's folded levels. */
  breadcrumbMoreLabel?: string;
  /**
   * The component the breadcrumb's links render with, such as Next.js's
   * `Link`, or a host's own that opens the item in the panel. Falls back
   * to the nearest LinkProvider, then a plain `<a>`.
   */
  linkComponent?: LinkComponent;
  /** Drawer body content */
  children?: React.ReactNode;
  /** Optional footer slot — typically a row of Buttons */
  footer?: React.ReactNode;
  /**
   * Edge the panel slides in from. `left` and `right` are the screen's
   * edges in any reading direction; `start` and `end` follow it, so a
   * `start` drawer opens on the left in English and on the right in Arabic.
   */
  side?: 'left' | 'right' | 'start' | 'end' | 'top' | 'bottom';
  /** Panel size along the axis it slides on */
  size?: 'sm' | 'md' | 'lg';
  /** Whether ESC, scrim click, and the close button can dismiss */
  dismissible?: boolean;
  /**
   * Whether the drawer takes over the page. `true` (the default) draws the
   * scrim, traps focus, locks scroll and makes the page behind inert. `false`
   * leaves the page live beside the panel, for a detail view that follows a
   * list: no scrim, no trap, and a press outside never closes it. Focus still
   * moves into the panel on open; on close it returns to the opener only if
   * it is still inside the panel. Ignored with `layout="docked"`, which is
   * modal only on a phone.
   */
  modal?: boolean;
  /**
   * How the panel meets the edge. `flush` (the default) runs to the edge with
   * a hairline on the side facing the page; `floating` holds the panel off
   * every edge as a raised, rounded card. `docked` makes it part of the
   * app shell: inside an AppLayout it opens at the far end of the page,
   * under the bar and before a docked chat, and the page gives it the room.
   * It always sits at the `end`, and is modal only on a phone, where it is
   * a page of its own over the whole screen. Outside a shell it floats.
   * A chat that follows the reader (ReaderFocusProvider) names it by its
   * `title` while it is open.
   */
  layout?: 'flush' | 'floating' | 'docked';
  /** Accessible name of the close button. */
  closeLabel?: string;
  /**
   * The element that takes focus when the panel opens: a ref to a field or
   * button inside it. Without one, a child that focused itself on mount
   * (`autoFocus`, when the drawer is mounted already open) keeps focus, and
   * otherwise focus lands on the first control, which is the close button.
   * The drawer stays mounted while closed, so `autoFocus` alone cannot move
   * focus on a later open; pass this ref for that.
   */
  initialFocus?: React.RefObject<HTMLElement | null>;
  /** Additional CSS classes — applied to the portal container, not the panel */
  className?: string;
};

export interface DrawerProps
  extends DrawerOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof DrawerOwnProps> {}

/**
 * Drawer component — an edge-anchored panel that slides in over the page.
 * Shares Dialog's modal semantics (focus trap, focus restore, scroll lock,
 * ESC/scrim dismissal) but is anchored to a viewport edge, which suits
 * filter panels, detail views, and mobile navigation. With `modal={false}`
 * it rests beside a page that stays live.
 *
 * Renders through a portal into `document.body` (docked, into the shell). The forwarded ref and any
 * unrecognised props target the **panel** (the `role="dialog"` element), not the
 * portal container.
 */
export const Drawer = React.forwardRef<HTMLDivElement, DrawerProps>(
  (
    {
      open,
      onOpenChange,
      title,
      description,
      heading,
      media,
      actions,
      breadcrumb,
      breadcrumbLabel = 'Panel breadcrumb',
      breadcrumbMoreLabel = 'Show the levels between',
      linkComponent,
      children,
      footer,
      side: sideProp = 'right',
      size = 'md',
      dismissible = true,
      modal: modalProp = true,
      layout = 'flush',
      closeLabel = 'Close drawer',
      initialFocus,
      className = '',
      ...rest
    },
    ref,
  ) => {
    const Link = useLinkComponent(linkComponent);
    const docked = layout === 'docked';
    const side = docked ? 'end' : sideProp;
    /* Over the whole screen it is all there is, so it holds focus and the page behind it stays put. */
    const phone = useSyncExternalStore(subscribePhone, readPhone, () => false);
    const covers = docked && phone;
    const modal = docked ? covers : modalProp;
    useOpenPanel(docked && open ? title : null);
    const seat = useContext(ShellSeatContext);
    const panelRef = useRef<HTMLDivElement | null>(null);
    const titleId = useId();
    const descId = useId();
    const baseClass = 'ds-drawer';

    /** Keep the internal ref (used by the focus trap) while honouring a forwarded one. */
    const setPanelRef = (node: HTMLDivElement | null) => {
      panelRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    };

    // SSR guard — only render the portal on the client
    const mounted = useMounted();

    // Shared overlay behaviors (src/behaviors/) — see Dialog for the
    // contract. Scrim dismissal stays below: it is this component's own DOM.
    // A non-modal drawer never owns a press, so it sits on the stack as a
    // passive layer: Escape still reaches it, and a press on the live page
    // beside it passes through to whatever is open beneath.
    const layer = useLayer({
      open,
      dismissOnEscape: dismissible,
      onDismiss: () => onOpenChange(false),
      passive: !modal,
      getElements: modal ? undefined : () => [panelRef.current],
    });
    // Where focus lands on open: the host's ref, else a child that focused
    // itself on mount (autoFocus), else the scope's own default.
    const resolveInitialFocus = () => {
      if (initialFocus?.current) return initialFocus.current;
      const active = document.activeElement;
      const panel = panelRef.current;
      if (active instanceof HTMLElement && panel && panel !== active && panel.contains(active)) return active;
      // The header's own actions come before the close button, which keeps the first focus.
      return actions ? (panel?.querySelector<HTMLElement>(`.${baseClass}__close`) ?? null) : null;
    };
    useFocusScope(panelRef, {
      active: open,
      initialFocus: resolveInitialFocus,
      trap: modal,
      inertOutside: modal,
      /* In the shell's seat the page is around the panel, not beside its portal. A chat outside the shell stays live, since it opens over the panel. */
      inertWithin: () => (covers ? (seat?.closest<HTMLElement>('.ds-app-layout') ?? null) : null),
      // The page stays live beside a non-modal drawer, so by the time it
      // closes focus may already be where the reader put it. Only a focus
      // still inside the panel goes back to the opener.
      restoreFocus: modal
        ? true
        : () => {
            const active = document.activeElement;
            if (!(active instanceof HTMLElement) || active === document.body) return null;
            return panelRef.current?.contains(active) ? null : active;
          },
    });
    useScrollLock(open && modal);

    // A press that began while a menu or popover was open above this layer was
    // that layer's press: it closed the menu, and must not also close this.
    const handleScrimClick = () => {
      if (dismissible && layer.ownsPress()) onOpenChange(false);
    };

    const classes = [
      baseClass,
      `${baseClass}--${side}`,
      `${baseClass}--${size}`,
      layout === 'floating' || docked ? `${baseClass}--floating` : '',
      docked && seat ? `${baseClass}--docked` : '',
      docked ? `${baseClass}--phone-page` : '',
      modal ? '' : `${baseClass}--non-modal`,
      open ? `${baseClass}--open` : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    const hasTrail = Boolean(breadcrumb && breadcrumb.length > 1);
    const words = (
      <>
        <h2 className={heading ? 'ds-visually-hidden' : `${baseClass}__title`} id={titleId}>
          {title}
        </h2>
        {heading}
        {description && (
          <p className={`${baseClass}__description`} id={descId}>
            {description}
          </p>
        )}
      </>
    );

    const drawer = (
      <div className={classes} data-state={open ? 'open' : 'closed'}>
        {modal && !covers && <div className={`${baseClass}__scrim`} onClick={handleScrimClick} />}

        {/* data-state is the open state as an attribute, for a consumer's
            styles and tests; the drawer stays mounted so it can slide shut,
            so its presence in the DOM never means it is open. */}
        <div
          {...rest}
          className={`${baseClass}__panel`}
          data-state={open ? 'open' : 'closed'}
          ref={setPanelRef}
          role="dialog"
          aria-modal={modal ? 'true' : undefined}
          aria-labelledby={titleId}
          aria-describedby={description ? descId : rest['aria-describedby']}
          tabIndex={-1}
        >
          <div className={hasTrail ? `${baseClass}__header ${baseClass}__header--trail` : `${baseClass}__header`}>
            {hasTrail && (
              <Breadcrumb
                items={breadcrumb!}
                overflow="collapse"
                moreLabel={breadcrumbMoreLabel}
                linkComponent={Link}
                aria-label={breadcrumbLabel}
                className={`${baseClass}__breadcrumb`}
              />
            )}
            <div className={`${baseClass}__heading`}>
              {media ? (
                <div className={`${baseClass}__lead`}>
                  <div className={`${baseClass}__media`}>{media}</div>
                  <div className={`${baseClass}__text`}>{words}</div>
                </div>
              ) : (
                words
              )}
            </div>

            {actions && <div className={`${baseClass}__actions`}>{actions}</div>}
            {dismissible && (
              <IconButton
                className={`${baseClass}__close`}
                icon="close"
                variant="tertiary"
                size="compact"
                tooltip={false}
                label={closeLabel}
                onClick={() => onOpenChange(false)}
              />
            )}
          </div>

          {children && (
            // Scrollable when content is long; without a tab stop a keyboard
            // user cannot reach that scroll. The initial-focus query below
            // still prefers a real control, so this does not steal focus.
            <div className={`${baseClass}__body`} tabIndex={0}>
              {children}
            </div>
          )}

          {footer && <div className={`${baseClass}__footer`}>{footer}</div>}
        </div>
      </div>
    );

    if (!mounted) return null;
    return ReactDOM.createPortal(drawer, docked && seat ? seat : document.body);
  },
);

Drawer.displayName = 'Drawer';
