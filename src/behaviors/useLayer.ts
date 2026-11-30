'use client';

import { useCallback, useEffect, useRef } from 'react';
import { focusQuietly } from './quietFocus';

/**
 * The dismissal layer stack — the single owner of the document-level Escape
 * and outside-press listeners for every overlay in the library, modal and
 * non-modal alike.
 *
 * Before this existed, each open overlay registered its own document keydown,
 * so Escape over a stacked Dialog-in-Drawer closed both at once, and a
 * popover or menu open inside a Dialog closed together with it. The stack
 * routes each interaction by stack order:
 *
 * - **Escape** goes to the topmost open layer only: it dismisses it, or is
 *   swallowed when that layer is not Escape-dismissible (a lower layer must
 *   never close through a blocking one). One press, one layer. An Escape a
 *   component has already handled (`event.preventDefault()`, say an input
 *   clearing its own text) is left alone. A passive layer on top (a
 *   tooltip, a hover card) still takes Escape first.
 * - **An outside press** walks down from the top: every layer the press
 *   lands outside of, and that opts into light dismiss, closes; the walk
 *   stops at the first layer that contains the press or does not
 *   light-dismiss (a modal, which owns its backdrop). So a press on a
 *   Dialog's body closes the menus open above it and leaves the Dialog. A
 *   `passive` layer (a tooltip) is passed through, never a stop, so a press
 *   on another menu's trigger closes the open menu even while a tooltip
 *   shows over it.
 * - **Backdrop clicks** stay with the modal that draws the backdrop, but a
 *   press that began while another layer was on top was that layer's press:
 *   `ownsPress()` tells the modal so, and it keeps itself open. Without it, a
 *   press on the backdrop closed the open menu at pointerdown and then the
 *   Dialog on click, two layers for one press.
 *
 * - **Focus goes back to the opener.** A popup that closes while focus is
 *   inside it would drop focus to the page, and the next Tab would start
 *   from the top. A layer that names its opener (`returnFocus`) has focus
 *   handed back to it, quietly, when the stack dismisses the layer while
 *   focus is inside its elements. A modal does not need it: the focus scope
 *   restores focus when it closes.
 *
 * Exactly two document listeners exist while any layer is open, and none
 * while the stack is empty. Registration order is stack order: overlays open
 * in the order they are stacked, so stack order and paint order agree
 * without reading z-index.
 */

type LayerOptions = {
  /** The overlay's open state — the layer registers while true. */
  open: boolean;
  /** Called when the stack decides this layer should dismiss. */
  onDismiss?: () => void;
  /** Whether Escape dismisses this layer. Default true. */
  dismissOnEscape?: boolean;
  /**
   * Whether a pointerdown outside `getElements()` dismisses this layer (light
   * dismiss: popovers, menus, listboxes). Default false — modal components
   * keep their own backdrop click handler, which is part of their DOM, and
   * gate it on `ownsPress()`.
   */
  dismissOnOutsidePress?: boolean;
  /**
   * The elements that count as "inside" for outside-press checks — typically
   * the panel and its trigger. Read when `dismissOnOutsidePress` is on, and
   * also to stop the outside-press walk at a layer that contains the press.
   */
  getElements?: () => (HTMLElement | null | undefined)[];
  /**
   * A layer that only listens for Escape and never owns a press: a tooltip,
   * a hover card or a non-modal Drawer. (Not addEventListener's `passive`.)
   * The outside-press walk passes through it to the layers beneath, and it is
   * never the press owner, so a tooltip showing over an open menu (its own
   * trigger hovered, say) never keeps that menu open or a modal's backdrop
   * from closing it. Escape still reaches it first while it is on top.
   */
  passive?: boolean;
  /**
   * The control that opened this layer, for a non-modal popup that takes
   * focus inside itself. When the stack dismisses the layer (Escape, or an
   * outside press) while focus is inside `getElements()` and not already on
   * the opener, focus is handed to it before `onDismiss` runs, quietly, so a
   * Tooltip on the opener stays down. An outside press that lands on
   * something focusable still moves focus there afterwards, as any press does.
   */
  returnFocus?: () => HTMLElement | null | undefined;
};

export type LayerHandle = {
  /**
   * Whether the current press belongs to this layer: it was the topmost
   * layer when the press began (or, outside a press, is topmost now). Gate a
   * backdrop click on it.
   */
  ownsPress: () => boolean;
};

type Layer = { optionsRef: React.RefObject<LayerOptions> };

