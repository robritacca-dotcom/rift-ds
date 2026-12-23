'use client';

import React, { useRef, useId } from 'react';
import { IconButton } from '../IconButton/IconButton';
import ReactDOM from 'react-dom';
import './Dialog.css';
import '../../fonts/material-symbols.css';
import '../../behaviors/visually-hidden.css';
import { useMounted } from '../../behaviors/useMounted';
import { useLayer } from '../../behaviors/useLayer';
import { useFocusScope } from '../../behaviors/useFocusScope';
import { useScrollLock } from '../../behaviors/useScrollLock';

/** Props owned by Dialog itself — everything else falls through to the panel. */
type DialogOwnProps = {
  /** Whether the dialog is open */
  open: boolean;
  /** Callback when dialog requests to close */
  onOpenChange: (open: boolean) => void;
  /**
   * Dialog title.
   * Note: this shadows the native `title` tooltip attribute, which Dialog does not expose.
   */
  title: string;
  /**
   * Keeps the title for screen readers only, for a dialog whose body opens
   * with its own headline: a connect or a welcome screen.
   */
  titleHidden?: boolean;
  /** Optional subtitle under the title */
  description?: string;
  /** Dialog body content */
  children?: React.ReactNode;
  /** Optional footer slot — typically a row of Buttons */
  footer?: React.ReactNode;
  /** Panel width */
  size?: 'sm' | 'md' | 'lg';
  /** Whether ESC, backdrop click, and the close button can dismiss */
  dismissible?: boolean;
  /** Accessible name of the close button. */
  closeLabel?: string;
  /**
   * The element that takes focus when the panel opens: a ref to a field or
   * button inside it. Without one, a child that focused itself on mount
   * (`autoFocus`, when the dialog is mounted already open) keeps focus, and
   * otherwise focus lands on the first control, which is the close button.
   * The dialog stays mounted while closed, so `autoFocus` alone cannot move
   * focus on a later open; pass this ref for that.
   */
  initialFocus?: React.RefObject<HTMLElement | null>;
  /** Additional CSS classes — applied to the portal container, not the panel */
  className?: string;
};

export interface DialogProps
  extends DialogOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof DialogOwnProps> {}

/**
 * Dialog component — a general-purpose modal with arbitrary
 * content and an optional footer. Traps focus, restores it on
 * close, locks body scroll, and supports ESC / backdrop / close
 * button dismissal. For confirm/cancel prompts use AlertDialog.
 *
 * Renders through a portal into `document.body`. The forwarded ref and any
 * unrecognised props target the **panel** (the `role="dialog"` element), not the
 * portal container — that is the element worth focusing or measuring.
 */
export const Dialog = React.forwardRef<HTMLDivElement, DialogProps>(
  (
    {
      open,
      onOpenChange,
      title,
      titleHidden = false,
      description,
      children,
      footer,
      size = 'md',
      dismissible = true,
      closeLabel = 'Close dialog',
      initialFocus,
      className = '',
      ...rest
    },
    ref,
  ) => {
    const panelRef = useRef<HTMLDivElement | null>(null);
    const titleId = useId();
    const descId = useId();
    const baseClass = 'ds-dialog';

    /** Keep the internal ref (used by the focus trap) while honouring a forwarded one. */
    const setPanelRef = (node: HTMLDivElement | null) => {
      panelRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    };

    // SSR guard — only render portal on the client
    const mounted = useMounted();

    // Shared overlay behaviors (src/behaviors/): Escape routes through the
    // layer stack so only the topmost overlay answers it; focus is trapped
    // and restored with the page inert behind the panel; the scroll lock is
    // counted, so closing this dialog over another modal keeps its lock.
    // Backdrop dismissal stays below — it is this component's own DOM.
    const layer = useLayer({ open, dismissOnEscape: dismissible, onDismiss: () => onOpenChange(false) });
    // Where focus lands on open: the host's ref, else a child that focused
    // itself on mount (autoFocus), else the scope's own default.
    const resolveInitialFocus = () => {
      if (initialFocus?.current) return initialFocus.current;
      const active = document.activeElement;
      const panel = panelRef.current;
      return active instanceof HTMLElement && panel && panel !== active && panel.contains(active) ? active : null;
    };
    useFocusScope(panelRef, { active: open, initialFocus: resolveInitialFocus });
    useScrollLock(open);

    // A press that began while a menu or popover was open above this layer was
    // that layer's press: it closed the menu, and must not also close this.
    const handleBackdropClick = () => {
      if (dismissible && layer.ownsPress()) onOpenChange(false);
    };

    const containerClasses = [
      baseClass,
      `${baseClass}--${size}`,
      open ? `${baseClass}--open` : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    const dialog = (
      <div className={containerClasses}>
        <div className={`${baseClass}__backdrop`} onClick={handleBackdropClick} />

        <div
          {...rest}
          className={`${baseClass}__panel`}
          ref={setPanelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={description ? descId : rest['aria-describedby']}
          tabIndex={-1}
        >
          <div
            className={[`${baseClass}__header`, dismissible ? '' : `${baseClass}__header--no-close`]
              .filter(Boolean)
              .join(' ')}
          >
            <div className={`${baseClass}__heading`}>
              <h2 className={titleHidden ? `${baseClass}__title ds-visually-hidden` : `${baseClass}__title`} id={titleId}>
                {title}
              </h2>
              {description && (
                <p className={`${baseClass}__description`} id={descId}>
                  {description}
                </p>
              )}
            </div>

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
    return ReactDOM.createPortal(dialog, document.body);
  },
);

Dialog.displayName = 'Dialog';
