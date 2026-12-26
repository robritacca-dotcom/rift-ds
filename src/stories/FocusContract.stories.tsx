import React from 'react';
import { createRoot } from 'react-dom/client';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { composeStories } from '@storybook/react-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import registry from '../components/registry.json';
import pinned from './focus-contract-pins.json';

/**
 * The focus contract. The keyboard contract beside this file holds what a
 * key does; this one holds what a keyboard user can see and where they are
 * left. axe cannot see either, and until 2026-11-30 nothing did: a Slider
 * shipped with no focus indicator at all, a stacked table left tab stops
 * nobody could see, and a popover's Escape dropped focus to the page.
 *
 * One story per registry category mounts the Default story of every
 * component in it and, for each tab stop the story renders:
 *
 *   indicator   focusing it from the keyboard changes something a person
 *               can see: an outline, a box-shadow, a border or a fill, on
 *               the element itself, on a wrapper (a field's shell), on the
 *               mark beside a hidden native input, or on a pseudo-element.
 *   covered     it can be scrolled into view, and the element drawn at its
 *               centre is the stop itself or part of it: nothing clips it,
 *               and no sticky bar or overlay sits on top of it.
 *   focus-lost  pressing it (Enter on a button, for the first PRESS_LIMIT
 *               buttons) does not leave focus on the page body, which is
 *               what happens when a control removes or disables itself
 *               without saying where focus goes.
 *
 * It reads computed styles and hit-tests, so it holds what the browser
 * drew, where the validators (scripts/validate-focus-outlines.mjs,
 * scripts/validate-component-families.mjs) hold only that a rule is
 * written. It does not judge contrast: scripts/validate-theme-presets.mjs
 * holds the ring's.
 *
 * What it does not reach: anything a Default story does not render (a
 * popup's contents while it is closed, an error state, a phone layout).
 * Each component's own stories hold those.
 *
 * focus-contract-pins.json is the list of gaps the contract found on its
 * first run, keyed "<Component>|<check>" with the reason each is still
 * open. A pinned gap does not fail; a new one does, and so does a pin whose
 * gap has closed, so the list only shrinks. Fixing a gap is removing its
 * pin in the same change.
 */

type Check = 'indicator' | 'covered' | 'focus-lost';
const CHECKS: Check[] = ['indicator', 'covered', 'focus-lost'];
/** How many stops of one story are inspected, and how many buttons pressed. */
const STOP_LIMIT = 12;
const PRESS_LIMIT = 3;

type Entry = { name: string; category: string };
const components = (registry.components as unknown[]).filter((c): c is Entry => typeof c === 'object' && c !== null);
const pins = pinned.pins as Record<string, string>;

type StoryModule = Parameters<typeof composeStories>[0];
const storyModules = import.meta.glob<StoryModule>('../components/**/*.stories.{ts,tsx}', { eager: true });
const storiesFor = (name: string) =>
  Object.entries(storyModules).find(([path]) => /\/(\w+)\.stories\.tsx?$/.exec(path)?.[1] === name)?.[1];

const TABBABLE =
  'button:not([disabled]), a[href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

const shown = (el: Element) =>
  el.isConnected && !el.closest('[inert], [aria-hidden="true"], [hidden]') && el.checkVisibility({ visibilityProperty: true });

const describe = (el: Element) => {
  const role = el.getAttribute('role');
  const name = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 24);
  return `<${el.tagName.toLowerCase()}${role ? ` role=${role}` : ''}${el.className && typeof el.className === 'string' ? `.${el.className.split(/\s+/)[0]}` : ''}>${name ? ` "${name}"` : ''}`;
};

/** The story's tab stops, in document order: one per radio group, as Tab visits them. */
const stopsIn = (host: HTMLElement) => {
  const radios = new Set<string>();
  return [...host.querySelectorAll<HTMLElement>(TABBABLE)].filter((el) => {
    if (!shown(el) || el.getAttribute('aria-disabled') === 'true') return false;
    if (el instanceof HTMLInputElement && el.type === 'radio' && el.name) {
      if (radios.has(el.name)) return false;
      const group = host.querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${CSS.escape(el.name)}"]`);
      const checked = [...group].find((radio) => radio.checked);
      if (checked && checked !== el) return false;
      radios.add(el.name);
    }
    return true;
  });
};

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));

/** What a person could see change, for one element or pseudo-element. */
const paint = (el: Element, pseudo?: string) => {
  const style = getComputedStyle(el, pseudo);
  if (pseudo && (style.content === 'none' || style.content === 'normal')) return '';
  const outline =
    style.outlineStyle === 'none' || parseFloat(style.outlineWidth) === 0 || style.outlineColor === 'rgba(0, 0, 0, 0)'
      ? 'none'
      : `${style.outlineWidth} ${style.outlineStyle} ${style.outlineColor}`;
  const sides = ['Top', 'Right', 'Bottom', 'Left'] as const;
  const border = sides
    .map((side) => {
      const width = style[`border${side}Width`];
      return style[`border${side}Style`] === 'none' || parseFloat(width) === 0 ? 'none' : `${width} ${style[`border${side}Color`]}`;
    })
    .join('|');
  return [outline, style.boxShadow, border, style.backgroundColor, style.backgroundImage, pseudo ? style.opacity : '', style.textDecorationLine].join(';');
};

