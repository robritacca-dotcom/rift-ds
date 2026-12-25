'use client';

import { useEffect, useRef } from 'react';
import { getFocusable, getInitialFocus } from './focusable';
import { focusQuietly } from './quietFocus';

/**
 * Focus containment for modal overlays: initial focus, Tab wrapping, focus
 * restore, and background isolation. The initial focus and the restore are
 * moved quietly (src/behaviors/quietFocus.ts), so a Tooltip on the control
 * that receives them does not open.
 *
 * Restore is guarded twice. The element that opened a dialog can be gone by
 * the time it closes (a row the dialog itself deleted), and it can still be in
 * the document but hidden: a button inside a popover that closed underneath
 * the dialog sits in a `display: none` panel, and `.focus()` on it silently
 * drops focus to `<body>`. A detached element is skipped; a hidden one hands
 * focus to the first visible control of its nearest visible ancestor, which
 * for a closed popover is its trigger. It also runs when the component
 * unmounts while open, which the per-component implementations this replaced
 * never handled.
 *
 * Background isolation uses `inert`, not `aria-hidden`: a JS focus trap only
 * fences the Tab key, while a screen reader's virtual cursor walks the page
 * behind the dialog freely. `inert` closes all three doors at once —
 * assistive-tech traversal, focusability, and pointer events. Scopes stack:
 * only the topmost active scope's overlay is interactive, and closing it
 * hands the page back to the scope below, not to the whole document. The
 * inert set is recomputed only when a scope activates or deactivates, so a
 * portal that mounts *while* a modal is open (a toast, say) is not inerted
 * until the stack next changes — under `aria-modal` that content is outside
 * the dialog's world anyway. Live regions are never inerted: a toast region
 * (`aria-live`, a direct child of the body) must keep announcing, and keep
 * its actions pressable, while a modal is open.
 */

type FocusScopeOptions = {
  /** Whether the scope is active — the overlay's open state. */
  active: boolean;
  /** Wrap Tab / Shift+Tab within the scope. Default true. */
  trap?: boolean;
  /**
   * Restore focus on deactivate. Default true: the previously focused
   * element, or its nearest visible stand-in. A function names the target
   * instead, read at the moment of closing, for a host that knows better
   * than the opener: a table whose row deleted itself from this dialog
   * sends focus to the next row rather than the table's first control. A
   * function that returns null falls back to the default.
   */
  restoreFocus?: boolean | (() => HTMLElement | null);
  /**
   * Where initial focus lands. Defaults to the first visible real control,
   * then the first focusable of any kind, then the container itself.
   */
  initialFocus?: () => HTMLElement | null;
  /** Make everything outside the scope inert while active. Default true. It may change while the scope is active: a panel that starts to cover the page takes focus and isolates it then. */
  inertOutside?: boolean;
  /**
   * For a panel drawn inside the app rather than in a portal of its own: the
   * element around it whose other contents are the page it covers. Everything
   * in it beside the panel's own ancestors is made inert as well.
   */
  inertWithin?: () => HTMLElement | null;
};

type InertScope = { panel: HTMLElement; within?: () => HTMLElement | null };

const inertScopes: InertScope[] = [];
/** Elements this module made inert — never touches a consumer's own `inert`. */
const inerted = new Set<HTMLElement>();

/** What a scope may isolate: the body's children, what stands beside a panel inside the app, and whatever an earlier scope left inert. */
const candidates = (scope: InertScope | undefined, root: HTMLElement | null): Element[] => {
  const found = new Set<Element>([...document.body.children, ...inerted]);
  if (scope && root?.contains(scope.panel)) {
    for (let el: HTMLElement | null = scope.panel; el && el !== root; el = el.parentElement) {
      for (const sibling of el.parentElement?.children ?? []) if (sibling !== el) found.add(sibling);
    }
  }
  return [...found];
};

const applyInert = () => {
  const top = inertScopes[inertScopes.length - 1];
  const root = top?.within?.() ?? null;
  for (const child of candidates(top, root)) {
    if (!(child instanceof HTMLElement)) continue;
    if (child.tagName === 'SCRIPT' || child.tagName === 'STYLE') continue;
    if (child.hasAttribute('aria-live')) continue;
    const shouldBeInert = top !== undefined && !child.contains(top.panel) && (child.parentElement === document.body || Boolean(root?.contains(child)));
    if (shouldBeInert && !child.inert) {
      child.inert = true;
      inerted.add(child);
    } else if (!shouldBeInert && inerted.has(child)) {
      child.inert = false;
      inerted.delete(child);
    }
  }
  // Anything left inert but detached from the body (a removed portal) has no
  // effect; drop the bookkeeping once the stack empties.
  if (top === undefined && inerted.size > 0) {
    for (const el of inerted) el.inert = false;
    inerted.clear();
  }
};

