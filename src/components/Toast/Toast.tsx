'use client';

import React, { useState, useEffect, useRef, useContext, useCallback, useSyncExternalStore, createContext, type ReactNode } from 'react';
import { MOTION_AUTO_DISMISS_MS, MOTION_EXIT_SYNC_MS } from '../../tokens/motion';

const emptySubscribe = () => () => {};

/* Whether the reader is away from the page: it is hidden, or another window has focus. Read only by a toast that holds while away. */
const subscribeAway = (onChange: () => void) => {
  document.addEventListener('visibilitychange', onChange);
  window.addEventListener('focus', onChange);
  window.addEventListener('blur', onChange);
  return () => {
    document.removeEventListener('visibilitychange', onChange);
    window.removeEventListener('focus', onChange);
    window.removeEventListener('blur', onChange);
  };
};
const readAway = () => document.visibilityState === 'hidden' || !document.hasFocus();
import ReactDOM from 'react-dom';
import './Toast.css';
import '../../fonts/material-symbols.css';
import { mirrorClass } from '../../behaviors/direction';

/* ============================================
   TYPES
   ============================================ */

export interface ToastData {
  /** Unique ID (auto-generated if not provided) */
  id?: string;
  /** Toast title text */
  title?: string;
  /** Toast description / body text */
  description?: string;
  /** Toast variant determines colour and icon */
  variant?: 'info' | 'positive' | 'warning' | 'error' | 'neutral';
  /** Auto-dismiss duration in ms (0 = no auto-dismiss) */
  duration?: number;
  /** Whether the toast can be manually dismissed */
  dismissible?: boolean;
  /** Custom icon override — Material Symbol name (string) or custom element (ReactNode) */
  icon?: string | React.ReactNode;
  /** A control under the text, such as an Undo. One whose control must not leave on a timer sets `duration` to 0. */
  action?: React.ReactNode;
  /** Holds the auto-dismiss timer while the page is hidden or another window has focus, so a toast for something that happened while the reader looked elsewhere waits for them to come back. */
  holdWhileAway?: boolean;
}

export interface ToastProviderProps {
  /** Children that can access the toast context */
  children: ReactNode;
  /** Position of the toast stack */
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';
  /** Maximum number of visible toasts */
  maxToasts?: number;
  /** Accessible name of the toast stack's region landmark */
  regionLabel?: string;
  /** Accessible name of every toast's dismiss button */
  dismissLabel?: string;
}

export interface ToastContextValue {
  /** Add a toast */
  toast: (data: ToastData) => string;
  /** Dismiss a specific toast by ID */
  dismiss: (id: string) => void;
  /** Dismiss all toasts */
  dismissAll: () => void;
}

/* ============================================
   CONTEXT
   ============================================ */

const ToastContext = createContext<ToastContextValue | null>(null);

/**
 * Hook to access the toast API.
 * Must be used within a ToastProvider: it throws without one. Where a
 * provider may be missing (a component shared with a page outside it, or a
 * framework pass that renders a page without its root layout), call
 * `useOptionalToast` instead, which returns null there.
 */
// eslint-disable-next-line react-refresh/only-export-components -- useToast is part of the Toast public API and lives with its provider
export const useToast = (): ToastContextValue => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

/**
 * The toast API when a ToastProvider surrounds the caller, else null: for a
 * component that joins the host's stack if there is one and brings its own
 * if not, and for any caller that may render outside the provider, where
 * `useToast` would throw. Guard the call: `useOptionalToast()?.toast({ ... })`.
 */
// eslint-disable-next-line react-refresh/only-export-components -- part of the Toast public API, beside useToast
export const useOptionalToast = (): ToastContextValue | null => useContext(ToastContext);

/* ============================================
   DEFAULTS
   ============================================ */

const defaultIcons: Record<string, string> = {
  info: 'info',
  positive: 'check_circle',
  warning: 'warning',
  error: 'error',
  neutral: 'info',
};

let toastCounter = 0;

/* ============================================
   INDIVIDUAL TOAST
   ============================================ */

interface ToastItemProps extends Required<Pick<ToastData, 'variant'>> {
  id: string;
  title?: string;
  description?: string;
  dismissible: boolean;
  icon?: string | React.ReactNode;
  action?: React.ReactNode;
  duration: number;
  holdWhileAway: boolean;
  dismissLabel: string;
  onDismiss: (id: string) => void;
}