/**
 * Everything near a stop that could carry its indicator: the stop, the
 * wrappers around it up to the story's host, its siblings (the drawn mark
 * beside a hidden native input) and its own children, each with its
 * ::before and ::after.
 */
const neighbourhood = (el: HTMLElement, host: HTMLElement) => {
  const nodes = new Set<Element>([el, ...el.children]);
  for (let up = el.parentElement, depth = 0; up && up !== host && depth < 6; up = up.parentElement, depth += 1) {
    nodes.add(up);
    if (depth === 0) for (const sibling of up.children) nodes.add(sibling);
  }
  return [...nodes];
};
const snapshot = (nodes: Element[]) => nodes.map((node) => [paint(node), paint(node, '::before'), paint(node, '::after')].join('§'));

/** The box a person sees for a stop: itself, or the label or wrapper around a visually hidden native input. */
const visibleBox = (el: HTMLElement) => {
  const rect = el.getBoundingClientRect();
  if (rect.width > 2 && rect.height > 2 && getComputedStyle(el).opacity !== '0') return el;
  return (el.closest('label') as HTMLElement | null) ?? el.parentElement ?? el;
};

/** `scope` is where the story's controls are: the host, or the open modal a story portals out of it. */
type Mounted = { host: HTMLElement; scope: HTMLElement; unmount: () => void };
const MODAL = '[role="dialog"][aria-modal="true"], [role="alertdialog"]';
const mount = async (Story: React.ComponentType): Promise<Mounted> => {
  const host = document.createElement('div');
  host.style.cssText = 'position: fixed; inset: 0; overflow: auto; padding: 16px; background: var(--color-bg-page-primary);';
  // A press on a submit button must not navigate the test page away.
  host.addEventListener('submit', (event) => event.preventDefault());
  host.addEventListener('click', (event) => {
    if ((event.target as Element | null)?.closest?.('a[href]')) event.preventDefault();
  });
  document.body.appendChild(host);
  const root = createRoot(host);
  const unmount = () => {
    root.unmount();
    host.remove();
  };
  try {
    root.render(<Story />);
    await waitFor(() => {
      if (!host.firstElementChild && !document.querySelector(MODAL)) throw new Error('the story rendered nothing');
    });
    await nextFrame();
  } catch (error) {
    unmount();
    throw error;
  }
  const modal = [...document.querySelectorAll<HTMLElement>(MODAL)].find((el) => !host.contains(el) && shown(el));
  return { host, scope: modal ?? host, unmount };
};

/** Runs the three checks against one component's Default story; returns what failed, per check. */
const audit = async (name: string): Promise<Record<Check, string[]>> => {
  const found: Record<Check, string[]> = { indicator: [], covered: [], 'focus-lost': [] };
  const stories = storiesFor(name);
  if (!stories) return found;
  const composed = composeStories(stories) as Record<string, React.ComponentType>;
  const Story = composed['Default' in composed ? 'Default' : Object.keys(composed)[0]];

  let mounted = await mount(Story);
  let buttons = 0;
  try {
    const stops = stopsIn(mounted.scope).slice(0, STOP_LIMIT);
    // A key press first, so the focus that follows is keyboard focus.
    await userEvent.keyboard('{Shift}');
    for (const el of stops) {
      if (!el.isConnected || !shown(el)) continue;
      const nodes = neighbourhood(el, mounted.scope);
      (document.activeElement as HTMLElement | null)?.blur?.();
      await nextFrame();
      const resting = snapshot(nodes);
      el.focus({ preventScroll: true });
      await nextFrame();
      if (document.activeElement !== el) continue; // focus was handed on (a roving set, a composite)
      if (snapshot(nodes).every((value, index) => value === resting[index])) found.indicator.push(describe(el));

      el.scrollIntoView({ block: 'center', inline: 'center' });
      const box = visibleBox(el);
      // A stop that takes no pointer (a marker on a globe's far side) cannot be hit-tested: left to its own stories.
      if (getComputedStyle(box).pointerEvents === 'none') continue;
      const rect = box.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const inView = x >= 0 && y >= 0 && x <= window.innerWidth && y <= window.innerHeight;
      const hit = inView ? document.elementFromPoint(x, y) : null;
      if (!hit) found.covered.push(`${describe(el)} cannot be scrolled into view`);
      // A group inside a drawing has no box of its own to hit: its centre can be the drawing behind its parts.
      else if (!(box === hit || box.contains(hit) || el.contains(hit) || (box instanceof SVGElement && hit instanceof SVGElement && hit.contains(box)))) {
        found.covered.push(`${describe(el)} is under ${describe(hit)}`);
      }
    }
    buttons = Math.min(PRESS_LIMIT, stops.filter((el) => el.matches('button, [role="button"]')).length);
  } finally {
    mounted.unmount();
  }

  // Each press on a fresh mount, so one press's result never hides the next.
  for (let index = 0; index < buttons; index += 1) {
    mounted = await mount(Story);
    try {
      const button = stopsIn(mounted.scope).filter((el) => el.matches('button, [role="button"]'))[index];
      if (!button) continue;
      const label = describe(button);
      await userEvent.keyboard('{Shift}');
      button.focus({ preventScroll: true });
      if (document.activeElement !== button) continue;
      await userEvent.keyboard('{Enter}');
      // A component that moves focus does it in an effect or a frame later: give it that long.
      const kept = await waitFor(
        () => {
          const active = document.activeElement;
          if (!active || active === document.body) throw new Error('focus is on the page');
        },
        { timeout: 400 },
      ).then(
        () => true,
        () => false,
      );
      if (!kept) found['focus-lost'].push(`after Enter on ${label}`);
    } finally {
      (document.activeElement as HTMLElement | null)?.blur?.();
      mounted.unmount();
      // A press can leave a portalled layer behind for a frame.
      await nextFrame();
    }
  }
  return found;
};