/**
 * The panel of the topmost modal scope that isolates the page, or null when
 * none is open. Keyboard shortcuts read it: while a modal is open, only the
 * shortcuts that live inside it (or are global) may fire.
 */
export const activeModalPanel = (): HTMLElement | null =>
  inertScopes[inertScopes.length - 1]?.panel ?? null;

const isVisible = (el: HTMLElement) => el.getClientRects().length > 0;

/** Where focus goes back to on close: the opener, or the nearest visible stand-in for it. */
const restoreTarget = (previous: HTMLElement): HTMLElement | null => {
  if (!document.contains(previous)) return null;
  // A disabled opener is in the page and drawn, yet takes no focus: an action that switched itself off while its dialog was open.
  if (isVisible(previous) && !previous.matches(':disabled')) return previous;
  for (let el = previous.parentElement; el && el !== document.body; el = el.parentElement) {
    if (!isVisible(el)) continue;
    const standIn = getFocusable(el)[0];
    if (standIn) return standIn;
  }
  return null;
};

export function useFocusScope(
  ref: React.RefObject<HTMLElement | null>,
  options: FocusScopeOptions,
): void {
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  const scopeRef = useRef<InertScope | null>(null);
  const { active } = options;
  const isolates = options.inertOutside !== false;
  useEffect(() => {
    if (!active) return;
    const panel = ref.current;
    if (!panel) return;

    const previousFocus = document.activeElement as HTMLElement | null;

    // At effect time the panel can still be computed `visibility: hidden` —
    // the open transition has not started — and focusing a hidden element is
    // a silent no-op. Retry across a few frames until the focus takes; the
    // element is re-resolved per attempt because visibility gates what the
    // focusable query can see.
    let focusRaf = 0;
    let focusAttempts = 0;
    const tryInitialFocus = () => {
      const initial = optionsRef.current.initialFocus?.() ?? getInitialFocus(panel) ?? panel;
      // Quietly: nobody tabbed here, so a tooltip on this control stays down
      // (src/behaviors/quietFocus.ts).
      focusQuietly(initial);
      if (document.activeElement === initial) return;
      focusAttempts += 1;
      if (focusAttempts < 5) focusRaf = requestAnimationFrame(tryInitialFocus);
    };
    tryInitialFocus();

    const scope: InertScope = { panel, within: () => optionsRef.current.inertWithin?.() ?? null };
    scopeRef.current = scope;
    if (optionsRef.current.inertOutside !== false) {
      inertScopes.push(scope);
      applyInert();
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || optionsRef.current.trap === false) return;
      const focusable = getFocusable(panel);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      cancelAnimationFrame(focusRaf);
      document.removeEventListener('keydown', handleKeyDown);
      scopeRef.current = null;
      const index = inertScopes.indexOf(scope);
      if (index !== -1) {
        inertScopes.splice(index, 1);
        applyInert();
      }
      const restore = optionsRef.current.restoreFocus;
      const chosen = typeof restore === 'function' ? restore() : null;
      const back = chosen ?? (restore !== false && previousFocus ? restoreTarget(previousFocus) : null);
      // Quietly, like the initial focus: the opener's tooltip stays down.
      if (back) focusQuietly(back);
    };
  }, [active, ref]);

  // Whether it isolates the page can change while it is open (a docked panel
  // covers the page once the window is a phone's). The scope above settled it
  // for the open itself, so then this finds nothing to do.
  useEffect(() => {
    const scope = scopeRef.current;
    if (!active || !scope) return;
    const index = inertScopes.indexOf(scope);
    if (isolates === (index !== -1)) return;
    if (!isolates) {
      inertScopes.splice(index, 1);
      applyInert();
      return;
    }
    if (!scope.panel.contains(document.activeElement)) focusQuietly(getInitialFocus(scope.panel) ?? scope.panel);
    inertScopes.push(scope);
    applyInert();
  }, [active, isolates]);
}
