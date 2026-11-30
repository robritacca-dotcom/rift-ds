#!/usr/bin/env node
/**
 * validate-component-families.mjs
 *
 * Holds a family rule to every member of the family.
 *
 * design.md gives some rules to a whole family of components at once
 * ("the error border outranks hover on every field", "the non-modal layers
 * use light dismiss"), and until 2026-11-30 each member implemented its
 * share by hand with nothing checking it: of the nine fields the spec names,
 * only Input drew the focus ring while in error, and two never announced
 * `required`. The families and what each promises are data in
 * src/components/families.json; a component joins one through `families` in
 * src/components/registry.json. This script checks:
 *
 *   1. The data agrees: every `families` id names a family, every family has
 *      a member, and every promise has a check here (CHECKS) and the reverse.
 *   2. Membership matches its source, in both directions, so a new member
 *      cannot stay outside the family:
 *        field   the components design.md's Input / Textarea spec lists
 *                after "on every field"
 *        popup   the components whose module passes `dismissOnOutsidePress`
 *                to useLayer
 *   3. Every member keeps every promise of its family (each check below
 *      says what it reads), or is pinned in PINNED with the reason, or is
 *      listed in KEPT_BY_HAND when it keeps the promise in a way the check
 *      cannot read. An entry that has stopped being needed fails too, so
 *      both lists only shrink.
 *
 * The checks read source, so they hold that the rule is written, not that
 * it renders: src/stories/FocusContract.stories.tsx is the browser half.
 *
 * Runs in the `validate-registry` chain: it reads source only.
 */
import ts from 'typescript';
import { existsSync } from 'node:fs';
import { fromRoot, read, readJson } from './lib/fs.mjs';
import { finish } from './lib/report.mjs';
import { cssRules } from './lib/css-rules.mjs';

const registry = readJson(fromRoot('src', 'components', 'registry.json'));
const { families } = readJson(fromRoot('src', 'components', 'families.json'));
const components = registry.components.filter((c) => typeof c === 'object');
const design = read(fromRoot('design.md'));

const moduleOf = (c) => fromRoot('src', 'components', c.folder ?? c.name, `${c.name}.tsx`);
const sheetOf = (c) => fromRoot('src', 'components', c.folder ?? c.name, `${c.name}.css`);
const sourceOf = (c) => (existsSync(moduleOf(c)) ? read(moduleOf(c)) : '');

