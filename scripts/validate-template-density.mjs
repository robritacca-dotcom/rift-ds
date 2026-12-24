#!/usr/bin/env node
/**
 * validate-template-density.mjs
 *
 * A template's Density row sizes the whole page, not only its shell.
 *
 * The rail's Appearance section carries a Density row (default or compact)
 * on every screen laid out through TemplateShell. The shell hands it to
 * AppLayout, which sizes the rail, its panel, the bar and a docked chat;
 * the page's own controls take it from the screen, which reads
 * `useTemplateDensity()` and passes it as `size`, or, for a DataTable, the
 * pair `useTemplateTableSize()` returns (the table's density is the
 * reader's state too). agent-ready.md, The demo's screens rule 10, owns the rule.
 * A control a screen leaves at its default size stays at the default when
 * the reader picks Compact, and nothing on the page says why.
 *
 * Over every .tsx file in a template's folder under
 * website/src/components/templates/ whose screen mounts TemplateShell
 * (the folder imports "../TemplateShell/TemplateShell"; the shell's own
 * folder is the chrome and is sized by AppLayout), and in the Rift demo's
 * folders (`DEMO_FOLDERS`: its shell mounts TemplateShell from outside the
 * templates folder, and its pages render inside that shell; the folders come from
 * the demo registry), each JSX element of a
 * library component whose `size` union holds `'default'` and `'compact'`
 * (read from the component's own file in src/components or src/chat,
 * imported from its rift-ds subpath) must carry one of:
 *
 *   - `size={…}`, an expression: the density, or the table's pair;
 *   - `size="compact"` with a `/* density: <reason> *\/` comment inside
 *     its tag saying why it is compact by design (a meter in a table cell,
 *     a control on a card's heading line, a toast's action, a chat card's
 *     button), so it stays compact at either density. A bare literal is a
 *     failure: page-level controls (the page header's actions, a
 *     controls row) follow the row, and a compact one written before the
 *     row reached the page reads exactly like one chosen on purpose;
 *   - a `/* density: <reason> *\/` comment inside its tag, for a control
 *     that takes its size from elsewhere (a TableToolbar in a DataTable's
 *     `toolbar` slot follows the table).
 *
 * `size="default"` is never right: it pins the control against the row.
 *
 * Runs in the `validate-registry` chain: it reads source only.
 */
import ts from 'typescript';
import { basename } from 'node:path';
import { readdirSync } from 'node:fs';
import { display, fromRoot, read, walk } from './lib/fs.mjs';
import { finish } from './lib/report.mjs';

const REASON = /\/\*\s*density:\s*\S[^*]*\*\//;
/* Any size union that holds both steps of the row-control scale, whatever else it adds (Chip's large, AgentStatus's legacy aliases). */
const SIZED = /\bsize\?:\s*(?=[^;]*'default')(?=[^;]*'compact')[^;]*;/;
const isSource = (name) => /\.tsx$/.test(name) && !/\.(stories|test)\.tsx$/.test(name);
const SHELL_IMPORT = '../TemplateShell/TemplateShell';
const TEMPLATES = fromRoot('website', 'src', 'components', 'templates');
/* The demos: TemplateShell screens (components/demos, shared by every demo) whose pages live under
   app/<the demo's first path segment>, read from the demo registry, so a second demo's pages are held too. */
const demoRegistry = JSON.parse(read(fromRoot('website', 'src', 'data', 'demos', 'registry.json')));
const demoRoots = [...new Set(demoRegistry.demos.flatMap((demo) => demo.pages.map((page) => page.path.split('/')[1]).filter(Boolean)))];
const DEMO_FOLDERS = [fromRoot('website', 'src', 'components', 'demos'), ...demoRoots.map((root) => fromRoot('website', 'src', 'app', root))];

/* The library components whose size is the row-control scale. */
const sized = new Set();
for (const file of [...walk(fromRoot('src', 'components'), isSource), ...walk(fromRoot('src', 'chat'), isSource)]) {
  if (SIZED.test(read(file))) sized.add(basename(file, '.tsx'));
}

/* The template folders whose screen mounts TemplateShell. */
const screens = readdirSync(TEMPLATES, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name !== 'TemplateShell')
  .map((entry) => walk(fromRoot('website', 'src', 'components', 'templates', entry.name), isSource))
  .filter((files) => files.some((file) => read(file).includes(`"${SHELL_IMPORT}"`)))
  /* The (landing) group is the site's page about the demo, in the site frame, so no Density row reaches it. */
  .concat([DEMO_FOLDERS.flatMap((folder) => walk(folder, isSource)).filter((file) => !/[\\/]\(landing\)[\\/]/.test(file))]);

const errors = [];
let controls = 0;

for (const file of screens.flat()) {
  const text = read(file);
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

  /* Local names bound to a sized component: import { Button } from "rift-ds/components/Button/Button". */
  const local = new Map();
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
    const match = /^rift-ds\/(?:components\/[^/]+|chat)\/([^/]+)$/.exec(statement.moduleSpecifier.text);
    const bindings = statement.importClause?.namedBindings;
    if (!match || !bindings || !ts.isNamedImports(bindings)) continue;
    for (const element of bindings.elements) {
      if (element.isTypeOnly) continue;
      const imported = (element.propertyName ?? element.name).text;
      if (sized.has(imported)) local.set(element.name.text, imported);
    }
  }
  if (local.size === 0) continue;

  const visit = (node) => {
    if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && local.has(node.tagName.getText())) {
      controls += 1;
      const name = local.get(node.tagName.getText());
      const where = `${display(file)}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}`;
      const size = node.attributes.properties.find((a) => ts.isJsxAttribute(a) && a.name.getText() === 'size');
      if (!size) {
        if (!REASON.test(node.getText())) {
          errors.push(
            `${where} — <${name}> takes no size, so the Density row cannot reach it. Pass size={density} (useTemplateDensity; a DataTable takes useTemplateTableSize's pair), or say in a /* density: <reason> */ comment inside the tag why it is compact by design (with size="compact") or where its size comes from.`,
          );
        }
      } else if (size.initializer && ts.isStringLiteral(size.initializer)) {
        if (size.initializer.text !== 'compact') {
          errors.push(`${where} — <${name}> pins size="${size.initializer.text}" against the Density row. Pass size={density} instead.`);
        } else if (!REASON.test(node.getText())) {
          errors.push(
            `${where} — <${name}> is pinned compact with no reason. Pass size={density} if it is a page-level control (a page header action, a controls row), or say why it is compact by design in a /* density: <reason> */ comment inside the tag.`,
          );
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
}

finish(
  '✗ Template density validation failed:',
  errors,
  () => `✓ Template density: ${controls} sized controls across ${screens.length} TemplateShell screens (the Rift demo among them) follow the Density row`,
);