const ToastItem = ({
  id,
  title,
  description,
  variant,
  dismissible,
  icon,
  action,
  duration,
  holdWhileAway,
  dismissLabel,
  onDismiss,
}: ToastItemProps) => {
  const [exiting, setExiting] = useState(false);
  const [hovered, setPauseTimer] = useState(false);
  const away = useSyncExternalStore(holdWhileAway ? subscribeAway : emptySubscribe, holdWhileAway ? readAway : () => false, () => false);
  const pauseTimer = hovered || away;
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const remainingRef = useRef(duration);
  // Set when the auto-dismiss timer starts; 0 until then
  const startTimeRef = useRef(0);

  const baseClass = 'ds-toast';

  const handleDismiss = useCallback(() => {
    setExiting(true);
    setTimeout(() => onDismiss(id), MOTION_EXIT_SYNC_MS);
  }, [id, onDismiss]);

  // Auto-dismiss timer
  useEffect(() => {
    if (duration <= 0 || pauseTimer) return;

    startTimeRef.current = Date.now();
    timerRef.current = setTimeout(handleDismiss, remainingRef.current);

    return () => {
      clearTimeout(timerRef.current);
      remainingRef.current -= Date.now() - startTimeRef.current;
      if (remainingRef.current < 0) remainingRef.current = 0;
    };
  }, [duration, pauseTimer, handleDismiss]);

  const iconName = icon || defaultIcons[variant];

  const classes = [
    baseClass,
    `${baseClass}--${variant}`,
    exiting ? `${baseClass}--exiting` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={classes}
      // The container is the polite live region, so a non-critical toast
      // carries no live semantics of its own — a second region here would
      // double-announce. Error and warning toasts take role="alert", whose
      // implicit assertive announcement is the one interruption we want.
      role={variant === 'error' || variant === 'warning' ? 'alert' : undefined}
      onMouseEnter={() => setPauseTimer(true)}
      onMouseLeave={() => setPauseTimer(false)}
      onFocus={() => setPauseTimer(true)}
      onBlur={() => setPauseTimer(false)}
    >
      <span
        className={`${baseClass}__icon${typeof iconName === 'string' ? ` material-symbols-rounded ${mirrorClass(iconName)}` : ''}`}
        aria-hidden="true"
      >
        {iconName}
      </span>

      <div className={`${baseClass}__content`}>
        {title && <p className={`${baseClass}__title`}>{title}</p>}
        {description && (
          <p className={`${baseClass}__description`}>{description}</p>
        )}
        {action && <div className={`${baseClass}__action`}>{action}</div>}
      </div>

      {dismissible && (
        <button
          type="button"
          className={`${baseClass}__dismiss`}
          onClick={handleDismiss}
          aria-label={dismissLabel}
        >
          <span className="material-symbols-rounded" aria-hidden="true">
            close
          </span>
        </button>
      )}

      {duration > 0 && (
        <div
          className={`${baseClass}__progress`}
          style={{
            animationDuration: `${duration}ms`,
            animationPlayState: pauseTimer ? 'paused' : 'running',
          }}
        />
      )}
    </div>
  );
};

/* ============================================
   TOAST PROVIDER
   ============================================ */

interface InternalToast extends ToastData {
  id: string;
}

/**
 * ToastProvider wraps your application and provides the
 * toast context. Renders a fixed container that stacks
 * toast notifications.
 */
