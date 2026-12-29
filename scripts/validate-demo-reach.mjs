#!/usr/bin/env node
/**
 * validate-demo-reach.mjs
 *
 * Whatever a person can press or set on the Rift demo, Rift AI and an agent
 * can reach too (agent-ready.md rule 1).
 *
 * Reads every .tsx file of the Rift demo's own code (SCOPE below) and looks
 * at each place it takes a press or a change:
 *
 *   - a JSX element of the page's own tags, the library's components, a
 *     router link or a scaffolded block, with a handler (`onClick`,
 *     `onValueChange`, `onSubmit` and the rest of HANDLER);
 *   - an entry of a menu or a toolbar written as data, `{ label, onSelect }`.
 *
 * Each must be one of:
 *
 *   - a library component that registers its own controls (read from the
 *     library: a component whose source calls `useAppControl`);
 *   - marked with what reaches the same thing, in a comment inside it:
 *     `/* reach: control appearance.theme *\/`, `/* reach: action refund *\/`,
 *     or `/* reach: tool open_page *\/`, more than one parted by commas. Each
 *     name is looked up, so a control, action or tool that goes away fails
 *     here. A control's id is found where `useAppControl` or the library
 *     registers it, whole or as the start of a built one (`report.`);
 *   - marked as the person's alone, with the reason:
 *     `/* person only: a file on their own device *\/`.
 *
 * A file whose every press is one of the last two says it once, in
 * `/* reach-file: … *\/` or `/* person-only-file: <reason> *\/`.
 *
 * And every button on a chat card is something the reader says (design.md, "The
 * action cycle", step 1). In the files that draw the demos' chat cards (CARDS
 * below), a pressable element in the foot of an ActionCard, a MessageCard or a
 * ChatReceipt is a `CardAction` (components/demos/orders/cardPress.tsx), which
 * sends the press as the reader's message, or says how it is said:
 * `/* says: once it is named *\/`.
 *
 * Not looked at: `onOpenChange` and `onClose`, and a button whose whole
 * handler is one of them (closing what an opener opened); handlers passed to
 * the demo's own components, which are read where they land on a control; and
 * the chat's own cards (components/demos/orders), which are the assistant's.
 * It reads source, so it cannot see that a control registered under an id
 * does what the press does: the demo evals and a review hold that.
 *
 * Runs in the `validate-registry` chain: it reads source only.
 */
import ts from 'typescript';
import { basename } from 'node:path';
import { display, fromRoot, read, walk } from './lib/fs.mjs';
import { finish } from './lib/report.mjs';

const isSource = (name) => /\.tsx$/.test(name) && !/\.(stories|test)\.tsx$/.test(name);
const site = (...parts) => fromRoot('website', 'src', ...parts);

/* The chat and its cards over the orders: the assistant's own, so only the rule for a card's buttons reads them. */
const CHAT_CARDS = /[\\/]demos[\\/]orders[\\/]/;

/** The Rift demo: its components, its pages, and the site pieces only it and the playground draw. */
const SCOPE = [site('components', 'demos'), site('app', 'demo', '(rift)'), site('components', 'ThemeSource')];
const files = SCOPE.flatMap((folder) => walk(folder, isSource)).filter((file) => !CHAT_CARDS.test(file));

const HANDLER = /^(onClick|onChange|onSubmit|onDrop|on(?!Open)[A-Z]\w*Change|onSelect|onConfirm|onPick|onRemove|onOpen)$/;
const CLOSES = /^(\(\) => )?(onClose|close)(\(\))?$|^\(\) => set[A-Z]\w*\((false|null)\)$/;
const MARK = /\/\*\s*(reach|person only):\s*([^*]+?)\s*\*\//;
const FILE_MARK = /\/\*\s*(reach-file|person-only-file):\s*([^*]+?)\s*\*\//;