/** Every JSX opening element in a module, as { tag, has(name) }. */
function jsxElements(c) {
  const file = moduleOf(c);
  const source = ts.createSourceFile(file, sourceOf(c), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found = [];
  const visit = (node) => {
    const opening = ts.isJsxElement(node) ? node.openingElement : ts.isJsxSelfClosingElement(node) ? node : null;
    if (opening) {
      const names = new Set(opening.attributes.properties.filter(ts.isJsxAttribute).map((a) => a.name.getText(source)));
      found.push({ tag: opening.tagName.getText(source), has: (name) => names.has(name) });
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

const FOCUS = /:focus-visible|:focus-within/;
const NATIVE = new Set(['input', 'textarea', 'select']);

/** Promise id → (component) => null when kept, or what is missing. */
const CHECKS = {
  /* A rule under the error modifier and a focus selector that draws an
     outline in the action colour. */
  'error-focus-ring': (c) => {
    const rules = existsSync(sheetOf(c)) ? cssRules(read(sheetOf(c))) : [];
    const kept = rules.some(
      (rule) =>
        rule.selectors.some((selector) => /--error\b/.test(selector) && FOCUS.test(selector)) &&
        rule.declarations.some(([property, value]) => property === 'outline' && value.includes('--color-action-primary-bg'))
    );
    return kept
      ? null
      : `its stylesheet has no rule under the --error modifier and :focus-visible (or :focus-within) that draws ` +
          `outline: 2px solid var(--color-action-primary-bg); Textarea.css has the rule to copy`;
  },
  /* aria-required on an element that carries a role (or a native control),
     or the native required attribute on a native control. */
  'required-announced': (c) => {
    const kept = jsxElements(c).some(
      (el) =>
        (el.has('aria-required') && (el.has('role') || NATIVE.has(el.tag))) || (NATIVE.has(el.tag) && el.has('required'))
    );
    return kept
      ? null
      : `no element with a role carries aria-required={required || undefined}, and no native control carries required`;
  },
  /* A useLayer call that turns light dismiss on and names its elements. */
  'light-dismiss': (c) => {
    const source = sourceOf(c);
    const calls = [...source.matchAll(/useLayer\(\{[\s\S]*?\n\s*\}\);/g)].map((m) => m[0]);
    const kept = calls.some((call) => /dismissOnOutsidePress\s*:/.test(call) && /getElements\s*:/.test(call));
    return kept ? null : `no useLayer call passes both dismissOnOutsidePress and getElements`;
  },
  /* The useLayer call names its opener, or the module drives its list by
     aria-activedescendant, so focus never leaves the opener. */
  'focus-return': (c) => {
    const source = sourceOf(c);
    const calls = [...source.matchAll(/useLayer\(\{[\s\S]*?\n\s*\}\);/g)].map((m) => m[0]);
    const kept = calls.some((call) => /returnFocus\s*:/.test(call)) || /aria-activedescendant/.test(source);
    return kept
      ? null
      : `its useLayer call names no opener (returnFocus: () => the control that opened it), and it has no ` +
          `aria-activedescendant to show focus stays on the opener`;
  },
};

/**
 * "<Component>|<promise>" → how the member keeps the promise in a way the
 * check cannot read. Not a gap: the reason says where the behaviour lives.
 * A member listed here that starts passing the check fails, like a pin.
 */
const KEPT_BY_HAND = new Map([
  ['ThemePicker|focus-return', 'its onDismiss focuses the trigger itself, on every dismissal'],
  ['SiteHeader|focus-return', 'its onDismiss focuses the pill that opened the panel, behind a guard that stops that focus reopening it'],
  ['ColorPicker|focus-return', 'its own Escape handler closes the panel and focuses the trigger (it marks the key handled, so the stack never sees it)'],
  ['SourceChip|focus-return', 'its preview is a tooltip with nothing to focus, so focus never leaves the chip'],
]);

/** "<Component>|<promise>" → why the member does not keep it yet. */
const PINNED = new Map([
  // A floating AnchorNav has no opener: it expands while it holds focus, and
  // Escape collapses it by blurring the focused link, which leaves focus on
  // the page. Where focus should go instead (stay on the link with the
  // panel collapsed, or move to the content) is a design decision, so it is
  // pinned, 2026-11-30.
  ['AnchorNav|focus-return', 'Escape blurs the focused link to collapse the rail, so focus falls to the page; the target is undecided'],
]);
const EXCUSED = new Map([...KEPT_BY_HAND, ...PINNED]);

/** Family id → the names its source says belong, with where that source is. */
const MEMBERSHIP = {
  field: () => {
    const list = design.match(/on every field \(([^)]+)\)/);
    return {
      names: list ? list[1].split(',').map((name) => name.trim()) : [],
      source: `the list after "on every field" in design.md's Input / Textarea spec`,
    };
  },
  popup: () => ({
    names: components.filter((c) => /dismissOnOutsidePress\s*:/.test(sourceOf(c))).map((c) => c.name),
    source: 'the modules that pass dismissOnOutsidePress to useLayer',
  }),
};

const errors = [];
const membersOf = (id) => components.filter((c) => (c.families ?? []).includes(id));

/* 1. The data agrees. */
for (const c of components) {
  if (c.families === undefined) continue;
  if (!Array.isArray(c.families) || c.families.length === 0) {
    errors.push(`${c.name}: families must be a non-empty list of family ids, or absent`);
    continue;
  }
  for (const id of c.families) {
    if (!families[id]) errors.push(`${c.name}: family "${id}" is not a family in src/components/families.json (${Object.keys(families).join(', ')})`);
  }
}
const promised = new Set();
for (const [id, family] of Object.entries(families)) {
  if (membersOf(id).length === 0) errors.push(`family "${id}" has no member in src/components/registry.json: remove it, or add it to a component's families`);
  if (!MEMBERSHIP[id]) errors.push(`family "${id}" has no MEMBERSHIP source in scripts/validate-component-families.mjs: say where its member list comes from`);
  for (const promise of Object.keys(family.promises ?? {})) {
    promised.add(promise);
    if (!CHECKS[promise]) errors.push(`family "${id}" promises "${promise}", which has no check in CHECKS in scripts/validate-component-families.mjs`);
  }
}
for (const promise of Object.keys(CHECKS)) {
  if (!promised.has(promise)) errors.push(`CHECKS has "${promise}", which no family in src/components/families.json promises: remove the check or add the promise`);
}

/* 2. Membership matches its source. */
for (const id of Object.keys(families)) {
  if (!MEMBERSHIP[id]) continue;
  const { names, source } = MEMBERSHIP[id]();
  const members = new Set(membersOf(id).map((c) => c.name));
  for (const name of names) {
    if (!members.has(name)) errors.push(`${name} belongs to the "${id}" family (${source}) but its registry entry does not say so: add "${id}" to its families`);
  }
  for (const name of members) {
    if (!names.includes(name)) errors.push(`${name} names the "${id}" family in the registry, but is not in ${source}: add it there, or drop the family`);
  }
}

/* 3. Every member keeps every promise, or is pinned. */
let checks = 0;
for (const [id, family] of Object.entries(families)) {
  for (const c of membersOf(id)) {
    for (const promise of Object.keys(family.promises ?? {})) {
      if (!CHECKS[promise]) continue;
      checks += 1;
      const key = `${c.name}|${promise}`;
      const missing = CHECKS[promise](c);
      if (missing && !EXCUSED.has(key)) {
        errors.push(`${c.name} is in the "${id}" family and does not keep "${promise}": ${missing}. Fix it, or pin "${key}" in PINNED with the reason (KEPT_BY_HAND when it keeps the promise another way).`);
      } else if (!missing && EXCUSED.has(key)) {
        errors.push(`"${key}" is listed in ${PINNED.has(key) ? 'PINNED' : 'KEPT_BY_HAND'} but ${c.name} now passes the check: remove the entry`);
      }
    }
  }
}
for (const key of EXCUSED.keys()) {
  const [name, promise] = key.split('|');
  const c = components.find((entry) => entry.name === name);
  const owed = c && (c.families ?? []).some((id) => promise in (families[id]?.promises ?? {}));
  if (!owed) errors.push(`"${key}" is listed in PINNED or KEPT_BY_HAND but ${name} owes no such promise: remove the entry`);
}

finish(
  '✗ Component family validation failed:',
  errors,
  `✓ Component families hold — ${Object.keys(families).length} families, ${checks} promise(s) checked across their members, ${KEPT_BY_HAND.size} kept by hand, ${PINNED.size} pinned.`
);
