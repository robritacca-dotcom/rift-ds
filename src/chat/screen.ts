/**
 * The assistant's reach over the person's screen, with no records behind it:
 * open a page, set a control, set several. Written once here, so an app's
 * assistant (rift-ds/app, whose tools are these with its records beside them)
 * and a chat with no app at all (`createChatHandler({ screen })`: a docs
 * site, a marketing page) take the person to a page and set what is on it
 * the same way, with the same card and the same way back. Nothing here
 * changes data, so nothing here asks permission.
 *
 * Pure and dependency-free. A tool's result names what the page should do
 * (`open`, `control`, `controls`) and what the chat's card says (`receipt`);
 * the chat handler turns those into the page action and the card.
 */

import { MAX_CONTROL_VALUE, type AppControlReading } from '../behaviors/appControlReadings';
import { checkControlValue } from '../behaviors/appControlValues';

/** A page the assistant can open: an id a model can name, the label a person reads, and its path. */
export interface ScreenPage {
  id: string;
  label: string;
  path: string;
  /** A line on what the page shows, for the model choosing among pages. */
  about?: string;
}

/** A page opened or a control set, as the chat's card says it. */
export type ScreenReceiptData =
  | { kind: 'page'; title: string; path: string; /** The page the person was on, when it is another. */ from?: { title: string; path: string } }
  | { kind: 'control'; control: string; label: string; /** What it read before, and what was asked for, as the control holds them. */ before: string; value: string }
  | { kind: 'controls'; /** Several controls set together, as one view: each as a control's own receipt has it. */ items: { control: string; label: string; before: string; value: string }[] };

/** What a screen tool answers: words for the model, what the page should do, and what the card says. */
export interface ScreenToolResult {
  text: string;
  /** A page for the person's browser to open. */
  open?: { path: string; title: string };
  /** A control on the person's screen to set, which their page checks and applies. */
  control?: { id: string; value: string };
  /** Several controls to set together, in order, as one view. */
  controls?: { id: string; value: string }[];
  receipt?: ScreenReceiptData;
  error?: boolean;
}

/** What a screen tool is told of the message it runs in. */
export interface ScreenAt {
  /** The controls on the person's screen as their page reported them with this message. */
  controls?: readonly AppControlReading[];
  /** The path the person is on, as their page sent it with this message. */
  path?: string | null;
}

/** One of the screen's tools, in the shape the app's own tools have. */
export interface ScreenTool {
  name: string;
  title: string;
  description: string;
  /** JSON Schema. */
  input: Record<string, unknown>;
  /** A few words on what it did, for the reasoning trace. */
  trace: (args: Record<string, unknown>) => string;
  run: (args: Record<string, unknown>, at: ScreenAt) => ScreenToolResult;
}

/** The screen of a chat with no app behind it, for `createChatHandler`'s `screen`. */
export interface ChatScreen {
  /**
   * The pages the assistant can open, each by its id. For a site with a
   * handful of pages. Leave it out, with `findPage`, where the pages are too
   * many to list to a model.
   */
  pages?: readonly ScreenPage[];
  /**
   * Finds a page from what the model asked for (a path, by default), for a
   * site whose pages the model already knows from its own content: return
   * the page's path and the title a person reads, or null for no such page.
   * What it is handed came from the model, so check it against what the site
   * publishes.
   */
  findPage?: (asked: string) => { path: string; title: string } | null;
  /** With `findPage`: how the model names a page, as the tool's parameter says it. Defaults to "The page's path on this site, e.g. /pricing". */
  pageHint?: string;
  /** The path the person is on, read from the request's context as `sanitiseContext` returned it. Defaults to the context itself, which is the path unless your `sanitiseContext` says more. */
  pathOf?: (context: string | null) => string | null;
  /** Leave out the tools that set a control, for a site that registers none. Defaults to false. */
  pagesOnly?: boolean;
  /** More for the model on opening a page, added to the tool's own words: what a page of yours is opened with instead, say. */
  pageNote?: string;
  /** List the controls on screen to the model with each message. Defaults to true; turn it off when your own `contextBlock` already lists them. */
  listControls?: boolean;
  /** Whether this message is a press on one of your own cards that already acted on the screen, read from the request's context: no screen tool then acts a second time. The chat's own receipts need none of it. */
  pressed?: (context: string | null) => boolean;
}

/* A page for the app's own router to open: any path of this site, with the
   query and capitals a record's place can carry
   (/accounts/transactions?beside=transactions%3AT-12), which an answer's link
   never needs. One leading slash and no backslash, so it can name no other
   host, and nothing a path is not written in. */