/* What can be named: every control registered, action declared and tool offered. */
const isCode = (name) => /\.tsx?$/.test(name) && !/\.(stories|test)\.tsx?$/.test(name) && !/generated/.test(name);
const registering = [...walk(fromRoot('src', 'components'), isSource), ...walk(fromRoot('src', 'chat'), isSource), ...files, ...walk(site('components', 'templates', 'TemplateShell'), isSource)];
const librarySelf = new Set();
const controlSource = [];
for (const file of [...registering, ...walk(site('components', 'demos'), isCode), ...walk(site('lib', 'demos'), (name) => isCode(name) && !/log/.test(name))]) {
  const text = read(file);
  const registers = /\buseAppControl\(/.test(text);
  if (registers && !file.includes(`${'website'}`)) librarySelf.add(basename(file, '.tsx'));
  if (registers || /_CONTROLS?\b/.test(text)) controlSource.push(text);
}
const controls = controlSource.join('\n');
const actions = [site('lib', 'order-actions.ts'), site('lib', 'demos', 'rift-record-actions.ts')].map(read).join('\n');
/* The assistant's tools: the Shop's own (lib/demos/shop/chat.ts), and the engine's, which its route takes with the
   Shop's server (`app:`): every read and change of a record (src/app/tools.ts) and the screen's own tools (open_page,
   use_control, use_controls: src/chat/screen.ts). */
const routeSource = read(site('app', 'api', 'merchant-chat', 'route.ts'));
const tools = [read(site('lib', 'demos', 'shop', 'chat.ts')), ...(/^\s*app: /m.test(routeSource) ? [read(fromRoot('src', 'app', 'tools.ts')), read(fromRoot('src', 'chat', 'screen.ts'))] : [])].join('\n');
/* A demo built on rift-ds/app declares its actions in its own features file (lib/demos/<demo>/features.ts), as `entity.action({ id: "…" })`. */
const appActions = walk(site('lib', 'demos'), (name) => name === 'features.ts').map(read).join('\n');
const quoted = (id) => id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const KINDS = {
  /* "appearance.theme", or `report.${field}` for report.dates; a library table's id is its host's name and the library's suffix. */
  control: (id) => {
    const at = id.indexOf('.');
    return new RegExp(`["'\`]${quoted(id)}["'\`]`).test(controls) || controls.includes(`\`${id.slice(0, at + 1)}\${`) || (at > 0 && controls.includes(`}${id.slice(at)}\``));
  },
  action: (id) => new RegExp(`^\\s*["']?${quoted(id)}["']?:\\s*(\\{ \\.\\.\\.)?(row|adding|editing|deleting|defineAppAction)\\b`, 'm').test(actions) || new RegExp(`\\.action\\(\\{\\s*id: ["']${quoted(id)}["']`).test(appActions),
  /* A tool's name, written outright or as the assistant's half of a pair (`agent ? 'preview_change' : 'propose_change'`). */
  tool: (id) => new RegExp(`name: [^,\\n]*["']${quoted(id)}["']`).test(tools),
};

const errors = [];
let looked = 0;
let personOnly = 0;

/** A mark's problem, or null. */
function problemOf(kind, body) {
  if (kind.startsWith('person')) {
    personOnly += 1;
    return body.length < 12 ? 'gives no reason a person alone can do it' : null;
  }
  for (const claim of body.split(',').map((part) => part.trim())) {
    const [what, id, ...rest] = claim.split(/\s+/);
    if (!KINDS[what] || !id || rest.length) return `says "${claim}"; write a control, an action or a tool and its id`;
    if (!KINDS[what](id)) return `names the ${what} ${id}, which does not exist`;
  }
  return null;
}

for (const file of files) {
  const text = read(file);
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const lineOf = (node) => `${display(file)}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}`;
  const whole = FILE_MARK.exec(text);
  if (whole) {
    const problem = problemOf(whole[1] === 'reach-file' ? 'reach' : 'person', whole[2]);
    if (problem) errors.push(`${display(file)}: its file mark ${problem}.`);
  }

  /* Names from outside the demo: the library, the router, a scaffolded block. */
  const outside = new Map();
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) || !statement.importClause) continue;
    const from = statement.moduleSpecifier.text;
    if (!/^rift-ds\/|^next\/|cli\/templates\/blocks/.test(from)) continue;
    const { name, namedBindings } = statement.importClause;
    if (name) outside.set(name.text, name.text);
    if (namedBindings && ts.isNamedImports(namedBindings)) for (const one of namedBindings.elements) outside.set(one.name.text, (one.propertyName ?? one.name).text);
  }

  const judge = (node, what, own) => {
    looked += 1;
    if (whole) return;
    const mark = MARK.exec(own);
    const problem = mark
      ? problemOf(mark[1], mark[2])
      : 'can be pressed or set by a person, and nothing says how Rift AI or an agent does the same. Register it with useAppControl (or make it a catalogue action), then name it in the element: /* reach: control <id> */, /* reach: action <id> */ or /* reach: tool <name> */. If it can only ever be the person\'s, say why: /* person only: <reason> */';
    if (problem) errors.push(`${lineOf(node)}: ${what} ${problem}.`);
  };

  const visit = (node) => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText();
      const imported = outside.get(tag);
      if ((/^[a-z]/.test(tag) || imported) && !librarySelf.has(imported)) {
        const handlers = node.attributes.properties.filter((one) => ts.isJsxAttribute(one) && HANDLER.test(one.name.getText()) && !(one.initializer && ts.isJsxExpression(one.initializer) && CLOSES.test(one.initializer.expression?.getText() ?? '')));
        if (handlers.length) judge(node, `<${tag} ${handlers[0].name.getText()}>`, node.getText());
      }
    } else if (ts.isObjectLiteralExpression(node)) {
      const named = (name) => node.properties.find((one) => one.name?.getText() === name);
      const press = named('onSelect') ?? named('onClick');
      if (press && named('label')) judge(node, `The entry ${named('label').getText().replace(/^label:?\s*/, '') || 'label'}`, node.getText().replace(/menu: \[[^]*\]/, ''));
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
}