const layers: Layer[] = [];
let listenersInstalled = false;
/** The topmost layer when the latest press began; read by `ownsPress()`. */
let pressOwner: Layer | null = null;

const contains = (layer: Layer, target: Node) =>
  (layer.optionsRef.current.getElements?.() ?? []).some((el) => el?.contains(target));

/** Dismiss a layer on the stack's behalf, handing focus back to its opener first when it names one and holds the focus. */
const dismiss = (layer: Layer) => {
  const options = layer.optionsRef.current;
  const opener = options.returnFocus?.();
  const focused = document.activeElement;
  if (opener && focused && focused !== document.body && !opener.contains(focused) && contains(layer, focused)) {
    focusQuietly(opener);
  }
  options.onDismiss?.();
};

/**
 * Whether `node` sits inside an open layer that names its elements: a
 * popover, menu or listbox holding focus, or a modal panel. Keyboard
 * shortcuts read it, so a page shortcut never fires while focus is in an
 * overlay that has its own keys.
 */
export const openLayerContains = (node: Node): boolean => layers.some((layer) => contains(layer, node));

/** Whether any layer is open. Escape belongs to the stack while one is, so keyboard shortcuts leave it alone. */
export const hasOpenLayer = (): boolean => layers.length > 0;

/**
 * The stack's Escape: the topmost open layer is dismissed and the key marked
 * handled. Installed on the document while a layer is open; a layer whose
 * keydown would otherwise reach a host first (a drawer inside a chat panel
 * that closes on Escape in its own React handler) calls it from its own
 * keydown, so the stack still decides which layer the key belongs to, and
 * the host sees the key already handled.
 */
export const handleLayerEscape = (event: KeyboardEvent) => {
  if (event.key !== 'Escape' || event.defaultPrevented) return;
  const top = layers[layers.length - 1];
  if (!top) return;
  const options = top.optionsRef.current;
  // A non-dismissible topmost layer swallows Escape by doing nothing: the
  // layers beneath it must not receive it either.
  event.preventDefault();
  if (options.dismissOnEscape === false) return;
  dismiss(top);
};

const handlePointerDown = (event: PointerEvent) => {
  pressOwner = [...layers].reverse().find((layer) => !layer.optionsRef.current.passive) ?? null;
  const target = event.target instanceof Node ? event.target : null;
  if (!target) return;
  // Walk a snapshot: a dismissal can unregister layers mid-walk.
  for (const layer of [...layers].reverse()) {
    const options = layer.optionsRef.current;
    if (options.passive) continue;
    if (!options.dismissOnOutsidePress || contains(layer, target)) break;
    dismiss(layer);
  }
};

const syncListeners = () => {
  if (layers.length > 0 && !listenersInstalled) {
    document.addEventListener('keydown', handleLayerEscape);
    // Capture, so the press owner is recorded before any handler on the page
    // (a modal's backdrop included) sees the press.
    document.addEventListener('pointerdown', handlePointerDown, true);
    listenersInstalled = true;
  } else if (layers.length === 0 && listenersInstalled) {
    document.removeEventListener('keydown', handleLayerEscape);
    document.removeEventListener('pointerdown', handlePointerDown, true);
    listenersInstalled = false;
    pressOwner = null;
  }
};

/**
 * Register an overlay on the dismissal stack while `open` is true. Options
 * are read at event time, so a `dismissOnEscape` toggle takes effect without
 * re-registering (which would wrongly move the layer to the top).
 */
export function useLayer(options: LayerOptions): LayerHandle {
  const optionsRef = useRef(options);
  const layerRef = useRef<Layer | null>(null);
  useEffect(() => {
    optionsRef.current = options;
  });

  const { open } = options;
  useEffect(() => {
    if (!open) return;
    const layer: Layer = { optionsRef };
    layerRef.current = layer;
    layers.push(layer);
    syncListeners();
    return () => {
      const index = layers.indexOf(layer);
      if (index !== -1) layers.splice(index, 1);
      // pressOwner keeps pointing at a layer that closed mid-press on purpose:
      // the click that follows still belongs to it, not to the modal below.
      layerRef.current = null;
      syncListeners();
    };
  }, [open]);

  const ownsPress = useCallback(() => {
    const layer = layerRef.current;
    if (!layer) return false;
    return pressOwner
      ? pressOwner === layer
      : [...layers].reverse().find((entry) => !entry.optionsRef.current.passive) === layer;
  }, []);

  return { ownsPress };
}
