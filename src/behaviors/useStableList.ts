/**
 * Holds a list prop to one reference while its content stays the same, so
 * an effect that measures the DOM runs when the list changes, not when its
 * parent re-renders.
 *
 * A caller that writes `segments={tabs.map(…)}` hands the component a new
 * array on every render. A layout effect keyed on that array then measures
 * on every render too, and a measurement (`offsetWidth`,
 * `getBoundingClientRect`) forces the browser to lay out the whole page
 * first. Measured on the site on 2026-12-07: the home page's chat demo
 * re-rendered its agent rail on every streamed token, SegmentedControl
 * re-placed its pill 25 times a second, and each placement forced a full
 * layout, which held a 144Hz screen to stalls of 80ms and more.
 *
 * `keyOf` names what about an item the measurement depends on (its value,
 * its label, whether it carries an icon). Anything it leaves out can change
 * without the list changing identity, so leave out only what cannot move
 * the DOM the effect measures, and read the live prop, not the held list,
 * wherever those other fields matter.
 *
 *   const drawnSegments = useStableList(segments, (s) => `${s.value}:${s.label}`);
 *   useLayoutEffect(measure, [drawnSegments]);
 */
import { useState } from 'react';

export function useStableList<T>(list: readonly T[], keyOf: (item: T) => string): readonly T[] {
  const key = list.map(keyOf).join('\u0000');
  const [held, setHeld] = useState({ key, list });
  /* Adjusted during render, not in an effect: the new list is the one this
     render draws, so no effect may see the old one for even a frame. */
  if (held.key !== key) {
    setHeld({ key, list });
    return list;
  }
  return held.list;
}