const runCategory = async (category: string) => {
  const failures: string[] = [];
  const open = window.open;
  window.open = () => null;
  try {
    for (const { name } of components.filter((c) => c.category === category)) {
      let found: Record<Check, string[]>;
      try {
        found = await audit(name);
      } catch (error) {
        failures.push(`${name}: could not be audited: ${(error as Error).message.split('\n')[0]}`);
        continue;
      }
      for (const check of CHECKS) {
        const key = `${name}|${check}`;
        if (found[check].length > 0 && !(key in pins)) {
          failures.push(`${key}: ${found[check].join('; ')}. Fix it, or pin "${key}" in src/stories/focus-contract-pins.json with the reason.`);
        } else if (found[check].length === 0 && key in pins) {
          failures.push(`${key} is pinned in src/stories/focus-contract-pins.json but the gap has closed: remove the pin.`);
        }
      }
    }
  } finally {
    window.open = open;
  }
  await expect(failures).toEqual([]);
};

const meta = {
  title: 'Foundations/Focus contract',
  parameters: { layout: 'padded' },
  /* Its stories take their play function from a helper, where Storybook cannot see it to add this itself. Without it the right-to-left pass runs them too (vite.config.ts). */
  tags: ['play-fn'],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** Motion stopped, as in the keyboard contract: a ring that fades in is read once it is fully drawn. */
const withMotionStopped = async (run: () => Promise<void>) => {
  const still = document.createElement('style');
  still.textContent =
    '*, *::before, *::after { transition-duration: 0s !important; transition-delay: 0s !important; animation-duration: 0s !important; animation-delay: 0s !important; }';
  document.head.append(still);
  // Until the icon font arrives an icon is its name in letters, wide enough to cover the control beside it.
  await document.fonts.load('24px "Material Symbols Rounded"', 'chevron_right');
  try {
    await run();
  } finally {
    still.remove();
  }
};

const COVERED: string[] = [];
const contract = (category: string): Story => {
  COVERED.push(category);
  return {
    render: () => (
      <p style={{ fontFamily: 'var(--font-family-body)', color: 'var(--color-text-secondary)' }}>
        Focuses every tab stop of {components.filter((c) => c.category === category).map((c) => c.name).join(', ')}.
      </p>
    ),
    play: () => withMotionStopped(() => runCategory(category)),
  };
};

export const Actions = contract('actions');
export const Ai = contract('ai');
export const Charts = contract('charts');
export const DataDisplay = contract('data-display');
export const Deprecated = contract('deprecated');
export const Feedback = contract('feedback');
export const Forms = contract('forms');
export const Layout = contract('layout');
export const Effects = contract('effects');
export const Inspector = contract('inspector');
export const Maps = contract('maps');
export const Navigation = contract('navigation');
export const Overlays = contract('overlays');
export const Typography = contract('typography');

/** No category outside the contract, and no pin for a component or a check that does not exist. */
export const EveryCategoryCovered: Story = {
  render: () => <p style={{ fontFamily: 'var(--font-family-body)' }}>Checks that every registry category has a story here.</p>,
  play: async () => {
    const categories = (registry.categories as { id: string }[]).map((c) => c.id);
    await expect([...COVERED].sort()).toEqual([...categories].sort());
    const names = new Set(components.map((c) => c.name));
    const strays = Object.keys(pins).filter((key) => {
      const [name, check] = key.split('|');
      return !names.has(name) || !CHECKS.includes(check as Check);
    });
    await expect(strays).toEqual([]);
    const unexplained = Object.entries(pins).filter(([, reason]) => typeof reason !== 'string' || reason.trim().length < 10);
    await expect(unexplained).toEqual([]);
  },
};
