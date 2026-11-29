'use client';

import React, {
  useState,
  useEffect,
  useRef,
  useId,
  cloneElement,
  isValidElement,
  type ReactNode,
  type ReactElement,
} from 'react';
import { useLayer } from '../../behaviors/useLayer';
import { useAnchoredPosition } from '../../behaviors/useAnchoredPosition';
import { useTopLayer } from '../../behaviors/useTopLayer';
import { activeModalPanel } from '../../behaviors/useFocusScope';
import { isQuietFocus } from '../../behaviors/quietFocus';
import './Tooltip.css';
import { MOTION_HOVER_SHOW_DELAY_MS, MOTION_HOVER_HIDE_DELAY_MS } from '../../tokens/motion';

type TooltipOwnProps = {
  /** Trigger element */
  children?: ReactNode;
  /**
   * Tooltip text content. Replaces the native `content` attribute, which only
   * means something on a `<meta>` element.
   */
  content: string;
  /** Preferred position. `left` and `right` are screen sides; `start` and `end` follow the reading direction, so `end` opens to the right in English and to the left in Arabic. */
  position?: 'top' | 'bottom' | 'left' | 'right' | 'start' | 'end';
  /** Delay before showing (in ms) */
  showDelay?: number;
  /** Delay before hiding (in ms) */
  hideDelay?: number;
  /** Additional CSS classes */
  className?: string;
};

export interface TooltipProps
  extends TooltipOwnProps,
    Omit<React.ComponentPropsWithoutRef<'span'>, keyof TooltipOwnProps> {}

/** A control inside the trigger whose popup is open: the tooltip stands down for it. */
const POPUP_OPEN = '[aria-expanded="true"][aria-haspopup]:not([aria-haspopup="false"])';

const clamp = (value: number, min: number, max: number) =>
  max < min ? min : Math.min(Math.max(value, min), max);

/**
 * Tooltip component for contextual text labels.
 * Appears on hover or focus with a short delay.
 * Rides the system's floating surface — page background, hairline border,
 * floating shadow — so the bubble stays light in light theme and dark in dark.
 *
 * The panel stays in the trigger's DOM position (so it keeps any theme
 * scoped above it) but paints in the browser's top layer while visible
 * (src/behaviors/useTopLayer), above every z-index on the page, and is
 * `position: fixed`,
 * placed from the trigger's rectangle each time it shows and again on scroll
 * and resize while visible. That is what lets a tooltip inside a scroll
 * container — a bordered table's wrapper, a rail — show whole instead of
 * being clipped at the container's edge. The panel is clamped inside the box
 * it is placed from (the viewport, or the transformed or blurred ancestor
 * that positions it), and the arrow slides along the bubble to stay on the
 * trigger's centre when the clamp moves the bubble off it.
 *
 * A visible tooltip is a layer on the shared dismissal stack
 * (src/behaviors/useLayer): Escape hides it wherever focus is (WCAG 1.4.13),
 * and hides only it, so inside a Dialog the first Escape clears the tooltip
 * and the second closes the Dialog.
 *
 * It stands down for its own trigger's popup. While the trigger has a popup
 * open (`aria-expanded="true"` on a control that declares `aria-haspopup`,
 * which is how Popover, DropdownMenu and the pickers mark theirs), or a
 * modal has opened over it, the tooltip closes and stays closed: the popup
 * says what the control was for, and a tooltip left above it would take the
 * Escape meant for the popup. Nor does it open for focus a modal moved
 * (src/behaviors/quietFocus.ts): the first control of a dialog as it opens,
 * and the opener as it closes.
 */