/* The chat's cards: whatever is pressed in a card's foot, written there or in a constant the foot shows. */
const CARDS = walk(site('components', 'demos'), isSource).filter((file) => /<(ActionCard|MessageCard|ChatReceipt)\b/.test(read(file)));
const CARD = /^(ActionCard|MessageCard|ChatReceipt)$/;
const SAYS = /\/\*\s*says:\s*([^*]{12,}?)\s*\*\//;
let cardPresses = 0;
for (const file of CARDS) {
  const source = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const constants = new Map();
  const seen = new Set();
  const collect = (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) constants.set(node.name.text, [...(constants.get(node.name.text) ?? []), node.initializer]);
    ts.forEachChild(node, collect);
  };
  collect(source);
  const foot = (node) => {
    if (seen.has(node)) return;
    seen.add(node);
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText();
      if (tag === 'CardAction') cardPresses += 1;
      else if (node.attributes.properties.some((one) => ts.isJsxAttribute(one) && (HANDLER.test(one.name.getText()) || one.name.getText() === 'href')) && !SAYS.test(node.getText()))
        errors.push(`${display(file)}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}: <${tag}> on a chat card is pressed without a word: every press on a card is the reader's own message. Draw it with CardAction (components/demos/orders/cardPress.tsx), or say how it is said: /* says: <how> */.`);
    }
    if (ts.isIdentifier(node) && constants.has(node.text) && !ts.isJsxAttribute(node.parent)) constants.get(node.text).forEach((made) => (ts.isArrowFunction(made) ? null : foot(made)));
    ts.forEachChild(node, foot);
  };
  const cards = (node) => {
    if (ts.isJsxElement(node) && CARD.test(node.openingElement.tagName.getText())) node.children.forEach(foot);
    if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && CARD.test(node.tagName.getText()))
      for (const one of node.attributes.properties) if (ts.isJsxAttribute(one) && one.name.getText() === 'actions' && one.initializer) foot(one.initializer);
    ts.forEachChild(node, cards);
  };
  cards(source);
}
if (!cardPresses) errors.push('No CardAction found on any chat card: this check has lost what it reads.');

finish(
  '✗ Demo reach validation failed:',
  errors,
  () => `✓ Demo reach: ${looked} presses and settings on the Rift demo are reached by Rift AI and an agent, or marked the person's alone with a reason (${personOnly} marks); ${cardPresses} card buttons each send the reader's words`,
);