const SITE_PATH = /^\/(?!\/)[A-Za-z0-9\-._~%!$&'()*+,;=:@/?#[\]]*$/;
/** Whether a path is one of this site's own, for a page action or a press that opens it. */
export const isSitePath = (path: string) => path.length <= 400 && SITE_PATH.test(path);

/**
 * What a press on a screen receipt already did, sent with the message the
 * press says: Return took the person to a page, Undo set a control back.
 * The page does it first, so the reply never does it twice; the server
 * checks every field, tells the model it is done, and opens the reply with
 * the receipt of it.
 */
export type ChatScreenPress =
  | { /** The id the page ran it under, which its receipt shares. */ id?: string; /** The path the page opened. */ open: string; /** The path they were on. */ from?: string }
  | { id?: string; /** The control the page set, by its id. */ control: string; /** What it reads now. */ value: string; /** What it read before the press. */ before?: string }
  | { id?: string; /** Several controls the page set together, as one view: each as one control's press has it. */ controls: { control: string; value: string; before?: string }[] };

const PRESS_ID = /^[0-9a-f-]{36}$/i;
/* The most controls one press sets: a table's whole view. */
const MOST_PRESSED = 12;
const CONTROL_ID = /^[A-Za-z0-9_.:-]{1,120}$/;

/** A press as the browser sent it, checked for shape alone: null for anything else. */
export function sanitiseScreenPress(value: unknown): ChatScreenPress | null {
  if (typeof value !== 'object' || value === null) return null;
  const { id, open, from, control, value: set, before, controls } = value as Record<string, unknown>;
  const kept = typeof id === 'string' && PRESS_ID.test(id) ? { id } : {};
  if (Array.isArray(controls)) {
    const each = controls.slice(0, MOST_PRESSED).flatMap((entry) => {
      const one = sanitiseScreenPress(entry);
      return one && 'control' in one ? [{ control: one.control, value: one.value, ...(one.before !== undefined ? { before: one.before } : {}) }] : [];
    });
    return each.length ? { ...kept, controls: each } : null;
  }
  if (typeof open === 'string' && isSitePath(open)) return { ...kept, open, ...(typeof from === 'string' && isSitePath(from) ? { from } : {}) };
  if (typeof control === 'string' && CONTROL_ID.test(control) && typeof set === 'string' && set.length <= MAX_CONTROL_VALUE)
    return { ...kept, control, value: set, ...(typeof before === 'string' && before.length <= MAX_CONTROL_VALUE ? { before } : {}) };
  return null;
}

/** What the model is told of a press that already moved the screen, and the receipt the reply opens with. `titleAt` names a page from its path; `controls` are the ones on screen with this message. */
export function screenPressed(press: ChatScreenPress, titleAt: (path: string) => string | undefined, controls: readonly AppControlReading[]): { note: string; receipt: ScreenReceiptData } {
  const opening = "The reader typed none of this message: it is their press on a button of a card in this chat, and their page has already done it:";
  const closing = 'Say what it did in one short sentence, as done, and call no tool for it. The press did it, so never say they were already there, that it cannot be done or that there is nothing to undo. It confirmed and allowed nothing else.';
  if ('open' in press) {
    const path = bareOf(press.open) ?? press.open;
    /* A page nothing names is called by its path, never by words made up here. */
    const title = titleAt(path) ?? path;
    const was = press.from && bareOf(press.from) !== path ? titleAt(bareOf(press.from) ?? press.from) : undefined;
    return {
      note: `${opening} it took them ${was ? `from ${was} ` : ''}to ${title}, which is in front of them now. ${closing}`,
      receipt: { kind: 'page', title, path: press.open, ...(was && press.from ? { from: { title: was, path: press.from } } : {}) },
    };
  }
  const labelOf = (id: string) => controls.find((entry) => entry.id === id)?.label ?? id;
  if ('controls' in press) {
    const items = press.controls.map((one) => ({ control: one.control, label: labelOf(one.control), before: one.before ?? '', value: one.value }));
    return { note: `${opening} it set ${items.map((item) => `${item.label} to ${JSON.stringify(item.value)}`).join(', and ')}. ${closing}`, receipt: { kind: 'controls', items } };
  }
  const label = labelOf(press.control);
  return {
    note: `${opening} it set ${label} to ${JSON.stringify(press.value)}${press.before !== undefined ? `, from ${JSON.stringify(press.before)}` : ''}. ${closing}`,
    receipt: { kind: 'control', control: press.control, label, before: press.before ?? '', value: press.value },
  };
}

/** The names of the tools that act on the screen: a press that already did so runs none of them again. */
export const SCREEN_TOOL_NAMES = ['open_page', 'use_control', 'use_controls'] as const;

/** A page's title from its path, for a chat with a screen and no app. */
export const screenTitleAt = (screen: ChatScreen) => (path: string) => screenPageAt(screen.pages ?? [], path)?.label ?? screen.findPage?.(path)?.title;

const asText = (value: unknown) => JSON.stringify(value);
const failed = (message: string): ScreenToolResult => ({ text: asText({ error: message }), error: true });
const bareOf = (path: string | null | undefined) => path?.split(/[?#]/)[0] || undefined;

/** The page a path is on, by the longest listed path it sits under. */
export const screenPageAt = <Page extends { path: string }>(pages: readonly Page[], path: string | null | undefined): Page | undefined => {
  const bare = bareOf(path);
  if (!bare) return undefined;
  return [...pages].filter((page) => bare === page.path || bare.startsWith(`${page.path === '/' ? '' : page.path}/`)).sort((a, b) => b.path.length - a.path.length)[0];
};

/** The card for a page opened: where to, and where from when the person was somewhere else. */
export function pageReceipt(to: { path: string; title: string }, path: string | null | undefined, titleAt: (path: string) => string | undefined): ScreenReceiptData {
  const bare = bareOf(path);
  const was = bare && bare !== to.path ? titleAt(bare) : undefined;
  return { kind: 'page', ...to, ...(was && bare ? { from: { title: was, path: bare } } : {}) };
}

/** What the model is told once a page is open. `controls` adds what to say of a setting asked for on that page. */
export const pageOpenedText = (title: string, controls: boolean) =>
  asText({
    opened: title,
    next: `Say in a few words that they are there. A card says so, with the way back.${controls ? ' If they also asked to set something on that page (a search, a sort, a filter), its controls are listed with their next message: say the page is open and that you can set it once they ask again there, and never say it cannot be set.' : ''}`,
  });

/**
 * Any control on the person's screen, by the id its registration gave it
 * (rift-ds/behaviors/AppControls: the library's controls register
 * themselves), and several set together. Nothing here lists a control: the
 * page reports what is on screen with each message, so a new control needs
 * no change here. `records` says the app has records too, so the model is
 * told which tool changes those.
 */
export function controlTools({ records = false }: { records?: boolean } = {}): [ScreenTool, ScreenTool] {
  const control: ScreenTool = {
    name: 'use_control',
    title: 'Set a control on the page',
    description: `Sets one control on the person's screen by its id, as this message's controls list them with their values now and what each accepts: a table's search, filters, sort, columns, page and ticked rows, the app's look, a panel, the chat itself, and the rest. Use it whenever the person asks to filter, sort, show, hide, switch or set something on the page. It changes no record${records ? ': a change to a record is propose_change' : ''}.`,
    input: { type: 'object', additionalProperties: false, required: ['control', 'value'], properties: { control: { type: 'string', description: "The control's id, exactly as listed" }, value: { type: 'string', description: 'The value to set, as the control accepts it' } } },
    trace: (args) => `Set ${String(args.control ?? 'a control')}`,
    run: (args, { controls = [] }) => {
      const found = controls.find((entry) => entry.id === args.control);
      if (!found) return failed(`No control ${String(args.control)} is on the person's screen. The controls: ${controls.map((entry) => entry.id).join(', ') || 'none'}.`);
      if (!found.settable) return failed(`${found.label} can only be read: it reads ${JSON.stringify(found.value)}.`);
      if (found.id === 'chat.message') return failed('You are the chat: answer the person yourself.');
      if (typeof args.value !== 'string' || args.value.length > MAX_CONTROL_VALUE) return failed(`Give a text value of up to ${MAX_CONTROL_VALUE} characters.`);
      /* The same rule the page holds it to, so a value that would not take is refused here, where the model hears why. */
      const unfit = found.values ? checkControlValue(found.values, args.value) : null;
      if (unfit) return failed(`${found.label} was not set. ${unfit} It reads ${JSON.stringify(found.value)} now and accepts ${found.accepts}.`);
      return { text: asText({ requested: true, control: found.label, was: found.value, next: 'The page checks the value against the control and applies it at once. Say in a sentence what you set. A row shows what it reads now, with Undo.' }), control: { id: found.id, value: args.value }, receipt: { kind: 'control', control: found.id, label: found.label, before: found.value, value: args.value } };
    },
  };
  /* A whole view in one call: a table's search, sort, filters and columns together, or any other controls that belong to one request, on one card with one way back. */
  const controlSeveral: ScreenTool = {
    name: 'use_controls',
    title: 'Set several controls on the page',
    description: "Sets two or more controls on the person's screen together, in order, each by its id as this message's controls list them: a whole view of a table at once (its search, its sort, its filters, its columns), or any settings one request asks for. Each gets its own row, with its own Undo. For one control, call use_control. It changes no record.",
    input: {
      type: 'object',
      additionalProperties: false,
      required: ['controls'],
      properties: { controls: { type: 'array', minItems: 2, maxItems: 8, items: { type: 'object', additionalProperties: false, required: ['control', 'value'], properties: { control: { type: 'string', description: "The control's id, exactly as listed" }, value: { type: 'string', description: 'The value to set, as the control accepts it' } } } } },
    },
    trace: (args) => `Set ${Array.isArray(args.controls) ? args.controls.length : 'several'} controls`,
    run: (args, at) => {
      const asked = (Array.isArray(args.controls) ? args.controls : []) as Record<string, unknown>[];
      if (asked.length < 2) return failed('Name at least two controls, or call use_control for one.');
      const items: { control: string; label: string; before: string; value: string }[] = [];
      for (const each of asked) {
        const result = control.run(each, at);
        /* One that would not take stops them all, so the card never shows half a view. */
        if (result.receipt?.kind !== 'control') return { ...result, text: asText({ ...(JSON.parse(result.text) as object), none_set: true }) };
        const { control: id, label, before, value } = result.receipt;
        items.push({ control: id, label, before, value });
      }
      return { text: asText({ requested: true, set: items.map((item) => ({ control: item.label, was: item.before, now: item.value })), next: 'The page applies them at once. Say in a sentence what you set. A row shows each, as it reads now.' }), controls: items.map((item) => ({ id: item.control, value: item.value })), receipt: { kind: 'controls', items } };
    },
  };
  return [control, controlSeveral];
}

const DEFAULT_PAGE_HINT = "The page's path on this site, e.g. /pricing";

/** The tools of a chat with a screen and no app: open a page, and set what is on it. */
export function screenTools(screen: ChatScreen): ScreenTool[] {
  const { pages = [], findPage, pageHint = DEFAULT_PAGE_HINT, pagesOnly = false, pageNote } = screen;
  const listed = pages.length > 0;
  const tools: ScreenTool[] = [];
  if (listed || findPage) {
    const find = (asked: string) => {
      const page = pages.find((row) => row.id === asked);
      return page ? { path: page.path, title: page.label } : (findPage?.(asked) ?? null);
    };
    const titleAt = (path: string) => screenPageAt(pages, path)?.label ?? findPage?.(path)?.title;
    tools.push({
      name: 'open_page',
      title: 'Open a page',
      description: `Takes the person to a page of this site, in their own browser: the page changes in front of them and the chat stays open. ${listed ? `The pages: ${pages.map((page) => `${page.id} (${page.label}${page.about ? `: ${page.about.slice(0, 90)}` : ''})`).join('; ')}. ` : ''}Use it whenever the person asks to go to, open, show or see a page, or to be taken somewhere. It changes nothing but where they are. Call it once, for the one page they mean.${pageNote ? ` ${pageNote}` : ''}`,
      input: {
        type: 'object',
        additionalProperties: false,
        required: ['page'],
        properties: { page: listed && !findPage ? { type: 'string', enum: pages.map((page) => page.id) } : { type: 'string', description: listed ? `One of the ids above, or: ${pageHint}` : pageHint } },
      },
      trace: (args) => `Opened ${find(String(args.page ?? ''))?.title ?? 'a page'}`,
      run: (args, { path }) => {
        const to = typeof args.page === 'string' ? find(args.page.trim()) : null;
        if (!to) return failed(`There is no page ${JSON.stringify(String(args.page ?? ''))}.${listed ? ` The pages: ${pages.map((row) => row.id).join(', ')}.` : ' Name one the site has, by its path.'} Tell the person so, and link the nearest page there is.`);
        return { text: pageOpenedText(to.title, !pagesOnly), open: to, receipt: pageReceipt(to, path, titleAt) };
      },
    });
  }
  if (!pagesOnly) tools.push(...controlTools());
  return tools;
}

/** What a chat with a screen and no app is told, ahead of the host's own words. */
export const screenRules = (screen: ChatScreen) =>
  [
    'You can act on the person’s screen as well as answer.',
    screen.pages?.length || screen.findPage ? '- When asked to go to, open or show a page, or to be taken somewhere, call open_page: it takes them there, in their own browser, and a card gives them the way back. Never say you cannot move them, and never answer such a request with only a link. A question about a page is still answered in words, with a link to it.' : null,
    screen.pagesOnly ? null : '- When asked to switch, set, show, hide, filter, sort or search something on the page, call use_control with a control this message lists, or use_controls when the request sets two or more together. If no listed control does it, say so.',
    '- Never say a page is open or a setting is changed unless a tool in this reply says so.',
    '- Keep the words after it short, and do not repeat what its card shows.',
  ]
    .filter(Boolean)
    .join('\n');