export const Tooltip = React.forwardRef<HTMLSpanElement, TooltipProps>(
  (
    {
      children,
      content,
      position = 'top',
      showDelay = MOTION_HOVER_SHOW_DELAY_MS,
      hideDelay = MOTION_HOVER_HIDE_DELAY_MS,
      className = '',
      onMouseEnter,
      onMouseLeave,
      onFocus,
      onBlur,
      ...rest
    },
    ref,
  ) => {
    const [visible, setVisible] = useState(false);
    const showTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);
    const hideTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);
    const anchorRef = useRef<HTMLSpanElement | null>(null);
    const panelRef = useRef<HTMLSpanElement | null>(null);
    const tooltipId = useId();

    const baseClass = 'ds-tooltip';

    const setRefs = (node: HTMLSpanElement | null) => {
      anchorRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    };

    // The trigger's own popup is open, or a modal has opened over the
    // trigger: either way the tooltip has nothing left to say.
    const standsDown = () => {
      const anchor = anchorRef.current;
      if (!anchor) return false;
      if (anchor.querySelector(POPUP_OPEN) !== null) return true;
      const modal = activeModalPanel();
      return modal !== null && !modal.contains(anchor);
    };

    const show = () => {
      clearTimeout(hideTimeoutRef.current);
      clearTimeout(showTimeoutRef.current);
      showTimeoutRef.current = setTimeout(() => {
        if (!standsDown()) setVisible(true);
      }, showDelay);
    };

    const dismissNow = () => {
      clearTimeout(showTimeoutRef.current);
      clearTimeout(hideTimeoutRef.current);
      setVisible(false);
    };

    const hide = () => {
      clearTimeout(showTimeoutRef.current);
      hideTimeoutRef.current = setTimeout(() => setVisible(false), hideDelay);
    };

    useEffect(() => {
      return () => {
        clearTimeout(showTimeoutRef.current);
        clearTimeout(hideTimeoutRef.current);
      };
    }, []);

    // While it shows: the moment the trigger's popup opens (the attribute
    // flips) it goes. A pending show is dropped by `standsDown` when its
    // timer fires, and a modal opening takes focus from the trigger, whose
    // blur hides the tooltip as any blur does.
    useEffect(() => {
      if (!visible) return;
      const anchor = anchorRef.current;
      if (!anchor) return;
      const check = () => {
        if (standsDown()) dismissNow();
      };
      const observer = new MutationObserver(check);
      observer.observe(anchor, { attributes: true, subtree: true, attributeFilter: ['aria-expanded'] });
      return () => observer.disconnect();
      // standsDown and dismissNow read refs only.
    }, [visible]);

    // Passive: Escape hides it, but it never stops a press from closing the
    // menu or popover beneath it (useLayer's `passive`).
    useLayer({
      open: visible,
      passive: true,
      onDismiss: dismissNow,
    });

    // Tooltips always paint in the top layer, above every z-index and
    // stacking context (src/behaviors/useTopLayer). Before placement, so the
    // panel is placed from the viewport.
    useTopLayer({ open: visible, panelRef });

    // Placement writes straight onto the panel rather than through state
    // (src/behaviors/useAnchoredPosition): it runs before paint, so the bubble
    // never shows at a stale position, and a scroll or resize costs no render.
    // The arrow follows the trigger's centre along the bubble, held clear of
    // the bubble's corners by twice the gap (half the arrow plus the corner
    // radius).
    useAnchoredPosition({
      open: visible,
      anchorRef,
      panelRef,
      side: position,
      align: 'center',
      gapProperty: '--gap-100',
      onPlace: ({ side, x, y, width, height, anchor }) => {
        const panel = panelRef.current;
        if (!panel) return;
        const gap = parseFloat(getComputedStyle(panel).getPropertyValue('--gap-100')) || 0;
        const inset = gap * 2;
        const arrow =
          side === 'left' || side === 'right'
            ? clamp(anchor.top + anchor.height / 2 - y, inset, height - inset)
            : clamp(anchor.left + anchor.width / 2 - x, inset, width - inset);
        panel.style.setProperty('--ds-tooltip-arrow', `${arrow}px`);
      },
    });

    // Associate the trigger with the tooltip for screen readers. When the
    // child is a single element, put aria-describedby directly on it, after
    // any description the caller already gave it.
    const describedChild = isValidElement(children)
      ? (children as ReactElement<{ 'aria-describedby'?: string }>)
      : null;
    const trigger = describedChild
      ? cloneElement(describedChild, {
          'aria-describedby': [describedChild.props['aria-describedby'], tooltipId].filter(Boolean).join(' '),
        })
      : children;

    const containerClasses = [baseClass, className].filter(Boolean).join(' ');
    const panelClasses = [
      `${baseClass}__panel`,
      `${baseClass}__panel--${position}`,
      visible ? `${baseClass}__panel--visible` : '',
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <span
        {...rest}
        ref={setRefs}
        className={containerClasses}
        onMouseEnter={(event) => {
          onMouseEnter?.(event);
          show();
        }}
        onMouseLeave={(event) => {
          onMouseLeave?.(event);
          hide();
        }}
        onFocus={(event) => {
          onFocus?.(event);
          // Focus a modal moved here is nobody asking what this is.
          if (!isQuietFocus(event.target)) show();
        }}
        onBlur={(event) => {
          onBlur?.(event);
          // Under a modal that has just opened there is no hide delay to wait out.
          if (standsDown()) dismissNow();
          else hide();
        }}
      >
        {trigger}

        {/*
          No aria-hidden toggle: the trigger's aria-describedby points here, and
          show is delayed, so the description must be computable the moment
          focus lands. The panel hides with display:none (accessible-name
          computation includes hidden nodes referenced by IDREF, so the
          description survives), so a hidden panel is never measured or placed.
        */}
        <span
          ref={panelRef}
          className={panelClasses}
          role="tooltip"
          id={tooltipId}
          popover="manual"
        >
          {content}
          <span className={`${baseClass}__arrow`} />
        </span>
      </span>
    );
  },
);

Tooltip.displayName = 'Tooltip';