export const ToastProvider = ({
  children,
  position = 'bottom-right',
  maxToasts = 5,
  regionLabel = 'Notifications',
  dismissLabel = 'Dismiss notification',
}: ToastProviderProps) => {
  const [toasts, setToasts] = useState<InternalToast[]>([]);

  // SSR guard — only render portal on the client
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const toast = useCallback(
    (data: ToastData): string => {
      const id = data.id || `toast-${++toastCounter}`;
      const newToast: InternalToast = {
        ...data,
        id,
        variant: data.variant || 'info',
        duration: data.duration ?? MOTION_AUTO_DISMISS_MS,
        dismissible: data.dismissible ?? true,
      };

      setToasts((prev) => {
        const next = [...prev, newToast];
        if (next.length > maxToasts) {
          return next.slice(next.length - maxToasts);
        }
        return next;
      });

      return id;
    },
    [maxToasts]
  );

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dismissAll = useCallback(() => {
    setToasts([]);
  }, []);

  const baseClass = 'ds-toast-container';

  const containerClasses = [baseClass, `${baseClass}--${position}`].join(' ');

  return (
    <ToastContext.Provider value={{ toast, dismiss, dismissAll }}>
      {children}
      {mounted &&
        ReactDOM.createPortal(
          <div
            className={containerClasses}
            role="region"
            aria-label={regionLabel}
            // The live region lives on this always-mounted container, not on
            // the toasts themselves: a region that enters the DOM together
            // with its text is not reliably announced.
            aria-live="polite"
          >
            {toasts.map((t) => (
              <ToastItem
                key={t.id}
                id={t.id}
                title={t.title}
                description={t.description}
                variant={t.variant || 'info'}
                dismissible={t.dismissible ?? true}
                icon={t.icon}
                action={t.action}
                duration={t.duration ?? MOTION_AUTO_DISMISS_MS}
                holdWhileAway={t.holdWhileAway ?? false}
                dismissLabel={dismissLabel}
                onDismiss={dismiss}
              />
            ))}
          </div>,
          document.body
        )}
    </ToastContext.Provider>
  );
};

/* ============================================
   STANDALONE TOAST (for Storybook previews)
   ============================================ */

/** Props owned by the standalone Toast itself — everything else falls through to its `role="status"` `<div>`. */
type ToastOwnProps = {
  /**
   * Toast title text.
   * Note: this shadows the native `title` tooltip attribute, which Toast does not expose.
   */
  title?: string;
  /** Toast description / body text */
  description?: string;
  /** Toast variant */
  variant?: 'info' | 'positive' | 'warning' | 'error' | 'neutral';
  /** Whether the toast can be manually dismissed. The dismiss button renders only when `onDismiss` is also given */
  dismissible?: boolean;
  /** Custom icon override — Material Symbol name (string) or custom element (ReactNode) */
  icon?: string | React.ReactNode;
  /** A control under the text, such as an Undo. */
  action?: React.ReactNode;
  /** Fires when the dismiss button is pressed. The button renders only when this is given (and `dismissible` is not false); the host owns removing the toast */
  onDismiss?: () => void;
  /** Accessible name of the dismiss button */
  dismissLabel?: string;
  /** Additional CSS classes */
  className?: string;
};

export interface ToastProps
  extends ToastOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof ToastOwnProps | 'role' | 'children'> {}

/**
 * Standalone Toast component for static display.
 * For dynamic toast notifications, use ToastProvider + useToast.
 *
 * The forwarded ref and any unrecognised props target the `role="status"`
 * `<div>`.
 */
export const Toast = React.forwardRef<HTMLDivElement, ToastProps>(
  (
    {
      title,
      description,
      variant = 'info',
      dismissible = true,
      icon,
      action,
      onDismiss,
      dismissLabel = 'Dismiss notification',
      className = '',
      ...rest
    },
    ref,
  ) => {
    const baseClass = 'ds-toast';
    const iconName = icon || defaultIcons[variant];

    const classes = [baseClass, `${baseClass}--${variant}`, className]
      .filter(Boolean)
      .join(' ');

    return (
      <div {...rest} ref={ref} className={classes} role="status">
        <span
          className={`${baseClass}__icon${typeof iconName === 'string' ? ` material-symbols-rounded ${mirrorClass(iconName)}` : ''}`}
          aria-hidden="true"
        >
          {iconName}
        </span>

        <div className={`${baseClass}__content`}>
          {title && <p className={`${baseClass}__title`}>{title}</p>}
          {description && (
            <p className={`${baseClass}__description`}>{description}</p>
          )}
          {action && <div className={`${baseClass}__action`}>{action}</div>}
        </div>

        {dismissible && onDismiss && (
          <button
            type="button"
            className={`${baseClass}__dismiss`}
            onClick={() => onDismiss()}
            aria-label={dismissLabel}
          >
            <span className="material-symbols-rounded" aria-hidden="true">
              close
            </span>
          </button>
        )}
      </div>
    );
  },
);

Toast.displayName = 'Toast';
