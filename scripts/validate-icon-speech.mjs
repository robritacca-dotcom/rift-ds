#!/usr/bin/env node
/**
 * validate-icon-speech.mjs
 *
 * An icon drawn from the icon font is hidden from speech.
 *
 * A Material Symbols glyph is a ligature: the element's text is the icon's
 * name, and the font draws the picture. A screen reader has only the text,
 * so an icon element that is not hidden is read aloud as its name
 * ("chevron underscore right", "upload underscore file"). AppSidebar and
 * AttachmentDropZone both shipped that way until 2026-11-30, and axe passes
 * it, since a span with text in it breaks no rule.
 *
 * Over every non-story .tsx file in src/components and src/chat, a JSX
 * element whose `className` names `material-symbols-rounded` (written in
 * the attribute, or through a const in the same file whose value names it)
 * must be hidden one of these ways:
 *
 *   - `aria-hidden` on its own tag;
 *   - `aria-hidden` on a JSX ancestor in the same expression (a wrapper
 *     that hides the whole mark);
 *   - the element is itself the control and carries its name: a `button` or
 *     `a` tag, or one with `role` of button, link or img, with `aria-label`
 *     or `aria-labelledby`, which replaces the ligature text as its name.
 *
 * An element whose class only sometimes names the font (an icon slot that
 * takes a name or a node) is held the same way: the slot is decoration
 * either way, and whatever names the control sits beside it.
 *
 * What it cannot see: an icon element built in one function and wrapped in
 * a hidden element by another. The fix there is `aria-hidden` on the icon's
 * own tag, which costs nothing and survives the wrapper being removed.
 * Icons the website draws are out of scope: the served-site axe pass and the
 * owner's review hold those.
 *
 * Runs in the `validate-registry` chain: it reads source only.
 */
import ts from 'typescript';
import { display, fromRoot, read, walk } from './lib/fs.mjs';
import { finish } from './lib/report.mjs';

const FONT_CLASS = 'material-symbols-rounded';
const NAMING_ROLES = new Set(['button', 'link', 'img']);
const isSource = (name) => /\.tsx$/.test(name) && !/\.(stories|test)\.tsx$/.test(name);

const attributesOf = (opening) => opening.attributes.properties.filter(ts.isJsxAttribute);
const attribute = (opening, name) => attributesOf(opening).find((a) => a.name.getText() === name);
const stringValue = (attr) => (attr?.initializer && ts.isStringLiteral(attr.initializer) ? attr.initializer.text : null);

const errors = [];
let icons = 0;
const files = [...walk(fromRoot('src', 'components'), isSource), ...walk(fromRoot('src', 'chat'), isSource)];

for (const file of files) {
  const text = read(file);
  if (!text.includes(FONT_CLASS)) continue;
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

  /* Consts whose value names the font class: `const iconClass = '…'`. */
  const fontConsts = new Set();
  const collect = (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer && !ts.isJsxElement(node.initializer) &&
        !ts.isArrowFunction(node.initializer) && !ts.isFunctionExpression(node.initializer) &&
        node.initializer.getText(source).includes(FONT_CLASS) && !/<[A-Za-z]/.test(node.initializer.getText(source))) {
      fontConsts.add(node.name.text);
    }
    ts.forEachChild(node, collect);
  };
  collect(source);

  const namesFont = (opening) => {
    const className = attribute(opening, 'className');
    if (!className?.initializer) return false;
    const value = className.initializer.getText(source);
    if (value.includes(FONT_CLASS)) return true;
    return [...fontConsts].some((name) => new RegExp(`\\b${name}\\b`).test(value));
  };

  const hiddenAbove = (node) => {
    for (let up = node.parent; up; up = up.parent) {
      if (ts.isJsxElement(up) && attribute(up.openingElement, 'aria-hidden')) return true;
    }
    return false;
  };

  const visit = (node) => {
    const opening = ts.isJsxElement(node) ? node.openingElement : ts.isJsxSelfClosingElement(node) ? node : null;
    if (opening && namesFont(opening)) {
      icons += 1;
      const tag = opening.tagName.getText(source);
      const named = attribute(opening, 'aria-label') || attribute(opening, 'aria-labelledby');
      const isControl = tag === 'button' || tag === 'a' || NAMING_ROLES.has(stringValue(attribute(opening, 'role')));
      if (!attribute(opening, 'aria-hidden') && !(named && isControl) && !hiddenAbove(node)) {
        const { line } = source.getLineAndCharacterOfPosition(opening.getStart(source));
        errors.push(
          `${display(file)}:${line + 1} — <${tag}> draws an icon from the icon font and is not hidden from speech, ` +
            `so a screen reader reads the icon's name aloud. Add aria-hidden="true" to it (and make sure the ` +
            `control it sits in has a name of its own), or, when it is the control, give it an aria-label.`
        );
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
}

finish(
  '✗ Icon speech validation failed:',
  errors,
  `✓ Icons hidden from speech — ${icons} icon-font element(s) across ${files.length} modules, each aria-hidden, ` +
    `inside a hidden wrapper, or a named control.`
);
