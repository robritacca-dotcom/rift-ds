/**
 * What an assistant and an outside agent can call, worked out from the app's
 * features: the same few tools whatever the app holds, so a new feature adds
 * records and actions to them and never a tool. The chat's handler and the MCP
 * handler both run these, over the same server, so the two always agree.
 *
 *   find_records     search, filter, count and total any kind of record
 *   propose_change   work a change out and put it in front of the person
 *   propose_changes  several changes asked for together, on one card with one answer
 *                    (preview_change and preview_changes for an agent)
 *   recent_changes   what was done, by whom, and whether it still stands
 *   undo_change      take back a change that was made, the latest or one by id
 *   open_page        take the person to any declared page, or to a record by its name
 *   use_control      set any control registered on the person's screen
 *   use_controls     several of them together, as one view (the assistant's)
 *   draw_chart       a chart of any kind of record, planned from the records (chart.ts)
 *   apply_change     an agent's half of the path: its own app shows the preview,
 *                    and the server holds it to what the person allows
 */

import type { SentReaderFocusState } from '../chat/readerFocusContext';
import type { ChatCardData, ChatCardKind } from '../chat/ChatCards';
import { permissionOf } from '../chat/permissions';
import { MAX_QUESTIONS } from '../chat/questions';
import { controlLines, type AppControlReading } from '../behaviors/appControlReadings';
import { controlTools, pageOpenedText, pageReceipt, screenPageAt, type ScreenReceiptData, type ScreenTool } from '../chat/screen';
import { compareValues, nameOf, plainWords, writeValue, type ActionRecord, type AppDefinition, type AppEntity } from './define';
import { isCleared, validateParams, type ParamKind } from './params';
import { AppError, readable, type AgentIdentity, type AppPreview, type AppServer } from './server';
import type { AppPerson } from './store';
import { sumDecimal } from '../format';
import { CHART_TOOL_DESCRIPTION, chartFacts, planChart, type ChartAsk, type ChartSpec } from './chart';
import { appChartSchema, entityChartColumns, entityChartSource } from './chartSource';

export interface AppToolResult {
  /** What the model reads, as JSON. */
  text: string;
  /** The change a card should show. */
  preview?: AppPreview;
  /** A page to open. */
  open?: { path: string; title: string };
  /** A control on the person's screen to set, which their page checks and applies. */
  control?: { id: string; value: string };
  /** Several controls to set together, in order, as one view. */
  controls?: { id: string; value: string }[];
  /** What the chat draws for a page opened (one row, with the way back) or a control set (one row, with Undo). */
  receipt?: AppReceipt;
  /** One of the chat's built-in cards (src/chat/ChatCards.tsx), by its kind, with that card's props. */
  card?: { [Kind in ChatCardKind]: { kind: Kind; data: ChatCardData[Kind] } }[ChatCardKind];
  /** A chart to draw in the reply, every figure worked out from the records. */
  chart?: ChartSpec;
  /** One record to show on a card: what is on file for it, and the way to its page. */
  record?: AppRecordCard;
  /** Where the rows that chart counts are listed, and what to set there so the table shows only them (`list.table` on the kind). */
  chartRows?: AppChartRows;
  /** What the change still needs, as questions the chat puts on a card with the answers the app takes, under `intro`. */
  questions?: { questions: AppQuestion[]; intro?: string };
  error?: boolean;
}

/** One record, as the chat's card shows it. A host that draws a kind of record its own way reads `entity` and `id` and takes the rest or leaves it. */
export interface AppRecordCard {
  /** The kind of record, by its id: "patients". */
  entity: string;
  /** What one of the kind is called: "patient". */
  one: string;
  id: string;
  /** What a person calls it. */
  title: string;
  /** Every field it has a value for, as a person reads it, in the order the app declares them. */
  facts: { label: string; value: string }[];
  /** Its own page, for a kind that has one. */
  opens?: { path: string; title: string };
}

/** The way from a chart to the rows it counts: the page that lists them, what they are called, and the controls of its table to set. */
export interface AppChartRows {
  path: string;
  title: string;
  noun: string;
  controls: { control: string; value: string }[];
}

/** A page opened or a control set, as the chat's card says it. */
export type AppReceipt =
  | ScreenReceiptData
  | { kind: 'undone'; /** The change taken back, as its log line names it. */ title: string; /** What it had moved, each fact now going back. */ facts: { label: string; value: string }[] };

/** One question about a change, in the shape the chat's question card takes. */
export interface AppQuestion {
  /** The param it asks for, or `record` for which record. */
  id: string;
  /** The question's own heading: a few words. */
  prompt: string;
  /** Takes several of its options. One when left out. */
  mode?: 'multi';
  /** The answers the app takes, a few at most, each one line. */
  options: { value?: string; label: string }[];
  /** Takes an answer in the person's own words too. With no options, it is a field to write in. */
  other?: boolean;
  /** The action can do without it: the person can skip it, and it is left blank. */
  optional?: boolean;
  /** The action's usual answer, by its value: shown picked and marked as suggested, never filled in unseen. */
  defaultValue?: string;
}

export interface AppTool {
  name: string;
  title: string;
  description: string;
  /** JSON Schema. */
  input: Record<string, unknown>;
  /** Changes nothing. */
  readOnly: boolean;
  destructive?: boolean;
  /** A few words on what it did, for the reasoning trace. */
  trace: (args: Record<string, unknown>) => string;
  run: (args: Record<string, unknown>, at: { person: AppPerson; agent?: AgentIdentity; /** The message is a press on a card, which asks for nothing new. */ pressed?: boolean; /** The controls on the person's screen as their page reported them with this message. */ controls?: readonly AppControlReading[]; /** The path the person is on, as their page sent it with this message. */ path?: string | null; /** What the person points at on their page (rows ticked, a record open), as their page sent it. */ focus?: SentReaderFocusState | null; /** What the person has said in this conversation, their own messages in order: what a value marked `said` is held to. */ said?: readonly string[] }) => Promise<AppToolResult>;
}

const OPERATORS = ['is', 'is_not', 'any_of', 'contains', 'above', 'below', 'at_least', 'at_most', 'between', 'empty', 'not_empty'] as const;
/* What a field's values can be worked out to, over the records found or over each group of them. */
const MEASURES = ['sum', 'average', 'min', 'max'] as const;
/* Records a change aimed by a filter may take: past it the filter is too wide to be meant, and is said so. */
const MOST_AIMED = 5_000;
const MOST_ROWS = 25;
/* The latest changes a reply's card lists. */
const RECENT_SHOWN = 5;
/* As the chat's question card holds them (src/chat/questions.ts): a few answers, each one line on a phone. */
const MOST_ANSWERS = 5;
/** The most changes one card holds, as the server holds them (`SEQUENCE_MAX`). */
const MOST_STEPS = 8;
const ANSWER_CHARS = 30;
const PROMPT_CHARS = 60;
const ASK_WAIT_MS = 20_000;

const paramText = (name: string, kind: ParamKind): string => {
  const takes =
    kind.kind === 'choice'
      ? `${kind.multiple ? 'a list of any of ' : ''}${kind.options.map((option) => option.value).join(' | ')}${kind.other ? ", or another in the person's own words" : ''}`
      : kind.kind === 'amount'
        ? 'decimal string, as "250.00"'
        : kind.kind === 'date'
          ? 'YYYY-MM-DD'
          : kind.kind === 'record'
            ? `the id or name of one of ${[kind.entity, ...(kind.also ?? [])].join(' or ')}`
            : kind.kind === 'lines'
              ? `a list of { ${Object.entries(kind.fields).map(([field, spec]) => paramText(field, spec)).join('; ')} }`
              : kind.kind;
  return `${name} (${takes}${kind.optional ? ', optional' : ''}): ${kind.description}`;
};

/** The app in words, for a system prompt and an agent's overview: its features, their records and their actions. */
export function appGuide(app: AppDefinition): string {
  const features = app.features.map((feature) => {
    const records = feature.records.map((entity) => {
      const named = Object.entries(entity.fields)
        .filter(([, field]) => !field.hidden)
        .map(([key, field]) => `${key} (${field.label}${field.options ? `: ${Object.keys(field.options).join(' | ')}` : field.format === 'money' ? ', money' : field.format === 'date' ? ', date' : ''})`);
      return `  - Records \`${entity.id}\` (${entity.many})${named.length ? `, with ${named.join(', ')}` : ''}.`;
    });
    const actions = feature.actions.map(
      (action) =>
        `  - Action \`${action.id}\` (${action.label}): ${action.description} ${action.standalone ? 'Acts on no record.' : action.finds ? `Finds its own ${action.entity} when none are named.` : `Acts on ${action.single ? 'one of ' : ''}${action.entity}.`} Params: ${Object.entries(action.params).map(([name, kind]) => paramText(name, kind)).join('; ') || 'none'}.${typeof action.undo === 'object' ? ` Cannot be undone: ${action.undo.irreversible}` : ''}`
    );
    return [`- ${feature.label}${feature.path ? ` (page ${feature.path})` : ''}${feature.about ? `: ${feature.about}` : ''}`, ...records, ...actions].join('\n');
  });
  const own = new Set(app.features.map((feature) => feature.id));
  const more = app.pages.filter((page) => !own.has(page.id));
  const pages = more.length ? `\n\nIts other pages, each one open_page can open by its id:\n${more.map((page) => `- \`${page.id}\` (${page.label}, ${page.path})${page.about ? `: ${page.about}` : ''}`).join('\n')}` : '';
  return `${app.name} has these features.\n${features.join('\n')}${pages}`;
}

const asText = (value: unknown) => JSON.stringify(value);
const failed = (message: string): AppToolResult => ({ text: asText({ error: message }), error: true });

function matches(record: Record<string, unknown>, filter: { field?: unknown; op?: unknown; value?: unknown }, /** Every way a wanted value is written: a field with words for its stored values is asked for by either. */ forms: (wanted: unknown) => unknown[] = (wanted) => [wanted]): boolean {
  const value = record[String(filter.field)];
  const wanted = filter.value;
  /* As a person types them: "Mia's" finds "Mia’s". */
  const same = (one: unknown = wanted) => forms(one).some((form) => plainWords(value) === plainWords(form));
  switch (filter.op) {
    case 'is':
      return same();
    case 'is_not':
      return !same();
    case 'any_of':
      return (Array.isArray(wanted) ? wanted : [wanted]).some((one) => same(one));
    case 'contains':
      return plainWords(value).includes(plainWords(wanted));
    case 'empty':
      return value === null || value === undefined || value === '';
    case 'not_empty':
      return !(value === null || value === undefined || value === '');
  }
  /* Nothing is above or below a value that is not there. */
  if (value === null || value === undefined || value === '') return false;
  /* Between two values, both counted: a list of the lower and the higher. */
  if (filter.op === 'between') return Array.isArray(wanted) && wanted.length === 2 && compareValues(value, wanted[0]) >= 0 && compareValues(value, wanted[1]) <= 0;
  const order = compareValues(value, wanted);
  return filter.op === 'above' ? order > 0 : filter.op === 'below' ? order < 0 : filter.op === 'at_least' ? order >= 0 : filter.op === 'at_most' ? order <= 0 : false;
}

/* Conditions as a tool's schema takes them, for finding records and for aiming a change at the ones that match. */
const WHERE_SCHEMA = {
  type: 'array',
  maxItems: 10,
  description: 'Conditions that must all hold. Dates are YYYY-MM-DD. `any_of` takes a list of values, `between` a list of the lower and the higher.',
  items: {
    type: 'object',
    additionalProperties: false,
    required: ['field', 'op'],
    properties: { field: { type: 'string' }, op: { type: 'string', enum: [...OPERATORS] }, value: { type: ['string', 'number', 'boolean', 'array'], items: { type: ['string', 'number'] } } },
  },
} as const;

type Condition = { field?: unknown; op?: unknown; value?: unknown };

/** The records a kind's own table shows now, from its filters and search as the person's page reported them (`list.table` on the kind): what "every row" means when more are ticked than a request names. */
function shownIn(entity: AppEntity, records: readonly ActionRecord[], controls: readonly AppControlReading[], at: { today?: string; locale?: string }): { ids: string[] } | { problem: string } {
  const table = entity.list?.table;
  const value = (part: string) => controls.find((control) => control.id === `${table}.${part}`)?.value ?? '';
  let filters: ChartSpec['rows']['filters'] = [];
  try {
    const held = value('filters');
    const parsed: unknown = held ? JSON.parse(held) : [];
    if (Array.isArray(parsed)) filters = parsed as ChartSpec['rows']['filters'];
  } catch {
    return { problem: `The ${entity.many} table's filters could not be read, so nothing was proposed. Ask which ${entity.many} they mean.` };
  }
  const source = entityChartSource(entity, records, at);
  const wrong = source.problems(filters);
  if (wrong.length) return { problem: `The ${entity.many} table's filters could not be read (${wrong[0]}), so nothing was proposed. Ask which ${entity.many} they mean.` };
  return { ids: source.match(filters, value('search') || null).map((row) => String(row.id)) };
}

/** The records of a kind that a search and some conditions pick out, as the assistant reads them, or the problem with what was asked: one matcher for finding records and for aiming a change, so both mean the same records. */
async function matching(server: AppServer, person: AppPerson, kind: string, asked: { where?: unknown; search?: unknown }, also: readonly string[] = []): Promise<{ rows: Record<string, unknown>[]; fields: Set<string>; /** Why nothing matched, when a condition asks for a value its field never holds: what it does hold. */ hint?: string } | { problem: string }> {
  const { app } = server;
  const entity = app.entity(kind)!;
  const all = (await server.read(person, kind)).map((record) => readable(app, kind, record));
  /* Only what the assistant reads: a hidden field is not one to filter by, or to name in a refusal. */
  const fields = new Set([...all.flatMap((row) => Object.keys(row)), ...Object.entries(entity.fields).filter(([, field]) => !field.hidden).map(([key]) => key), 'id', 'name']);
  const where = (Array.isArray(asked.where) ? asked.where : []) as Condition[];
  const unknown = where.map((filter) => String(filter?.op)).filter((op) => !(OPERATORS as readonly string[]).includes(op));
  if (unknown.length) return { problem: `There is no condition called ${unknown.join(', ')}. The conditions are ${OPERATORS.join(', ')}.` };
  const wrong = [...where.map((filter) => String(filter?.field)), ...also].filter((field) => all.length && !fields.has(field));
  if (wrong.length) return { problem: `${entity.many} have no field called ${wrong.join(', ')}. The fields are ${[...fields].join(', ')}.` };
  /* The words as one phrase in a field first; where no record holds them so, every word wherever it is found: "kowalczyk chest" finds the row with one in its name and the other in its complaint. */
  const phrase = plainWords(asked.search);
  const texts = (row: Record<string, unknown>) => Object.values(row).filter((value) => typeof value !== 'object').map(plainWords);
  const words = phrase && all.some((row) => texts(row).some((text) => text.includes(phrase))) ? [phrase] : phrase.split(' ').filter(Boolean);
  /* A stored value and the words for it are one answer: "Emergent" for 2, "paid" for Paid. */
  const formsOf = (field: string) => (wanted: unknown) => {
    const options = entity.fields[field]?.options;
    const said = plainWords(wanted);
    if (!options || !said) return [wanted];
    const exact = Object.entries(options).filter(([key, label]) => plainWords(key) === said || plainWords(label) === said);
    /* Or the one whose words hold what was said: "Emergent" for "2, Emergent". */
    const holding = exact.length ? exact : Object.entries(options).filter(([, label]) => plainWords(label).split(/[ ,]+/).includes(said));
    return [wanted, ...(holding.length === 1 || exact.length ? holding.flat() : [])];
  };
  const rows = all.filter((row) => (!words.length || words.every((word) => texts(row).some((text) => text.includes(word)))) && where.every((filter) => matches(row, filter, formsOf(String(filter?.field)))));
  if (rows.length || !all.length) return { rows, fields };
  /* Nothing matched: a condition that asks a field for a value it never holds says what it does hold, when that is few enough to say. */
  const hints = where.flatMap((filter) => {
    if (!['is', 'any_of'].includes(String(filter?.op))) return [];
    const field = String(filter.field);
    const held = [...new Set(all.map((row) => row[field]).filter((value) => value !== null && value !== undefined && value !== '' && typeof value !== 'object').map(String))];
    return held.length && held.length <= 12 && !all.some((row) => matches(row, filter, formsOf(field))) ? [`No ${entity.one} has ${field} ${JSON.stringify(filter.value)}: it holds ${held.join(', ')}.`] : [];
  });
  return { rows, fields, ...(hints.length ? { hint: hints.join(' ') } : {}) };
}

const isAmount = (value: unknown) => /^-?\d+(\.\d+)?$/.test(String(value ?? ''));
/* A field worked out over some records: a total and an average of the amounts in it, the least and the most of whatever it holds. Each is left out where no record has a value to work from. */
function measured(rows: readonly Record<string, unknown>[], asked: Partial<Record<(typeof MEASURES)[number], string>>): Record<string, { field: string; total?: string; value?: string | number | boolean }> {
  const out: Record<string, { field: string; total?: string; value?: string | number | boolean }> = {};
  for (const measure of MEASURES) {
    const field = asked[measure];
    if (!field) continue;
    const values = rows.map((row) => row[field]).filter((value) => value !== null && value !== undefined && value !== '');
    const amounts = values.map(String).filter(isAmount);
    /* A total keeps the word it always had; the others give a value. */
    if (measure === 'sum') out.sum = { field, total: sumDecimal(amounts) };
    else if (measure === 'average' && amounts.length) out.average = { field, value: (Number(sumDecimal(amounts)) / amounts.length).toFixed(2) };
    else if (measure !== 'average' && values.length) out[measure] = { field, value: [...values].sort((a, b) => compareValues(a, b) * (measure === 'min' ? 1 : -1))[0] as string | number | boolean };
  }
  return out;
}

/** What an agent is told of a change the person blocked for it, by its own action or one whose work it does: said as the change is worked out, never left to be found on applying it. */
const agentBlocked = (server: AppServer, preview: AppPreview): string => {
  const by = preview.step.step === 'refuse' ? preview.step.by : preview.action;
  return `Nothing has changed, and applying this will be refused: the person has blocked ${by === preview.action ? preview.label : `${server.app.action(by)?.label ?? by}, whose work this does`} for you. Only they can allow it, on their Permissions page. Tell them so, and do not try another way to make the same change.`;
};

/** What happens next, in a line a model acts on. */
function nextLine(server: AppServer, preview: AppPreview): string {
  const { step, label } = preview;
  if (step.step === 'refuse')
    return `Nothing has changed. The person blocked ${step.by === preview.action ? label : `${server.app.action(step.by)?.label ?? step.by}, which this includes`}, and the card says so, with the way to the Permissions page, the only place it can be allowed. Say in one short sentence that it is blocked and they can allow it on the Permissions page. Never offer to allow it yourself, and say nothing about the change's details.`;
  if (preview.status === 'confirmed') return 'It is made: the person always allows this action, so there is nothing to confirm. The card shows what changed, with Undo when it can be taken back. Say in one short sentence that it is done, and do not repeat the card or call this again for it.';
  return 'Nothing has changed yet. The card shows the change and asks the person to allow it. Say in one short sentence what it would do and that it waits for them to allow it, and do not repeat the card.';
}

/* The page a path is on, by the longest declared path it sits under. */
const pageAt = (app: AppDefinition, path: string | null | undefined) => screenPageAt(app.pages, path);

/* A name several records answer to is a question for the person, on a card with those records as its answers, never an error for the model to word. Two of one name are told apart by their ids. */
function whichOne(entity: AppEntity, said: string, found: readonly ActionRecord[], tool: string): AppToolResult {
  const names = found.map((row) => nameOf(entity, row));
  const labelled = found.map((row, index) => ({ value: row.id, label: names.indexOf(names[index]) !== names.lastIndexOf(names[index]) ? `${names[index]} (${row.id})` : names[index] }));
  return {
    text: asText({ shown: false, could_be: labelled.slice(0, 6).map((option) => option.label), next: `Nothing was shown: "${said}" could be several, and the person is being asked which on a card. When they answer, call ${tool} again with the one they picked.` }),
    questions: { questions: [{ id: 'record', prompt: `Which ${entity.one}?`.slice(0, PROMPT_CHARS), ...answers(labelled, false) }] },
  };
}

/* Answers that fit the card, and whether the person may write their own: always when some were left off. */
const answers = (all: readonly { value: string; label: string }[], open: boolean): Pick<AppQuestion, 'options' | 'other'> => {
  const fits = all.filter((option) => option.label.trim() && option.label.trim().length <= ANSWER_CHARS).slice(0, MOST_ANSWERS);
  const other = open || fits.length < all.length || fits.length < 2;
  return { options: fits, ...(other ? { other: true } : {}) };
};

/** Whether a new record is being made with most of its form blank: what it cannot do without is there, and under half of what its form would ask for besides. Such a one has the rest asked once before it is made (agent-ready.md, rule 8). */
const mostlyBlank = (action: AppDefinition['actions'][number], given: Record<string, unknown>): boolean => {
  if (!action.creates) return false;
  const kinds = Object.entries(action.params);
  if (!kinds.every(([name, kind]) => kind.optional || !isCleared(kind, given[name]))) return false;
  /* One with a usual answer is not a blank: its question shows the suggestion whenever it is left out. */
  const blanks = kinds.filter(([, kind]) => kind.optional && kind.ask !== false && kind.kind !== 'lines' && !kind.usual);
  const left = blanks.filter(([name, kind]) => isCleared(kind, given[name]));
  return left.length > 0 && detailsGiven(action, given) < Math.floor(blanks.length / 2);
};
/* The details a new record was given, of the ones its form has no answer for until someone says: any counts toward being sure, whether its question would have been asked or not. One with a usual answer is no detail: most records of its kind have it, so giving it says little of how much else is known. */
const detailsGiven = (action: AppDefinition['actions'][number], given: Record<string, unknown>): number =>
  Object.entries(action.params).filter(([name, kind]) => kind.optional && kind.kind !== 'lines' && !kind.usual && !isCleared(kind, given[name])).length;
/** Whether a new record came with most of what its form would ask for: it is made as it stands, and what was left out is said as not set, a usual answer included, in place of one more question. */
const mostlyGiven = (action: AppDefinition['actions'][number], given: Record<string, unknown>): boolean => {
  const blanks = Object.values(action.params).filter((kind) => kind.optional && kind.ask !== false && kind.kind !== 'lines' && !kind.usual);
  return blanks.length > 0 && detailsGiven(action, given) * 2 > blanks.length;
};
/** Whether the person's last message answers a card of an action's questions: each of its lines opens with a question's label. Having been asked once, they are not asked for the rest again. */
const answersACard = (actions: readonly AppDefinition['actions'][number][], said: readonly string[] | undefined): boolean => {
  const lines = (said?.at(-1) ?? '').split('\n');
  return actions.some((action) => Object.values(action.params).some((kind) => lines.some((line) => line.startsWith(`${kind.label} `) || line.startsWith(`${kind.label}:`) || line.startsWith(`${kind.label}?`))));
};
/** Whether the person's last message skipped every one of these questions, as a card writes a skip ("Label (no answer)"). The same card again would be a loop: they are told what the change cannot do without, once, in words. */
const skippedAll = (questions: readonly AppQuestion[], said: readonly string[] | undefined): boolean => {
  const lines = new Set((said?.at(-1) ?? '').split('\n').map((line) => line.trim()));
  return questions.length > 0 && questions.every((question) => lines.has(`${question.prompt} (no answer)`));
};
const skippedResult = (questions: readonly AppQuestion[]) => ({
  text: asText({ proposed: false, skipped: questions.map((question) => question.prompt), next: 'Nothing has changed. The person skipped these, and the change cannot be made without them. Say so in one short sentence that names them, and that you will make the change when they give them. Do not ask again on a card, and do not guess them.' }),
});
/** The one record a message plainly names, when the tool was given none: every word of its name is in the message, or the first word of a short name that no other name holds. None when nothing is named, or more than one could be meant. */
const namedIn = (said: string | undefined, rows: readonly { id: string; name: string }[]): string | null => {
  /* By its words alone: a comma or a full stop after a name is not part of it. */
  const wordsOf = (text: string) => plainWords(text).split(/[^\p{L}\p{N}']+/u).filter(Boolean);
  const heard = new Set(wordsOf(said ?? ''));
  if (!heard.size) return null;
  const words = rows.map((row) => ({ id: row.id, words: wordsOf(row.name) }));
  const whole = words.filter((row) => row.words.length > 0 && row.words.every((word) => heard.has(word)));
  if (whole.length === 1) return whole[0].id;
  if (whole.length > 1) return null;
  /* A short name's first word is what people call it by (a service by its brand): taken when no other name starts with it. A common word inside a longer name never picks a record. */
  const own = words.filter((row) => row.words.length <= 2 && row.words[0].length >= 4 && heard.has(row.words[0]) && !words.some((other) => other.id !== row.id && other.words.includes(row.words[0])));
  return own.length === 1 ? own[0].id : null;
};
/* Both checks read English words, so they hold only where the app's locale is English: in any other, the assistant's own reading stands. */
const english = (locale: string | undefined) => !locale || /^en\b/i.test(locale);
/** Whether the person's own message says all of them: the assistant's word that a change is for every record is held to theirs. */
const saysAll = (said: string | undefined, locale?: string): boolean => !english(locale) || /\b(all|every|everything|each|whole|entire)\b/i.test(said ?? '');
/** Whether the person's own message says that what they gave is all there is: the assistant's word for it is held to theirs, as a name it passes is. */
const saysThatIsAll = (said: string | undefined, locale?: string): boolean =>
  !english(locale) || /\b(just|only|nothing else|nothing more|leave|skip|blank|that'?s all|that is all|no (?:other|more|further) details?)\b/i.test(said ?? '');

/** Whether the person's own message hands a choice over: a word of theirs the assistant then writes is one they asked it to write. */
const leavesItToYou = (said: string | undefined, locale?: string): boolean => english(locale) && /\b(you (choose|pick|decide|name)|up to you|your (call|choice|pick)|whatever (you|works|fits)|anything (is fine|works)|surprise me|no answer)\b/i.test(said ?? '');

/* The days a date question offers: the next two, and a week on, written as a person reads them, and only the ones the input takes. A date that cannot lie ahead (a date of birth, the day something happened) is offered none and is a field to write in. Any other day is typed. */
const daysAhead = (today: string, locale = 'en', min?: string, max?: string): { value: string; label: string }[] =>
  [1, 2, 7]
    .map((ahead) => {
      const day = new Date(`${today}T00:00:00Z`);
      day.setUTCDate(day.getUTCDate() + ahead);
      return { value: day.toISOString().slice(0, 10), label: new Intl.DateTimeFormat(locale, { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(day) };
    })
    .filter((day) => (min === undefined || day.value >= min) && (max === undefined || day.value <= max));
/* What opens the questions for one change among several: which change they are for, by its own label as it is written (a label is not always a verb), and how many there are. */
const stepIntro = (label: string, questions: readonly AppQuestion[]): string =>
  `${label}: ${questions.length > 1 ? `a few details first.${questions.some((question) => question.optional) ? ' Skip any you don’t have.' : ''}` : 'one thing first.'}`;
/* Where a choice has more answers than a card fits, the ones the person's own words point at come first ("burnt" brings Burn), and the rest keep their order: the few shown are then the likely ones, never just the top of the list. */
const saidFirst = <T extends { label: string }>(all: readonly T[], said: string | undefined): readonly T[] => {
  const words = (text: string) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((word) => word.length >= 4);
  const heard = new Set(words(said ?? '').map((word) => word.slice(0, 4)));
  if (all.length <= MOST_ANSWERS || !heard.size) return all;
  /* By how much of it was heard: the longer the word in common, the surer the match, so "Enbridge" outranks a "Family" that only names the account. */
  const near = (option: T) => words(option.label).reduce((most, word) => (heard.has(word.slice(0, 4)) ? Math.max(most, word.length) : most), 0);
  return [...all].map((option, at) => ({ option, at, score: near(option) })).sort((a, b) => b.score - a.score || a.at - b.at).map((row) => row.option);
};
/* A suggestion is for what was worked out, and a small model now and then files there what the person plainly said: a record they named, or a word of their own message. Such a one is an answer given, so it is moved to the params and never asked back. */
const statedOutright = (action: AppDefinition['actions'][number] | undefined, params: unknown, suggested: unknown, said: readonly string[] | undefined): Record<string, unknown> => {
  const given = (typeof params === 'object' && params !== null && !Array.isArray(params) ? { ...(params as Record<string, unknown>) } : {}) as Record<string, unknown>;
  if (!action || typeof suggested !== 'object' || suggested === null || Array.isArray(suggested)) return given;
  const heard = plainWords((said ?? []).join('\n'));
  for (const [name, value] of Object.entries(suggested as Record<string, unknown>)) {
    const kind = action.params[name];
    if (!kind || !isCleared(kind, given[name]) || isCleared(kind, value)) continue;
    const words = typeof value === 'string' ? plainWords(kind.kind === 'choice' ? (kind.options.find((option) => option.value === value)?.label ?? value) : value) : '';
    if (kind.kind === 'record' || (words && kind.kind !== 'date' && heard.includes(words))) given[name] = value;
  }
  return given;
};
/* A change is often about another record: a visit about a patient, a payment of a bill. Named where the records a change acts on go, and left out of the params, a record of the param's kind and not of the action's own is that param. It is moved, by its id, and is then neither asked for nor looked up as the wrong kind. */
const aboutRecords = async (server: AppServer, person: AppPerson, action: AppDefinition['actions'][number] | undefined, named: string[], params: Record<string, unknown>): Promise<void> => {
  if (!action || !named.length || !Object.values(action.params ?? {}).some((kind) => kind.kind === 'record')) return;
  /* One of the action's own kind is the record it acts on, and stays so: the account a bill is paid from, the storefront to connect. Only an action that makes a new record with no place of its own has none. */
  const own = action.creates && !action.finds ? new Set<string>() : new Set((await server.read(person, action.entity, { all: true })).flatMap((row) => [row.id, plainWords(nameOf(server.app.entity(action.entity)!, row))]));
  for (const [name, kind] of Object.entries(action.params)) {
    if (kind.kind !== 'record' || !isCleared(kind, params[name]) || !named.length) continue;
    /* Every kind the param can name: what a plan is about is a product or a customer. */
    const rows = (await Promise.all([kind.entity, ...(kind.also ?? [])].map(async (each) => { const entity = server.app.entity(each); return entity ? (await server.read(person, each, { all: true })).map((row) => ({ id: row.id, name: plainWords(nameOf(entity, row)) })) : []; }))).flat();
    const fits = (said: string) => !own.has(said) && !own.has(plainWords(said)) && rows.filter((row) => row.id === said || row.name === plainWords(said));
    const at = named.findIndex((said) => { const meant = fits(said); return meant && meant.length > 0; });
    if (at < 0) continue;
    const meant = fits(named[at]) || [];
    /* Two of the same name is a question for the person, asked as any record left out is. */
    if (meant.length === 1) params[name] = meant[0].id;
    named.splice(at, 1);
  }
};
/* The only record of its kind is the one meant: nobody is asked which home when there is one. Only where nothing else says which (no name, no filter, nothing pointed at), and never for an action that makes or finds its own. */
const onlyRecord = async (server: AppServer, person: AppPerson, action: AppDefinition['actions'][number] | undefined, named: string[], aimedOtherwise: boolean): Promise<void> => {
  if (!action || action.creates || action.standalone || action.finds || named.length || aimedOtherwise) return;
  const rows = await server.read(person, action.entity);
  if (rows.length === 1) named.push(rows[0].id);
};
/** Whether the person's own message says they have none of what a question would ask for: "no health card" for a health number, "he has no phone". Read from the label's own words, so it holds only in English; such a detail is left blank and never asked for. */
const saidNone = (label: string, said: string | undefined, locale?: string): boolean => {
  if (!english(locale) || !said) return false;
  const words = label.toLowerCase().split(/[^a-z]+/).filter((word) => word.length >= 4);
  return words.some((word) => new RegExp(`\\b(no|without|none|not? (?:have|got|carry|carrying)|(?:has|have|had|got) no|(?:doesn'?t|don'?t|didn'?t) (?:have|carry))\\s+(?:(?:a|an|any|the|his|her|their)\\s+)?(?:\\w+\\s+)?${word}`, 'i').test(said));
};
/* A record handed over under a name the action does not take (`storefront: "Etsy"` for the storefront to connect) is the record meant: a small model names the thing by what it is. Moved to the records named, where it is looked up as any other; a name that is no record is then said not to match. */
const strayRecords = (action: AppDefinition['actions'][number] | undefined, named: string[], params: Record<string, unknown>): void => {
  if (!action || action.standalone || named.length) return;
  for (const [name, value] of Object.entries(params)) {
    if (action.params?.[name] || typeof value !== 'string' || !value.trim() || value.length > 80) continue;
    named.push(value.trim());
    delete params[name];
  }
};
/**
 * A record an input names that the person's words do not single out: they said "Mia" and two accounts are Mia's, so
 * the one the assistant picked is a guess. Read across everything the person has said, so "her savings" after "Mia"
 * is one account. Returns the records it could be, when there is more than one; nothing when the words name it, or
 * when they name none of it (a pronoun, a record found by a search), where the assistant's reading stands.
 */
const couldAlsoBe = (rows: readonly { id: string; name: string; /** What else the record says of itself in a word or two (its kind, where it is held): "her chequing" names the chequing account. */ also?: string }[], picked: string, said: readonly string[] | undefined): string[] | null => {
  /* A name's own words: "Mia's" is Mia. */
  const words = (text: string) => plainWords(text.replace(/['’]s(?=\s|$|[^\p{L}])/gu, '')).split(/[^\p{L}\p{N}]+/u).filter((word) => word.length >= 2);
  const heard = new Set(words((said ?? []).join(' ')));
  const mine = rows.find((row) => row.id === picked || plainWords(row.name) === plainWords(picked));
  if (!mine || !heard.size || heard.has(mine.id.toLowerCase())) return null;
  const named = (row: { name: string }) => words(row.name).every((word) => heard.has(word));
  /* Named in full, it is the one meant. */
  if (named(mine)) return null;
  /* Words that belong to a record named in full elsewhere in the message are that record's: "the family account" does not make every account a candidate. */
  for (const row of rows) if (row.id !== mine.id && named(row)) for (const word of words(row.name)) heard.delete(word);
  const hits = (row: { name: string; also?: string }) => [...new Set([...words(row.name), ...words(row.also ?? '')])].filter((word) => heard.has(word));
  const hit = hits(mine);
  /* Not named at all (a pronoun, a record found by a search): the assistant's reading stands. */
  if (!hit.length) return null;
  /* Every other record the same words fit as well, or better: a toss-up, so the person is asked. */
  const rivals = rows.filter((row) => row.id !== mine.id && hit.every((word) => hits(row).includes(word)));
  return rivals.length ? [mine.id, ...rivals.map((row) => row.id)] : null;
};
/* A bound that follows the record is not known as a question is written, and is checked when the answer comes. */
const fixed = (bound: unknown): string | undefined => (typeof bound === 'string' ? bound : undefined);

/**
 * What a change still needs, and the rest of what its form takes, as questions
 * with the answers the app takes, all asked at once (agent-ready.md, rule 8):
 * what it cannot do without first, then each input the person has not given,
 * which they can skip. Each is a
 * choice's own options, the records a param or the action names, yes or no for
 * a flag, and a field to write in for the rest. Null when a part of it cannot
 * be asked on a card (a list of lines), so it is asked in words.
 */
async function questionsFor(server: AppServer, person: AppPerson, action: AppDefinition['actions'][number], ask: { params: string[]; record?: boolean; among?: string[]; options?: Record<string, string[]>; open?: boolean; /** Only what is named here is asked: the person said what to change, and not to what. */ only?: boolean }, given: Record<string, unknown> = {}, /** The records the change is for, as they were named: never offered as an answer to one of its own questions. */ acting: readonly string[] = [], /** What was heard besides the answers given: the person's own last message (where a list is longer than a card, the answers its words point at are shown first), and what the assistant worked out from their words without being told it outright, by param (each is shown on its question picked and marked as suggested, and never set). */ heard: { said?: string; suggested?: unknown } = {}): Promise<AppQuestion[] | null> {
  const { app } = server;
  const questions: AppQuestion[] = [];
  /* The rest of the form is asked along with what is missing only where the whole form is the point: a new record, or a change nothing was said about. Once the person has said what to change, only what stands in the way is asked. */
  const said = Object.entries(action.params ?? {}).some(([name, kind]) => !isCleared(kind, given[name]));
  const whole = !ask.among && !ask.only && (action.creates || !said);
  /* A change to a record, with nothing said of what: one question, what to change, in place of its whole form, whether its inputs can be skipped or each keeps the record's own value when left out (`ask.open`). The answer comes back as `asking`, and only that is asked next. */
  const open = Object.entries(action.params ?? {}).filter(([, kind]) => kind.kind !== 'lines' && kind.ask !== false);
  if (!action.creates && !ask.among && !ask.only && !said && (ask.open || ask.params.every((name) => action.params[name]?.optional))) {
    /* Which record comes first, alone: what to change follows from it. */
    if (ask.record) return questionsFor(server, person, action, { params: [], record: true, only: true }, given, acting, heard);
    if (open.length > 1) return [{ id: 'change', prompt: (action.wording?.change ?? 'What should change?').slice(0, PROMPT_CHARS), options: open.map(([name, kind]) => ({ value: name, label: kind.label })).slice(0, MOST_ANSWERS), ...(open.length > MOST_ANSWERS || open.length < Object.keys(action.params).length ? { other: true } : {}) }];
  }
  if (ask.record) {
    const entity = app.entity(action.entity)!;
    /* Only the records the action would take: one it would leave alone (an account at another bank, for a payment out of one) is never offered. */
    /* Among every record the store holds, since an action can bring in one that is not there yet: its `skip` says which it takes. */
    const taken = (await server.read(person, action.entity, { all: true })).filter((row) => {
      /* Several were named for an action that takes one: only those are offered. */
      if (ask.among && !ask.among.includes(row.id)) return false;
      try {
        return !action.skip(row.values, given as never);
      } catch {
        /* A reason that reads an answer not given yet says nothing here. */
        return true;
      }
    }).map((row) => ({ value: row.id, label: nameOf(entity, row) }));
    questions.push({ id: 'record', prompt: (action.wording?.record ?? `Which ${entity.one}?`).slice(0, PROMPT_CHARS), ...answers(saidFirst(taken, heard.said), false) });
  }
  /* The rest of the form, asked in the same set since they are being asked anyway. A choice the action has a usual answer for is shown with that answer picked and marked as suggested: a usual value is a visible suggestion, never a silent default. What the action can do without can be skipped. One a card cannot ask (a list of lines) is left to the form. */
  const usual = action.defaults(undefined, server.today(person)) as Record<string, unknown>;
  /* The answers on offer now, where a choice follows the records: only those are shown. */
  const kindsRead = new Map<string, readonly ActionRecord[]>();
  if (action.offers) for (const kind of new Set([action.entity, ...action.reads])) kindsRead.set(kind, await server.read(person, kind));
  const offered = action.offers?.({ all: (kind) => kindsRead.get(kind) ?? [], today: server.today(person), records: (kindsRead.get(action.entity) ?? []).filter((row) => acting.includes(row.id) || acting.some((said) => plainWords(said) === plainWords(nameOf(app.entity(action.entity)!, row)))) }) ?? {};
  const unsaid = Object.entries(action.params ?? {}).filter(([name, kind]) => kind.kind !== 'lines' && !ask.params.includes(name) && isCleared(kind, given[name]));
  const usualOf = (name: string, kind: ParamKind) => (typeof usual[name] === 'string' ? (usual[name] as string) : kind.usual);
  const hasUsual = ([name, kind]: [string, ParamKind]) => kind.kind === 'choice' && !kind.multiple && kind.options.some((option) => option.value === usualOf(name, kind));
  const suggested = unsaid.filter(([name, kind]) => !kind.optional && hasUsual([name, kind])).map(([name]) => name);
  /* What the person said they have none of is left blank, and so is a part of it: nobody is asked for a version code once they said there is no card. */
  const none = new Set(unsaid.filter(([, kind]) => kind.optional && saidNone(kind.label, heard.said, server.locale)).map(([name]) => name));
  for (const [name, kind] of unsaid) if (kind.optional && kind.partOf && none.has(kind.partOf)) none.add(name);
  const rest = whole ? unsaid.filter(([name, kind]) => kind.optional && kind.ask !== false && !none.has(name)).map(([name]) => name) : [];
  /* What the assistant worked out and the person did not say outright (a year of birth from an age): a suggestion the person sees on its question, never a value set unseen. Only one the action would take, for an answer not given. */
  const hints = (typeof heard.suggested === 'object' && heard.suggested !== null && !Array.isArray(heard.suggested) ? heard.suggested : {}) as Record<string, unknown>;
  const seedOf = (name: string, kind: ParamKind): string | undefined => {
    if (kind.kind === 'lines' || kind.kind === 'record' || isCleared(kind, hints[name]) || !isCleared(kind, given[name])) return undefined;
    const checked = validateParams({ [name]: kind }, { [name]: hints[name] });
    const value = checked.ok ? checked.params[name] : undefined;
    return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? String(value) : undefined;
  };
  /* A question with a suggestion: it first, picked, with whatever else was on offer after it. */
  const seeded = (seed: string, label: string, shown: Pick<AppQuestion, 'options' | 'other'>, all: number): Pick<AppQuestion, 'options' | 'other' | 'defaultValue'> => {
    if (label.length > ANSWER_CHARS) return shown;
    const options = [{ value: seed, label }, ...shown.options.filter((option) => option.value !== seed)].slice(0, MOST_ANSWERS);
    return { options, ...(shown.other || options.length < all || options.length < 2 ? { other: true } : {}), defaultValue: seed };
  };
  const hinted = ask.among ? [] : unsaid.filter(([name, kind]) => !ask.params.includes(name) && !suggested.includes(name) && !rest.includes(name) && seedOf(name, kind) !== undefined).map(([name]) => name);
  /* Which of several is the only question when that is what is in the way: every other answer is one record's own. */
  for (const name of (ask.among ? [] : [...ask.params, ...suggested, ...hinted, ...rest]).slice(0, MAX_QUESTIONS - questions.length)) {
    const kind = action.params[name];
    if (!kind || kind.kind === 'lines') return null;
    const base = { id: name, prompt: kind.label.slice(0, PROMPT_CHARS), ...(rest.includes(name) ? { optional: true } : {}), ...(hasUsual([name, kind]) ? { defaultValue: String(usualOf(name, kind)) } : {}) };
    if (kind.kind === 'choice') {
      const shown = answers(saidFirst(offered[name] ? kind.options.filter((option) => offered[name]!.includes(option.value)) : kind.options, heard.said), Boolean(kind.other));
      const seed = kind.multiple ? undefined : seedOf(name, kind);
      /* A choice of several takes no written answer, so the ones that fit the card are the ones offered. */
      questions.push({ ...base, ...(kind.multiple ? { mode: 'multi' as const, options: shown.options } : seed !== undefined ? seeded(seed, kind.options.find((option) => option.value === seed)?.label ?? seed, shown, kind.options.length) : shown) });
    }
    else if (kind.kind === 'record') {
      /* Only the records it takes, by their id and by what they hold. */
      const entity = app.entity(kind.entity);
      const could = ask.options?.[name];
      const mine = acting.map(plainWords);
      /* Never the record the change is for (money is not moved into the account it leaves), and only the ones a name as it was typed could mean, when it was typed. */
      const pool = entity ? (await Promise.all([kind.entity, ...(kind.also ?? [])].map(async (each) => (await server.read(person, each)).map((row) => ({ ...row, label: nameOf(app.entity(each)!, row) }))))).flat() : [];
      const rows = pool.filter((row) => !kind.check?.(row.id) && !kind.takes?.(row.values, row.id) && (!could || could.includes(row.id)) && !(kind.entity === action.entity && (mine.includes(plainWords(row.id)) || mine.includes(plainWords(row.label)))));
      questions.push({ ...base, ...answers(saidFirst(rows.map((row) => ({ value: row.id, label: row.label })), heard.said), false) });
    }
    else if (kind.kind === 'flag') questions.push({ ...base, options: [{ value: 'true', label: 'Yes' }, { value: 'false', label: 'No' }], ...(seedOf(name, kind) !== undefined ? { defaultValue: seedOf(name, kind) } : {}) });
    else if (kind.kind === 'date') {
      const [seed, days] = [seedOf(name, kind), { options: daysAhead(server.today(person), server.locale, fixed(kind.min), fixed(kind.max)), other: true }];
      /* A day worked out from what was said (the year an age gives) is written as a person reads a date. */
      questions.push({ ...base, ...(seed !== undefined ? seeded(seed, new Intl.DateTimeFormat(server.locale ?? 'en', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${seed}T00:00:00Z`)), days, Infinity) : days) });
    } else {
      const seed = seedOf(name, kind);
      questions.push({ ...base, ...(seed !== undefined ? seeded(seed, seed, { options: [], other: true }, Infinity) : { options: [], other: true }) });
    }
  }
  /* A choice of several cannot also take a written answer on the card. */
  return questions.some((question) => question.mode === 'multi' && question.other) ? null : questions.length ? questions : null;
}

/** The tools for an app, for its own assistant or for an outside agent. */
export function appTools(server: AppServer, side: 'assistant' | 'agent'): AppTool[] {
  const { app } = server;
  const kinds = app.entities.map((entity) => entity.id);
  const { pages } = app;
  const placed = app.entities.filter((entity) => entity.page);
  const agent = side === 'agent';

  const guarded =
    (run: AppTool['run']): AppTool['run'] =>
    async (args, at) => {
      try {
        return await run(args, at);
      } catch (error) {
        if (error instanceof AppError) return failed(error.message);
        console.error('[app] tool failed:', error);
        return failed('That did not work, and nothing was changed.');
      }
    };

  /* A tool is given only what it takes. An argument under a name it does not know (an id sent as `preview` where it is `change`) was dropped unread, and the tool then answered as if nothing had been sent: "that change is no longer waiting". It is told so instead, with the names it does take, so a caller corrects the call in one step. */
  const named = (tools: AppTool[]): AppTool[] =>
    tools.map((tool) => {
      const takes = Object.keys((tool.input as { properties?: Record<string, unknown> }).properties ?? {});
      return {
        ...tool,
        run: async (args, at) => {
          const unknown = Object.keys(args ?? {}).filter((name) => !takes.includes(name));
          if (unknown.length) return failed(`${tool.name} does not take ${unknown.map((name) => `"${name}"`).join(' or ')}. ${takes.length ? `It takes: ${takes.join(', ')}.` : 'It takes nothing.'} Nothing was done.`);
          return tool.run(args, at);
        },
      };
    });

  const find: AppTool = {
    name: 'find_records',
    title: 'Find records',
    description: `Reads the app's records: searches, filters, sorts, counts, totals and groups one kind at a time. Use it to find the ids a change needs and to answer anything about the data; never guess either. Returns the count of every match and at most ${MOST_ROWS} of them, with what was asked of a field: its total (\`sum\`), \`average\`, \`min\` or \`max\`. With \`group_by\` it returns each value of that field with how many records hold it and the same figures for each, the most first: how many of each status, the total by region, a field's distinct values.`,
    readOnly: true,
    input: {
      type: 'object',
      additionalProperties: false,
      required: ['kind'],
      properties: {
        kind: { type: 'string', enum: kinds, description: 'Which records.' },
        search: { type: 'string', description: 'Words found in any field or in its name.' },
        where: WHERE_SCHEMA,
        sort: { type: 'string', description: 'The field to sort by.' },
        order: { type: 'string', enum: ['asc', 'desc'] },
        sum: { type: 'string', description: 'A money or number field to total over every match.' },
        average: { type: 'string', description: 'A money or number field to average over every match.' },
        min: { type: 'string', description: 'A field whose least value to give: the lowest amount, the earliest date.' },
        max: { type: 'string', description: 'A field whose greatest value to give: the highest amount, the latest date.' },
        group_by: { type: 'string', description: 'A field to group the matches by: each of its values with a count and the figures asked for, the most first. Alone, it lists the field\'s distinct values.' },
        interval: { type: 'string', enum: ['day', 'week', 'month', 'year'], description: 'With group_by on a date field: groups by the week, month or year each date falls in, in order of time, so "by month" is one read.' },
        limit: { type: 'integer', minimum: 0, maximum: MOST_ROWS, description: 'How many to return. 10 when left out.' },
      },
    },
    trace: (args) => `Looked through ${app.entity(String(args.kind))?.many ?? 'the records'}`,
    run: guarded(async (args, { person }) => {
      const kind = String(args.kind);
      const entity = app.entity(kind);
      if (!entity) return failed(`There are no records called "${kind}". The kinds are ${kinds.join(', ')}.`);
      const asked = Object.fromEntries(MEASURES.flatMap((measure) => (args[measure] ? [[measure, String(args[measure])]] : []))) as Partial<Record<(typeof MEASURES)[number], string>>;
      const group = args.group_by ? String(args.group_by) : null;
      const picked = await matching(server, person, kind, args, [...(args.sort ? [String(args.sort)] : []), ...Object.values(asked), ...(group ? [group] : [])]);
      if ('problem' in picked) return failed(picked.problem);
      const found = picked.rows;
      const limit = Math.max(0, Math.min(MOST_ROWS, Number(args.limit ?? 10) || 0));
      if (group) {
        /* Each value of the field, with how many hold it and the figures asked for: what a count by status, a total by region or a list of a field's values all are. */
        const groups = new Map<string, Record<string, unknown>[]>();
        /* A date grouped by the week, month or year it falls in: the start of that span, so the groups sort as time does. */
        const span = ['week', 'month', 'year'].includes(String(args.interval)) ? String(args.interval) : null;
        const within = (value: unknown) => {
          const text = String(value ?? '');
          if (!span || !/^\d{4}-\d{2}-\d{2}/.test(text)) return value;
          if (span === 'year') return text.slice(0, 4);
          if (span === 'month') return text.slice(0, 7);
          const day = new Date(`${text.slice(0, 10)}T00:00:00Z`);
          day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
          return day.toISOString().slice(0, 10);
        };
        for (const row of found) for (const value of Array.isArray(row[group]) ? (row[group] as unknown[]) : [within(row[group])]) groups.set(String(value ?? 'None'), [...(groups.get(String(value ?? 'None')) ?? []), row]);
        const by = (Object.keys(asked)[0] as (typeof MEASURES)[number] | undefined) ?? null;
        const lines = [...groups].map(([value, rows]) => ({ [group]: value, count: rows.length, ...measured(rows, asked) }));
        const size = (line: (typeof lines)[number]) => (by && line[by] ? Number((line[by] as { total?: unknown; value?: unknown }).total ?? (line[by] as { value?: unknown }).value) : line.count);
        /* Spans of time read in order of time; anything else, the most first. */
        if (span) lines.sort((a, b) => String(a[group]).localeCompare(String(b[group])) * (args.order === 'desc' ? -1 : 1));
        else lines.sort((a, b) => (size(b) - size(a)) * (args.order === 'asc' ? -1 : 1) || String(a[group]).localeCompare(String(b[group])));
        return { text: asText({ count: found.length, ...measured(found, asked), today: server.today(person), grouped_by: group, groups: lines.slice(0, limit || MOST_ROWS), ...(lines.length > (limit || MOST_ROWS) ? { more_groups: lines.length - (limit || MOST_ROWS) } : {}) }) };
      }
      if (args.sort) {
        const by = String(args.sort);
        found.sort((a, b) => compareValues(a[by], b[by]) * (args.order === 'desc' ? -1 : 1));
      }
      return { text: asText({ count: found.length, ...(picked.hint ? { note: picked.hint } : {}), ...measured(found, asked), today: server.today(person), records: found.slice(0, limit) }) };
    }),
  };

  /* Which records a change is for when none are named: the ones a filter picks out, or the ones the person points at, worked out here from the store so a change to hundreds never rests on a list the model wrote out. */
  type Aim = { ids: string[]; by: 'filter' | 'pointed' };
  const aimFor = async (aimedAt: AppDefinition['actions'][number] | undefined, args: Record<string, unknown>, given: readonly string[], { person, focus, onScreen, lastSaid }: { person: AppPerson; focus?: Parameters<AppTool['run']>[1]['focus']; onScreen?: readonly AppControlReading[]; /** The person's latest message, which a claim of "all of them" is held to. */ lastSaid?: string }): Promise<{ aim: Aim | null } | { stop: AppToolResult }> => {
    const stop = (message: string) => ({ stop: failed(message) });
    /* For the assistant, conditions that pick nothing out are no aim: every record of a kind is changed only when the person said all of them, and `all` says so. Anything less is asked. */
    const conditions = (Array.isArray(args.where) && args.where.length > 0) || (typeof args.search === 'string' && args.search.trim().length > 0);
    if (aimedAt && !aimedAt.standalone && !given.length && (conditions || (agent ? Boolean(args.where || args.search) : args.all === true && saysAll(lastSaid, server.locale)))) {
      const picked = await matching(server, person, aimedAt.entity, args);
      if ('problem' in picked) return stop(picked.problem);
      if (!picked.rows.length) return stop(picked.hint ? `${picked.hint} Nothing was proposed: try again with one of those.` : `No ${app.entity(aimedAt.entity)!.many} match that, so nothing was proposed. Say so, with what was looked for.`);
      if (picked.rows.length > MOST_AIMED) return stop(`That matches ${picked.rows.length.toLocaleString('en-US')} ${app.entity(aimedAt.entity)!.many}, more than one change takes (${MOST_AIMED.toLocaleString('en-US')}). Narrow it and say what you narrowed it to.`);
      return { aim: { ids: picked.rows.map((row) => String(row.id)), by: 'filter' } };
    } else if (aimedAt && !aimedAt.standalone && !given.length && args.pointed === true) {
      const entity = app.entity(aimedAt.entity)!;
      /* Every row of the kind's own table, ticked at once, is past what a request carries by id: it is the table as it is filtered and searched now, worked out here from the records and the table's own controls. */
      const whole = focus ? [focus.focus, ...(focus.others ?? [])].find((one) => one.kind === 'rows' && one.all && one.count > one.ids.length && entity.list?.table === one.table) : undefined;
      const shown = whole ? shownIn(entity, await server.read(person, entity.id), onScreen ?? [], { today: server.today(person), locale: server.locale }) : null;
      if (shown && 'problem' in shown) return stop(shown.problem);
      if (shown && shown.ids.length > MOST_AIMED) return stop(`That is ${shown.ids.length.toLocaleString('en-US')} ${entity.many}, more than one change takes (${MOST_AIMED.toLocaleString('en-US')}). Ask them to narrow the table first.`);
      const pointed = shown ? shown.ids : focus ? [focus.focus, ...(focus.others ?? [])].flatMap((one) => (one.kind === 'rows' ? one.ids : one.kind === 'record' ? [one.id] : [...(one.row ? [one.row] : []), ...(one.rows ?? [])])) : [];
      /* Only the ones that are of the action's kind: a ticked row of another table is not a target. */
      const theirs = pointed.length ? (server.pick ? await server.pick(person, aimedAt.entity, pointed) : (await server.read(person, aimedAt.entity)).filter((record) => pointed.includes(record.id))) : [];
      if (!theirs.length) return stop(`The person is pointing at no ${app.entity(aimedAt.entity)!.one} on their page, so nothing was proposed. Ask which they mean.`);
      return { aim: { ids: theirs.map((record) => record.id), by: 'pointed' } };
    }
    return { aim: null };
  };

  /* Several changes held as one, settled by the person's permission and told back: what each would do, or did. */
  const severalResult = async (person: AppPerson, shownFirst: AppPreview | { nothing: true; skipped: Record<string, number> }, extra: Record<string, unknown> = {}): Promise<AppToolResult> => {
    const made = 'nothing' in shownFirst ? shownFirst : await server.settle(person, shownFirst);
    if ('nothing' in made) return { text: asText({ proposed: false, left_alone: made.skipped, next: 'Nothing would change. Say why in a sentence.' }) };
    const done = made.status === 'confirmed';
    const steps = made.steps ?? [{ title: made.title, facts: made.facts }];
    return {
      preview: made,
      text: asText({
        ...(done ? { made: true } : { proposed: true }),
        ...extra,
        ...(agent ? { change_id: made.id } : {}),
        changes: steps.map((step) => ({ what: step.title, [done ? 'moved' : 'will']: Object.fromEntries(step.facts.map((fact) => [fact.label, fact.value])), ...('blocked' in step && step.blocked ? { blocked: true } : {}) })),
        ...(Object.keys(made.skipped).length ? { left_alone: made.skipped } : {}),
        ...(made.irreversible ? { cannot_be_undone: made.irreversible } : {}),
        next: agent
          ? made.step.step === 'refuse'
            ? agentBlocked(server, made)
            : `Nothing has changed. ${made.step.step === 'ask' ? 'Tell the person what will change, then call apply_change with this change_id: their page shows them the changes to confirm, and the call waits for their answer.' : 'The person always allows these actions, so do not ask them: call apply_change with this change_id now, then tell them what changed.'}`
          : nextLine(server, made),
      }),
    };
  };

  const propose: AppTool = {
    name: agent ? 'preview_change' : 'propose_change',
    title: 'Preview a change',
    description: `Works out one change and ${agent ? 'holds it for apply_change' : 'puts it in front of the person on a card'}. ${agent ? 'It changes nothing: it says' : 'An action on Ask first waits there for the person to allow it; one they always allow is made at once and says so. It says'} which records the change applies to, which it leaves alone and why, and what moves from what to what. Leave out a param or a record the person did not give: it takes its default, or the person is asked for it on a card. The actions are listed with the app's features.`,
    readOnly: agent,
    input: {
      type: 'object',
      additionalProperties: false,
      required: ['action'],
      properties: {
        action: { type: 'string', enum: app.actions.map((action) => action.id) },
        records: { type: 'array', items: { type: 'string' }, maxItems: 500, description: 'The ids (or exact names) of the records it acts on. Empty for an action that acts on none or finds its own, and when `where`, `search` or `pointed` says which.' },
        where: { ...WHERE_SCHEMA, description: `Aims the change at every record of the action's kind that these conditions pick out, as find_records reads them, in place of \`records\`: for a change to all that match (every unpaid one, all in a category), however many. ${WHERE_SCHEMA.description}` },
        search: { type: 'string', description: 'With or without `where`: only the records these words are found in.' },
        pointed: { type: 'boolean', description: 'True to aim it at what the person points at on their page: the rows they ticked, or the record they have open. In place of `records`.' },
        ...(agent ? {} : { all: { type: 'boolean', description: 'True to aim it at every record of the kind, only when the person said all or every one of them. Never when they named none: leave it out and they are asked which.' } }),
        params: { type: 'object', description: "The action's params by name, as listed for it." },
        ...(agent ? {} : {
          suggested: { type: 'object', description: 'What you worked out from the person’s words where they did not state it outright, by param: a date from an age, a choice from a description. It is never set: its question shows it picked and marked as suggested, for the person to keep or correct. What they stated outright goes in `params`, never here.' },
          asking: { type: 'array', items: { type: 'string' }, maxItems: 8, description: 'Params the person named with no value, or left open ("change the price", "a bit cheaper", "push it back", "one of my accounts", "not sure which", or their answer to What should change?): each is asked on a card, and nothing else is.' },
          complete: { type: 'boolean', description: 'True only when the person’s own message says to leave the rest out, in words like "just the name", "nothing else" or "leave the rest blank". Never because they gave few details: then leave it out, and the rest is asked.' },
        }),
      },
    },
    trace: (args) => `Worked out what ${app.action(String(args.action))?.label.toLowerCase() ?? 'the change'} would do`,
    run: guarded(async (args, { person, agent: client, pressed, focus, said, controls: onScreen }) => {
      /* A press already did what it does, so proposing again would make the change twice where its action is always allowed. */
      if (pressed) return { text: asText({ proposed: false, next: 'This message is a press on a card, not a request, and what it did is said above. Say that in one short sentence, and propose nothing.' }) };
      /* Which records: the ones named, or the ones a filter picks out or the person points at, worked out here from the store so a change to hundreds never rests on a list the model wrote out. */
      const aimedAt = app.action(String(args.action));
      /* A record to bring in is named, never filtered for: it is not among the ones there are yet. */
      const given = Array.isArray(args.records) && args.records.length ? args.records.map(String) : aimedAt?.creates && !aimedAt.standalone && typeof args.search === 'string' && args.search.trim() ? [args.search.trim()] : [];
      const asked = statedOutright(aimedAt, args.params, args.suggested, said);
      strayRecords(aimedAt, given, asked);
      /* First, so a record of another kind handed over as the one to act on is put where it belongs, and the one acted on is then read from the person's words. */
      await aboutRecords(server, person, aimedAt, given, asked);
      /* Named in the person's own words and not in the call: the one record their message plainly names is the one meant. */
      /* That holds over a search the call made of part of the name: a search that also finds its neighbours is not what the person asked for when they wrote one name out whole. */
      if (!agent && aimedAt && !aimedAt.standalone && !aimedAt.finds && !given.length && !(Array.isArray(args.where) && args.where.length) && args.pointed !== true && args.all !== true) {
        const entity = app.entity(aimedAt.entity)!;
        const one = namedIn(said?.at(-1), (await server.read(person, aimedAt.entity, { all: true })).filter((row) => { try { return !aimedAt.skip(row.values, {} as never); } catch { return true; } }).map((row) => ({ id: row.id, name: nameOf(entity, row) })));
        if (one) given.push(one);
      }
      if (!agent) await onlyRecord(server, person, aimedAt, given, (Array.isArray(args.where) && args.where.length > 0) || (typeof args.search === 'string' && args.search.trim() !== '') || args.pointed === true || args.all === true);
      const aimed = await aimFor(aimedAt, args, given, { person, focus, onScreen, lastSaid: said?.at(-1) });
      if ('stop' in aimed) return aimed.stop;
      const { aim } = aimed;
      /* Words of the person's own (a name, a note, a category outside the list) are kept only when the person's own messages hold them: one the model thought up is left out, said to be left out, and asked for if the change needs it. */
      const notSaid: string[] = [];
      const thoughtUp: Record<string, unknown> = {};
      if (!agent && aimedAt && said) {
        const heard = plainWords(said.join('\n'));
        for (const [name, kind] of Object.entries(aimedAt.params)) {
          const value = asked[name];
          if (typeof value !== 'string' || !value.trim()) continue;
          const own = kind.kind === 'text' ? kind.said : kind.kind === 'date' ? kind.said : kind.kind === 'choice' && kind.other?.said && !kind.options.some((option) => option.value === value || option.label.toLowerCase() === value.toLowerCase());
          /* A date is the person's own when its year is in their words: one worked out from an age has none there. */
          const theirs = kind.kind === 'date' ? heard.includes(value.slice(0, 4)) : heard.includes(plainWords(value));
          if (own && !theirs && !leavesItToYou(said.at(-1), server.locale)) {
            delete asked[name];
            notSaid.push(kind.label);
            /* Never set, and not thrown away: where it is asked for, its question shows it picked as a suggestion. */
            thoughtUp[name] = value;
          }
        }
      }
      /* One at a time, asked of a few, with everything each needs: every one is its own step on one card with one answer, as if they had been asked for in turn. What a step still needs falls through to the question below, which asks which to start with. */
      const few = aimedAt?.single ? (aim ? aim.ids : given) : [];
      if (aimedAt && few.length > 1 && few.length <= MOST_STEPS) {
        const each = await server.previewSequence(person, { steps: few.map((id) => ({ action: aimedAt.id, ids: [id], params: asked })), source: agent ? 'agent' : 'assistant', ...(client ? { agent: client } : {}) }).catch(() => null);
        if (each) return severalResult(person, each, { each: `${aimedAt.label} takes one ${app.entity(aimedAt.entity)!.one} at a time, so each is a step of its own on the one card.` });
      }
      /* The only record of its kind is the one meant: nothing is asked that has one answer. */
      const only = aimedAt && !aimedAt.standalone && !aimedAt.finds && !aim && !given.length ? await server.read(person, aimedAt.entity) : [];
      const targets = aim ? aim.ids : given.length ? given : only.length === 1 ? [only[0].id] : given;
      /* How sure the request is decides what is asked (agent-ready.md, rule 8). What the person named without a value is asked, and only that. A new record with most of its form blank has the rest asked once, in one set; with most of it given, or once they have answered, it is made as it stands. */
      /* A detail said back as a person reads it: an amount as money, a choice by its label, a date as a day, by the record's own field where the input is one. */
      const saidBack = (action: AppDefinition['actions'][number], name: string, kind: ParamKind, value: unknown): string => {
        const field = app.entity(action.entity)?.fields?.[name];
        if (kind.kind === 'choice') return kind.options.find((option) => option.value === value)?.label ?? String(value);
        if (field && typeof field === 'object') return writeValue(field, value, server.locale);
        return String(value);
      };
      const card = (questions: AppQuestion[], action: AppDefinition['actions'][number]): AppToolResult => {
        /* Skipped once, the same card is never put up again. */
        if (skippedAll(questions, said)) return skippedResult(questions);
        const kept = Object.entries(action.params).flatMap(([name, kind]) => (kind.kind !== 'lines' && !isCleared(kind, asked[name]) && typeof asked[name] !== 'object' ? [`${kind.label} ${saidBack(action, name, kind, asked[name])}`] : []));
        const heardFirst = kept.length ? `So far I have ${kept.slice(0, 4).join(', ')}. ` : '';
        return {
          text: asText({ proposed: false, asked: questions.map((question) => question.prompt), ...(kept.length ? { so_far: kept } : {}), next: `Nothing has changed. The person is being asked for this on a card. When they answer, call propose_change again with everything they have said, leaving out what they skipped. Say one short sentence${kept.length ? ' that says back what you have so far, each detail as they gave it' : ''}, and do not repeat the questions.` }),
          questions: { questions, ...(questions.length > 1 ? { intro: `${heardFirst}${questions.some((question) => question.optional) ? (heardFirst ? 'A few more details. Skip any you don’t have.' : 'A few details first. Skip any you don’t have.') : heardFirst ? 'A few more details.' : 'A few details first.'}` } : heardFirst ? { intro: `${heardFirst}One more thing.` } : {}) },
        };
      };
      const answered = answersACard(aimedAt ? [aimedAt] : [], said);
      /* A record an input names that the person's words do not single out is never picked for them: it is left out, and its question, asked with whatever else is missing, offers only the ones it could be. */
      const narrowed: Record<string, string[]> = {};
      if (!agent && aimedAt && said && !answered) {
        for (const [name, kind] of Object.entries(aimedAt.params)) {
          if (kind.kind !== 'record' || typeof asked[name] !== 'string') continue;
          const rows = (await Promise.all([kind.entity, ...(kind.also ?? [])].map(async (each) => { const entity = app.entity(each); return entity ? (await server.read(person, each)).filter((row) => !kind.check?.(row.id) && !kind.takes?.(row.values, row.id)).map((row) => ({ id: row.id, name: nameOf(entity, row), also: Object.values(row.values).filter((value): value is string => typeof value === 'string' && value.length > 0 && value.length <= 24).join(' ') })) : []; }))).flat();
          const could = couldAlsoBe(rows, asked[name] as string, said);
          if (!could) continue;
          delete asked[name];
          narrowed[name] = could;
        }
      }
      const narrowly = <Ask extends object>(ask: Ask): Ask => (Object.keys(narrowed).length ? { ...ask, options: { ...(ask as { options?: Record<string, string[]> }).options, ...narrowed } } : ask);
      /* The person said one and the call aims at several: they are asked which of those, and nothing is made for all of them. Read from the action's own word for the thing, so it holds only in English. */
      const thing = aimedAt?.wording?.thing;
      const heardLast = said?.at(-1) ?? '';
      const word = (text: string) => new RegExp(`\\b${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      if (!agent && aimedAt && thing && targets.length > 1 && english(server.locale) && word(thing.one).test(heardLast) && !word(thing.many).test(heardLast) && !/\b(all|every|each|both|two|three|four|\d+)\b/i.test(heardLast)) {
        const questions = await questionsFor(server, person, aimedAt, { params: [], record: true, among: targets, only: true }, asked, [], { said: heardLast });
        if (questions) return card(questions, aimedAt);
      }
      if (!agent && aimedAt) {
        /* On a new record, a detail named with no value is one the person's own message names ("not sure about the price"): a small model now and then lists one nobody mentioned, and that is not asked. */
        const lastHeard = plainWords(said?.at(-1) ?? '');
        const mentioned = (name: string) => !said || !aimedAt.creates || [name, ...aimedAt.params[name].label.split(/[^\p{L}]+/u).filter((word) => word.length >= 4 && !/^(what|with|from|into|that|this|which|when|where)$/i.test(word))].some((word) => lastHeard.includes(word.toLowerCase()));
        const naming = (Array.isArray(args.asking) ? args.asking.map(String) : []).filter((name) => aimedAt.params[name] && mentioned(name) && (!aimedAt.creates || aimedAt.params[name].optional) && aimedAt.params[name].kind !== 'lines' && isCleared(aimedAt.params[name], asked[name]));
        /* Every param named is nothing named: what to change is asked. */
        const askable = Object.values(aimedAt.params).filter((kind) => kind.kind !== 'lines' && kind.ask !== false).length;
        if (!aimedAt.creates && askable > 1 && (naming.length >= askable || (naming.length >= askable - 1 && naming.length > 2))) naming.length = 0;
        /* On a new record, only once what it cannot do without is there: until then its own form is what is asked. */
        const ready = !aimedAt.creates || Object.entries(aimedAt.params).every(([name, kind]) => kind.optional || !isCleared(kind, asked[name]));
        /* A new record with most of its form blank is asked for all of it at once, what they named included: one set, never the named detail now and the rest after. */
        if (naming.length && ready && !(aimedAt.creates && mostlyBlank(aimedAt, asked))) {
          const questions = await questionsFor(server, person, aimedAt, narrowly({ params: [...naming, ...Object.keys(narrowed).filter((name) => !naming.includes(name))], record: !targets.length && !aimedAt.standalone && !aimedAt.finds, only: true }), asked, targets, { said: said?.at(-1), suggested: { ...thoughtUp, ...(typeof args.suggested === 'object' && args.suggested !== null ? (args.suggested as Record<string, unknown>) : {}) } });
          if (questions) return card(questions, aimedAt);
        }
      }
      const shownFirst = await server
        .preview(person, {
          action: String(args.action),
          ids: targets,
          params: asked,
          source: agent ? 'agent' : 'assistant',
          ...(client ? { agent: client } : {}),
        })
        .catch(async (error: unknown) => {
          /* All that is in the way is something not said: the person is asked on a card, with the answers the app takes, so what is offered never rests on the model's wording. An agent asks in its own app. */
          const action = app.action(String(args.action));
          const questions = !agent && error instanceof AppError && error.ask && action ? await questionsFor(server, person, action, narrowly(error.ask), asked, targets, { said: said?.at(-1), suggested: { ...thoughtUp, ...(typeof args.suggested === 'object' && args.suggested !== null ? (args.suggested as Record<string, unknown>) : {}) } }) : null;
          if (!questions || !action) throw error;
          return { questions, action, ...(error instanceof AppError && error.ask?.among ? { oneAtATime: error.message } : {}) };
        });
      if ('questions' in shownFirst) {
        const { questions } = shownFirst;
        if (skippedAll(questions, said)) return skippedResult(questions);
        /* What was heard, said back before the rest is asked, so the person sees nothing they gave was lost. */
        const kept = Object.entries(shownFirst.action.params).flatMap(([name, kind]) => (kind.kind !== 'lines' && !isCleared(kind, asked[name]) && typeof asked[name] !== 'object' ? [`${kind.label} ${saidBack(shownFirst.action, name, kind, asked[name])}`] : []));
        const heardFirst = kept.length ? `So far I have ${kept.slice(0, 4).join(', ')}. ` : '';
        return {
          text: asText({ proposed: false, asked: questions.map((question) => question.prompt), ...('oneAtATime' in shownFirst && shownFirst.oneAtATime ? { one_at_a_time: shownFirst.oneAtATime } : {}), next: 'Nothing has changed. The person is being asked for this on a card. When they answer, call propose_change again with everything they have said, and leave out anything they skipped: never fill in what they skipped.' }),
          /* One question is its own opening; a set says what it is, and that what can be skipped may be. */
          /* One question alone names the change it is for, so its answer is read as that change's and never as a new request. */
          questions: { questions, ...('oneAtATime' in shownFirst && shownFirst.oneAtATime ? { intro: `${shownFirst.oneAtATime} Which one first?` } : questions.length > 1 ? { intro: `${heardFirst}${questions.some((question) => question.optional) ? (heardFirst ? 'A few more details. Skip any you don’t have.' : 'A few details first. Skip any you don’t have.') : heardFirst ? 'A few more details.' : 'A few details first.'}` } : { intro: `${heardFirst}${stepIntro(shownFirst.action.label, questions)}` }) },
        };
      }
      if (!agent && aimedAt && !('nothing' in shownFirst)) {
        /* A usual answer is a suggestion the person sees, never one filled in unseen: where the rest is there, it alone is asked. */
        const usualLeft = aimedAt.creates ? Object.entries(aimedAt.params).filter(([name, kind]) => kind.usual && kind.ask !== false && isCleared(kind, asked[name])).map(([name]) => name) : [];
        const rest = mostlyBlank(aimedAt, asked);
        /* Given most of its form, it is made as it stands: a usual answer left out is then said as not set, never one more question. */
        if ((rest || (usualLeft.length && !mostlyGiven(aimedAt, asked))) && !answered && !(args.complete === true && saysThatIsAll(said?.at(-1), server.locale))) {
          const questions = await questionsFor(server, person, aimedAt, { params: rest ? [] : usualLeft, ...(rest ? {} : { only: true }) }, asked, targets, { said: said?.at(-1), suggested: { ...thoughtUp, ...(typeof args.suggested === 'object' && args.suggested !== null ? (args.suggested as Record<string, unknown>) : {}) } });
          if (questions) {
            /* Worked out first, so a new record the app would refuse is refused and never asked about; what it worked out is let go. */
            await server.dismiss(person, shownFirst.id).catch(() => null);
            return card(questions, aimedAt);
          }
        }
      }
      const made = 'nothing' in shownFirst ? shownFirst : await server.settle(person, shownFirst);
      if ('nothing' in made) return { text: asText({ proposed: false, left_alone: made.skipped, next: 'Nothing would change. Say why in a sentence.' }) };
      const done = made.status === 'confirmed';
      const shown = agent || made.step.step !== 'refuse';
      const unlisted = aimedAt ? Object.entries(aimedAt.params).flatMap(([name, kind]) => (kind.kind === 'choice' && kind.other && !kind.multiple && typeof asked[name] === 'string' && asked[name] && !kind.options.some((option) => [option.value, option.label].some((text) => text.toLowerCase() === String(asked[name]).trim().toLowerCase())) ? [`${kind.label}: ${String(asked[name])}`] : [])) : [];
      /* What a new record was made without: each detail its form has that nobody gave. */
      const blank = aimedAt ? Object.entries(aimedAt.params).flatMap(([name, kind]) => (kind.optional && kind.ask !== false && kind.kind !== 'lines' && isCleared(kind, asked[name]) ? [kind.label] : [])) : [];
      return {
        preview: made,
        text: asText({
          ...(done ? { made: true } : { proposed: true }),
          ...(agent ? { change_id: made.id } : {}),
          title: made.title,
          /* What was left out, said so: a detail the person never gave, and what a new record was made without. Never told as if it were set. */
          ...(notSaid.length ? { left_out: notSaid, because: 'The person did not say these, so they were not set. Say so; do not say they were set.' } : {}),
          /* An answer of the person's own where a list is only a start: taken as written, and said to be new, so nobody reads it as one of the list's. */
          ...(unlisted.length ? { not_on_the_list: unlisted, say_new: 'These were not among the choices and were taken as written. Say so in a few words.' } : {}),
          ...(aimedAt?.creates && blank.length ? { not_set: blank, say_not_set: 'Say in a few words that these are not set yet.' } : {}),
          /* How far it reached, so the reply says what "all of them" came to and never leaves the person to find out from the card. */
          ...(aim ? { aimed_at: aim.by === 'filter' ? `the ${aim.ids.length} that match what was asked` : `the ${aim.ids.length} the person points at`, changes: made.ids.length, say: 'Say in the reply what was matched and how many it changes.' } : {}),
          /* Blocked, the reply is about that alone, so the change's figures stay out of it. */
          ...(shown ? { [done ? 'moved' : 'will']: Object.fromEntries(made.facts.map((fact) => [fact.label, fact.value])) } : {}),
          ...(Object.keys(made.skipped).length ? { left_alone: made.skipped } : {}),
          ...(made.irreversible ? { cannot_be_undone: made.irreversible } : {}),
          next: agent
            ? made.step.step === 'refuse'
              ? agentBlocked(server, made)
              : `Nothing has changed. ${made.step.step === 'ask' ? 'Tell the person what will change, then call apply_change with this change_id: their page shows them the change to confirm, and the call waits for their answer.' : 'The person always allows this action, so do not ask them: call apply_change with this change_id now, then tell them what changed.'}`
            : nextLine(server, made),
        }),
      };
    }),
  };

  /* Several changes in one request, on one card: worked out in order, each over the records as the ones before it leave them, and answered once. */
  const proposeSeveral: AppTool = {
    name: agent ? 'preview_changes' : 'propose_changes',
    title: 'Preview several changes',
    description: `Works out two or more changes asked for together, in the order given, and ${agent ? 'holds them as one change for apply_change' : 'puts them on one card with one answer'}: each is worked out over the records as the ones before it leave them, so a later one may act on what an earlier one made. Use it whenever one request asks for more than one change. One of them blocked blocks them all, and one that needs asking asks for all. Each change is an action with its records and params, as ${agent ? 'preview_change' : 'propose_change'} takes them.`,
    readOnly: agent,
    input: {
      type: 'object',
      additionalProperties: false,
      required: ['changes'],
      properties: {
        changes: {
          type: 'array',
          minItems: 2,
          maxItems: 8,
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['action'],
            properties: {
              action: { type: 'string', enum: app.actions.map((action) => action.id) },
              records: { type: 'array', items: { type: 'string' }, maxItems: 500, description: 'The ids (or names) of the records it acts on. Empty when `where`, `search` or `pointed` says which.' },
              where: { ...WHERE_SCHEMA, description: 'Aims this change at every record its conditions pick out, as propose_change does, in place of `records`.' },
              search: { type: 'string', description: 'With or without `where`: only the records these words are found in.' },
              pointed: { type: 'boolean', description: 'True to aim this change at what the person points at on their page.' },
              params: { type: 'object', description: "The action's params by name. Leave out what the person did not say: they are asked for it on a card." },
              ...(agent ? {} : { suggested: { type: 'object', description: 'What you worked out from the person’s words where they did not state it outright, by param: a date from an age, a choice from a description. It is never set: its question shows it picked and marked as suggested, for the person to keep or correct. What they stated outright goes in `params`, never here.' } }),
            },
          },
        },
      },
    },
    trace: (args) => `Worked out ${Array.isArray(args.changes) ? args.changes.length : 'the'} changes in order`,
    run: guarded(async (args, { person, agent: client, pressed, focus, said, controls: onScreen }) => {
      if (pressed) return { text: asText({ proposed: false, next: 'This message is a press on a card, not a request, and what it did is said above. Say that in one short sentence, and propose nothing.' }) };
      const asked = (Array.isArray(args.changes) ? args.changes : []) as { action?: unknown; records?: unknown; params?: unknown; suggested?: unknown; where?: unknown; search?: unknown; pointed?: unknown }[];
      /* Each change is aimed as one by itself is: by the records named, by what a filter picks out, or by what the person points at. */
      const steps: { action: string; ids: string[]; params: unknown; suggested?: unknown }[] = [];
      for (const change of asked) {
        /* A record to bring in is named, never filtered for: a search on a step that makes a new record is the name of what it is about, as for one change alone. */
        const made = app.action(String(change.action));
        const sought = made?.creates && !made.standalone && typeof change.search === 'string' && change.search.trim() && !(Array.isArray(change.records) && change.records.length) ? change.search.trim() : null;
        if (sought) delete change.search;
        const given = Array.isArray(change.records) && change.records.length ? change.records.map(String) : sought ? [sought] : [];
        const stepAction = app.action(String(change.action));
        const stepParams = statedOutright(stepAction, change.params, change.suggested, said);
        strayRecords(stepAction, given, stepParams);
        await aboutRecords(server, person, stepAction, given, stepParams);
        if (!agent) await onlyRecord(server, person, stepAction, given, (Array.isArray(change.where) && change.where.length > 0) || (typeof change.search === 'string' && change.search.trim() !== '') || change.pointed === true);
        const aimed = await aimFor(stepAction, change as Record<string, unknown>, given, { person, focus, onScreen, lastSaid: said?.at(-1) });
        if ('stop' in aimed) return aimed.stop;
        /* A record a step brings in, named in the person's own words and not in the call. */
        /* And the record a step acts on, where the call left it out and the message plainly names one of its kind: "from the Family Account" said once is not asked for again. */
        if (!agent && stepAction && !stepAction.standalone && !stepAction.finds && !given.length && !aimed.aim) {
          const entity = app.entity(stepAction.entity)!;
          const one = namedIn(said?.at(-1), (await server.read(person, stepAction.entity, { all: true })).filter((row) => { try { return !stepAction.skip(row.values, {} as never); } catch { return true; } }).map((row) => ({ id: row.id, name: nameOf(entity, row) })));
          if (one) given.push(one);
        }
        steps.push({ action: String(change.action), ids: aimed.aim ? aimed.aim.ids : given, params: stepParams, suggested: change.suggested });
      }
      /* The one new record among them with most of its form blank has the rest asked first, once, as it would be alone. Several new records asked for together are a batch: each is made as it was given, since a form apiece is not what was asked, and only a usual answer left out is still asked. */
      if (!agent && !answersACard(steps.flatMap((step) => app.action(step.action) ?? []), said)) {
        const lone = steps.filter((step) => app.action(step.action)?.creates).length === 1;
        for (const step of steps) {
          const action = app.action(step.action);
          const params = (typeof step.params === 'object' && step.params !== null ? step.params : {}) as Record<string, unknown>;
          const required = action ? Object.entries(action.params).every(([name, kind]) => kind.optional || !isCleared(kind, params[name])) : false;
          const usualLeft = action?.creates && required && !mostlyGiven(action, params) ? Object.entries(action.params).filter(([name, kind]) => kind.usual && kind.ask !== false && isCleared(kind, params[name])).map(([name]) => name) : [];
          const questions = action && lone && mostlyBlank(action, params) ? await questionsFor(server, person, action, { params: [] }, params, step.ids, { said: said?.at(-1), suggested: step.suggested }) : action && usualLeft.length ? await questionsFor(server, person, action, { params: usualLeft, only: true }, params, step.ids, { said: said?.at(-1), suggested: step.suggested }) : null;
          if (questions && action) return { text: asText({ proposed: false, for: action.label, asked: questions.map((question) => question.prompt), next: 'Nothing has changed. The person is being asked for this on a card. When they answer, call propose_changes again with every change as before and what they said, and leave out anything they skipped.' }), questions: { questions, intro: stepIntro(action.label, questions) } };
        }
      }
      const shownFirst = await server
        .previewSequence(person, { steps, source: agent ? 'agent' : 'assistant', ...(client ? { agent: client } : {}) })
        .catch(async (error: unknown) => {
          /* One of them is missing something only the person can say: they are asked for it on a card, as for one change, and the rest waits with it. An agent asks in its own app. */
          const at = error instanceof AppError ? error.ask?.step : undefined;
          const action = at === undefined ? undefined : app.action(steps[at].action);
          const params = (at === undefined || typeof steps[at].params !== 'object' || steps[at].params === null ? {} : steps[at].params) as Record<string, unknown>;
          const questions = !agent && error instanceof AppError && error.ask && action ? await questionsFor(server, person, action, error.ask, params, steps[at!].ids, { said: said?.at(-1), suggested: steps[at!].suggested }) : null;
          if (!questions || !action) throw error;
          return { questions, action };
        });
      if ('questions' in shownFirst) {
        const { questions, action } = shownFirst;
        if (skippedAll(questions, said)) return skippedResult(questions);
        return {
          text: asText({ proposed: false, for: action.label, asked: questions.map((question) => question.prompt), next: 'Nothing has changed. The person is being asked for this on a card. When they answer, call propose_changes again with every change as before and what they said, and leave out anything they skipped.' }),
          questions: { questions, intro: stepIntro(action.label, questions) },
        };
      }
      /* An answer of the person's own where a list is only a start, in any of the steps: said to be new, as it is for one change alone. */
      const unlisted = steps.flatMap((step) => {
        const action = app.action(step.action);
        const given = (typeof step.params === 'object' && step.params !== null ? step.params : {}) as Record<string, unknown>;
        return action ? Object.entries(action.params).flatMap(([name, kind]) => (kind.kind === 'choice' && kind.other && !kind.multiple && typeof given[name] === 'string' && given[name] && !kind.options.some((option) => [option.value, option.label].some((text) => text.toLowerCase() === String(given[name]).trim().toLowerCase())) ? [`${kind.label}: ${String(given[name])}`] : [])) : [];
      });
      return severalResult(person, shownFirst, unlisted.length ? { not_on_the_list: unlisted, say_new: 'These were not among the choices and were taken as written. Say so in a few words.' } : {});
    }),
  };

  const recent: AppTool = {
    name: 'recent_changes',
    title: 'Recent changes',
    description: 'Lists the changes made in the app, newest first: what, when, by whom, through what (the page, the assistant or an agent), and whether it was undone. Use it for "what just changed" and "who did that".',
    readOnly: true,
    input: { type: 'object', additionalProperties: false, properties: { limit: { type: 'integer', minimum: 1, maximum: MOST_ROWS }, ...(agent ? {} : { show: { type: 'boolean', description: 'True when the person asked what changed, so the latest are listed on a card in the reply. Leave it out when you only need an id, to undo a change for instance.' } }) } },
    trace: () => 'Read the activity log',
    run: guarded(async (args, { person }) => {
      const entries = await server.log(person, Math.max(1, Math.min(MOST_ROWS, Number(args.limit ?? 10) || 10)));
      /* The latest few as a readout in the reply, so "what just changed?" is shown as well as said. An agent has no reply to draw in. */
      const shown = args.show === true ? entries.slice(0, RECENT_SHOWN) : [];
      return {
        text: asText({ changes: entries.map(({ id, title, at, person: by, source, client, undone, undoable, undoes, facts }) => ({ id, what: title, at, for: by, through: client ?? source, ...(undone ? { undone: true } : undoable && !undoes ? { can_undo: true } : {}), moved: facts?.map((fact) => `${fact.label}: ${fact.value}`) })), ...(!agent && shown.length ? { next: `A card lists the latest ${shown.length === 1 ? 'one' : shown.length}. Say what changed in a sentence or two, and do not repeat the card.` } : {}) }),
        ...(!agent && shown.length ? { card: { kind: 'chat-readout', data: { title: shown.length === 1 ? 'The latest change' : `The latest ${shown.length} changes`, icon: 'history', steps: shown.map((entry) => ({ title: `${entry.title}${entry.undone ? ' (undone)' : ''}`, facts: [...(entry.facts ?? [])] })) } } } : {}),
      };
    }),
  };

  const open: AppTool = {
    name: 'open_page',
    title: 'Open a page',
    description: `Takes the person to a page of the app, or to one record. The pages: ${pages.map((page) => `${page.id} (${page.label}${page.about ? `: ${page.about.slice(0, 90)}` : ''})`).join('; ')}.${placed.length ? ` A record of these kinds has a place of its own, opened by \`kind\` and \`record\` (its name or id): ${placed.map((entity) => entity.id).join(', ')}.` : ''} Use it whenever the person asks to go to, open, show or see a page or a record. Give \`page\`, or \`kind\` with \`record\`, never both.`,
    readOnly: true,
    input: {
      type: 'object',
      additionalProperties: false,
      properties: {
        page: { type: 'string', enum: pages.map((page) => page.id) },
        ...(placed.length ? { kind: { type: 'string', enum: placed.map((entity) => entity.id) }, record: { type: 'string', description: "The record's name or id" } } : {}),
      },
    },
    trace: (args) => (args.record ? `Opened ${String(args.record)}` : `Opened ${pages.find((page) => page.id === args.page)?.label ?? 'a page'}`),
    run: guarded(async (args, { person, path }) => {
      /* Where they were, for the card's way back. */
      const receipt = (to: { path: string; title: string }): AppReceipt => pageReceipt(to, path, (at) => pageAt(app, at)?.label);
      if (args.record !== undefined || args.kind !== undefined) {
        const entity = placed.find((row) => row.id === args.kind);
        if (!entity) return failed(`Name the kind of record to open: ${placed.map((row) => row.id).join(', ') || 'none has a page of its own'}.`);
        const said = plainWords(args.record);
        const all = await server.read(person, entity.id);
        const exact = all.filter((row) => row.id.toLowerCase() === String(args.record).toLowerCase() || plainWords(nameOf(entity, row)) === said);
        const found = exact.length ? exact : all.filter((row) => said && plainWords(nameOf(entity, row)).includes(said));
        if (!found.length) return failed(`No ${entity.one} is called "${String(args.record)}". Look it up with find_records first.`);
        if (found.length > 1) return whichOne(entity, String(args.record), found, 'open_page');
        const name = nameOf(entity, found[0]);
        const to = { path: entity.page!(found[0].id, found[0].values), title: name };
        return { text: asText({ opened: name, next: 'Say in a few words that it is open. A card says so, with the way back.' }), open: to, receipt: receipt(to) };
      }
      const page = pages.find((row) => row.id === args.page);
      if (!page) return failed(`There is no page called "${String(args.page)}". The pages: ${pages.map((row) => row.id).join(', ')}.`);
      const to = { path: page.path, title: page.label };
      return { text: pageOpenedText(page.label, true), open: to, receipt: receipt(to) };
    }),
  };

  /* One record on a card, for a question about it: every field it has a value for, as the app writes it, and the way to its page. */
  const show: AppTool = {
    name: 'show_record',
    title: 'Show a record',
    description: `Shows one record on a card in the reply: what is on file for it, with the way to its page. Use it whenever the person asks about one particular record by name (who or what it is, its details, how it stands). The kinds: ${app.entities.map((entity) => entity.id).join(', ')}. It returns the record too, so answer from it in a sentence or two and do not repeat the card's fields.`,
    readOnly: true,
    input: {
      type: 'object',
      additionalProperties: false,
      required: ['kind', 'record'],
      properties: { kind: { type: 'string', enum: app.entities.map((entity) => entity.id) }, record: { type: 'string', description: "The record's name or id" } },
    },
    trace: (args) => `Looked at ${String(args.record)}`,
    run: guarded(async (args, { person }) => {
      const entity = app.entity(String(args.kind));
      if (!entity) return failed(`Name the kind of record: ${app.entities.map((row) => row.id).join(', ')}.`);
      const said = plainWords(args.record);
      const all = await server.read(person, entity.id);
      const exact = all.filter((row) => row.id.toLowerCase() === String(args.record).toLowerCase() || plainWords(nameOf(entity, row)) === said);
      const found = exact.length ? exact : all.filter((row) => said && plainWords(nameOf(entity, row)).includes(said));
      if (!found.length) return failed(`No ${entity.one} is called "${String(args.record)}". Look it up with find_records first.`);
      if (found.length > 1) return whichOne(entity, String(args.record), found, 'show_record');
      const [record] = found;
      const title = nameOf(entity, record);
      const values = record.values as Record<string, unknown>;
      const facts = Object.entries(entity.fields)
        .filter(([key, field]) => !field.hidden && values[key] !== null && values[key] !== undefined && values[key] !== '')
        .map(([key, field]) => ({ label: field.label, value: writeValue(field, values[key], server.locale) }));
      return {
        text: asText({ shown: title, kind: entity.one, id: record.id, record: Object.fromEntries(facts.map((fact) => [fact.label, fact.value])), next: 'A card shows this. Answer what was asked in a sentence or two; do not list the fields again.' }),
        record: { entity: entity.id, one: entity.one, id: record.id, title, facts, ...(entity.page ? { opens: { path: entity.page(record.id, record.values), title } } : {}) },
      };
    }),
  };

  /* Any control on the person's screen, and several together: the screen's own tools (src/chat/screen.ts), the same a chat with no app has. */
  const ofScreen = (tool: ScreenTool): AppTool => ({ ...tool, readOnly: true, run: guarded(async (args, at) => tool.run(args, at)) });
  const [control, controlSeveral] = controlTools({ records: true }).map(ofScreen);
  /* The rows a chart counts, on the page that lists their kind: its table's filters and search set to what the chart ran over. */
  const rowsOf = (entity: AppEntity, spec: ChartSpec): AppChartRows | null => {
    const list = entity.list;
    if (!list?.table || !spec.rows.count) return null;
    return {
      path: list.path,
      title: list.title,
      noun: spec.rows.noun,
      controls: [
        { control: `${list.table}.filters`, value: spec.rows.filters.length ? JSON.stringify(spec.rows.filters) : 'none' },
        { control: `${list.table}.search`, value: spec.rows.search || 'none' },
      ],
    };
  };
  /* A chart of any kind of record, planned by the engine (chart.ts) from the records themselves: the model asks for measures and groups, and never writes a point. */
  const chart: AppTool = {
    name: 'draw_chart',
    title: 'Draw a chart',
    description: `${CHART_TOOL_DESCRIPTION} ${agent ? 'It returns the planned chart, every point included, for you to draw or describe.' : 'The chart is drawn in the reply, above your words.'} \`records\` names the kind; its columns are the fields listed for it with the app's features, and \`name\`. Money columns take sum, avg, min and max; group by a date column for a trend.`,
    readOnly: true,
    input: appChartSchema(kinds),
    trace: (args) => `Drew a chart of the ${app.entity(String(args.records))?.many ?? 'records'}`,
    run: guarded(async (args, { person }) => {
      const { records: kind, ...ask } = args as unknown as ChartAsk & { records: string };
      const entity = app.entity(String(kind));
      if (!entity) return failed(`There are no records called "${String(kind)}". The kinds are ${kinds.join(', ')}.`);
      const records = await server.read(person, entity.id);
      const source = entityChartSource(entity, records, { today: server.today(person), locale: server.locale });
      const plan = planChart(source, { ...ask, measures: Array.isArray(ask.measures) ? ask.measures : [] });
      if ('error' in plan) return failed(`That can't be drawn: ${plan.error} The columns of ${entity.many}: ${entityChartColumns(entity, records).map((column) => `${column.key}${column.type ? ` (${column.type})` : column.options ? ' (a choice)' : ''}`).join(', ')}.`);
      return agent
        ? { text: asText({ chart: plan.spec, ...chartFacts(plan) }) }
        : { chart: plan.spec, ...(rowsOf(entity, plan.spec) ? { chartRows: rowsOf(entity, plan.spec)! } : {}), text: asText({ ...chartFacts(plan), next: 'The chart is drawn above your reply. Say in one or two sentences what it shows, with one or two figures copied from this result, and never list its points.' }) };
    }),
  };
  /* Undo in words, for the assistant: the latest change that still stands, or one named from recent_changes. The same undo the card and the Activity page press. */
  const undoSaid: AppTool = {
    name: 'undo_change',
    title: 'Undo a change',
    description: 'Takes back one change that was made: the latest that can still be undone when no `change` is given, or the one recent_changes lists under that id. Use it when the person asks to undo, reverse or take back a change, in whatever words. It never undoes a second one, and a change that was only proposed has nothing to undo: its card dismisses it.',
    readOnly: false,
    input: { type: 'object', additionalProperties: false, properties: { change: { type: 'string', description: 'The id of the change, from recent_changes. Leave it out for the latest one.' } } },
    trace: () => 'Undid a change',
    run: guarded(async (args, { person, pressed }) => {
      /* A press on Undo already took it back: undoing again would take back the change before it. */
      if (pressed) return { text: asText({ undone: false, next: 'This message is a press on a card, and what it did is said above. Say that in one short sentence, and undo nothing more.' }) };
      const entries = await server.log(person, MOST_ROWS);
      const entry = typeof args.change === 'string' && args.change ? entries.find((row) => row.id === args.change) : entries.find((row) => row.undoable && !row.undone && !row.undoes);
      if (!entry) return failed(typeof args.change === 'string' && args.change ? 'No change has that id. Read recent_changes for the ids.' : 'There is no change left that can be undone.');
      if (entry.undone) return failed(`${entry.title} was already undone.`);
      if (!entry.undoable) return failed(`${entry.title} can no longer be undone.`);
      const back = await server.undo(person, entry.id, { source: 'assistant' });
      /* Taken back in part: what had been changed again since stays as it is, and the reply says so. */
      if (back.kept) return { receipt: { kind: 'undone', title: entry.title, facts: [] }, text: asText({ undone: true, in_part: true, what: entry.title, left_as_is: back.kept, next: `Most of it is undone. ${back.kept} ${back.kept === 1 ? 'part of it had' : 'parts of it had'} been changed again since and ${back.kept === 1 ? 'was' : 'were'} left as ${back.kept === 1 ? 'it is' : 'they are'}. Say both in one or two short sentences.` }) };
      /* Each fact, going back: what it moved to, then what it was. */
      const facts = (entry.facts ?? []).map((fact) => ({ label: fact.label, value: fact.value.includes(' → ') ? fact.value.split(' → ').reverse().join(' → ') : fact.value }));
      return { receipt: { kind: 'undone', title: entry.title, facts }, text: asText({ undone: true, what: entry.title, next: 'It is undone, and a card says so with what went back. Say so in one short sentence.' }) };
    }),
  };
  if (!agent) return named([find, show, propose, proposeSeveral, recent, undoSaid, ...(pages.length || placed.length ? [open] : []), control, controlSeveral, chart]);

  /* The same two for an outside agent. It has no page of its own, so each is done on the person's: their page does it within a few seconds, and says which agent asked. */
  const AWAY = 'The person does not have the app open right now, so there is no page to show it on. Their records and changes are all still yours to read and make.';
  const openForAgent: AppTool = {
    ...open,
    description: `${open.description} It opens on the person's own screen, if they have the app open: call app_overview to see where they are.`,
    run: guarded(async (args, at) => {
      if (!(await server.screen(at.person))) return failed(AWAY);
      const result = await open.run(args, at);
      if (!result.open) return result;
      await server.show(at.person, at.agent!, { open: result.open });
      return { text: asText({ asked: true, opening: result.open.title, next: 'Their page opens it within a few seconds and tells them you asked.' }) };
    }),
  };
  const controlForAgent: AppTool = {
    ...control,
    description: "Sets one control on the person's own screen by its id, as app_overview lists them under `screen` with their values now and what each accepts: a table's search, filters, sort and columns, the app's look, a panel. It changes no record. It works only while the person has the app open.",
    run: guarded(async (args, at) => {
      const seen = await server.screen(at.person);
      if (!seen) return failed(AWAY);
      const result = await control.run(args, { ...at, controls: seen.controls });
      if (!result.control) return result;
      const label = seen.controls.find((entry) => entry.id === result.control!.id)?.label ?? result.control.id;
      await server.show(at.person, at.agent!, { control: { ...result.control, label } });
      return { text: asText({ asked: true, control: label, value: result.control.value, next: 'Their page sets it within a few seconds and tells them you asked.' }) };
    }),
  };

  const overview: AppTool = {
    name: 'app_overview',
    title: 'What this app holds',
    description: `Describes ${app.name}: its features, their records and fields, its pages, and every action with its params and what the person lets you do. Also says where the person is now and which controls are on their screen, when they have the app open. Call it first.`,
    readOnly: true,
    input: { type: 'object', additionalProperties: false, properties: {} },
    trace: () => 'Read the app',
    run: guarded(async (_args, { person, agent: client }) => {
      const allowed = await server.permissions(person, client!.id);
      const seen = await server.screen(person);
      const screen = seen ? { page: placeOf(app, seen.path, () => []) ?? seen.path, controls: seen.controls.map(({ id, label, does, value, accepts, settable }) => ({ id, label, ...(does ? { does } : {}), value, ...(settable ? { accepts } : { reading: true }) })) } : 'The person does not have the app open right now.';
      return { text: asText({ app: appGuide(app), today: server.today(person), person: person.name, screen, always_allowed: app.actions.filter((action) => permissionOf(allowed, action) === 'always').map((action) => action.id), blocked: allowed.blocked, next: 'Find records, preview a change, then apply it. One always allowed is made as you apply it, so do not ask first. Any other is shown to the person on their page to confirm, and the call waits for them.' }) };
    }),
  };
  const apply: AppTool = {
    name: 'apply_change',
    title: 'Make a previewed change',
    description: 'Makes a change that preview_change worked out. Safe to repeat: a change is made once, and the same call again returns the same result. Unless the person always allows its action, their page shows them the change to confirm, and this waits for them.',
    readOnly: false,
    destructive: app.actions.some((action) => action.destructive),
    input: { type: 'object', additionalProperties: false, required: ['change_id'], properties: { change_id: { type: 'string' } } },
    trace: () => 'Made the change',
    run: guarded(async (args, { person, agent: client }) => {
      const id = String(args.change_id);
      let now = await server.look(person, id);
      if (now.source !== 'agent') return failed('That change was proposed in the app, so it is the person who confirms it there.');
      /* Each agent has permissions of its own, so none can carry out what another previewed under different ones. */
      if (now.agent !== client?.id) return failed('Another agent previewed that change. Preview it yourself first.');
      if (now.status === 'open' && now.step.step === 'ask') {
        await server.ask(person, id);
        for (const started = Date.now(); Date.now() - started < ASK_WAIT_MS; ) {
          await new Promise((resolve) => setTimeout(resolve, 700));
          now = await server.look(person, id);
          if (now.status !== 'open' || now.step.step !== 'ask') break;
        }
        if (now.status === 'open' && now.step.step === 'ask') return { text: asText({ applied: false, needs_permission: true, next: 'Nothing has changed yet. The person is being asked on their page, and allowing it there makes the change, whether or not you are waiting. Tell them, then call apply_change again with the same change_id to learn what they said: it is never made twice.' }) };
      }
      if (now.status === 'refused' || now.status === 'dismissed') return { text: asText({ applied: false, declined: true, next: 'The person said no, so nothing changed. Do not ask again unless they bring it up.' }) };
      if (now.status === 'undone') return { text: asText({ applied: true, undone: true, did: now.done, change_id: id, next: 'It was made, then taken back. Say so, and do not make it again unless they ask.' }) };
      const made = await server.confirm(person, id);
      return { text: asText({ applied: true, did: made.done, moved: Object.fromEntries(made.facts.map((fact) => [fact.label, fact.value])), change_id: id, ...(made.irreversible ? { cannot_be_undone: made.irreversible } : { undo: 'undo_change with this change_id takes it back.' }) }) };
    }),
  };
  const undo: AppTool = {
    name: 'undo_change',
    title: 'Undo a change',
    description: 'Takes back one change: the one named by its change_id from apply_change or recent_changes, or the latest that can still be undone when none is given. Named, it is safe to repeat: it never undoes a second one.',
    readOnly: false,
    input: { type: 'object', additionalProperties: false, properties: { change_id: { type: 'string', description: 'Leave it out for the latest change that still stands.' } } },
    trace: () => 'Undid a change',
    run: guarded(async (args, { person, agent: client }) => {
      /* None named: the latest that still stands, as the assistant's undo finds it. A line that records an undo is never the one meant. */
      const named = typeof args.change_id === 'string' && args.change_id ? args.change_id : (await server.log(person, MOST_ROWS)).find((row) => row.undoable && !row.undone && !row.undoes)?.id;
      if (!named) return failed('There is no change left that can be undone.');
      const entry = await server.undo(person, named, { source: 'agent', ...(client ? { agent: client } : {}) });
      return { text: asText({ undone: true, what: entry.title, ...(entry.kept ? { in_part: true, left_as_is: entry.kept } : {}) }) };
    }),
  };
  return named([overview, find, propose, proposeSeveral, apply, recent, undo, ...(pages.length || placed.length ? [openForAgent] : []), controlForAgent, chart]);
}

/** The feature and the record a path shows, so a chat knows what "this one" is with nothing told to it. */
export function placeOf(app: AppDefinition, path: string | null, records: (kind: string) => readonly ActionRecord[]): string | null {
  if (!path) return null;
  const [bare] = path.split('?');
  /* A record's own place first: it says the most. */
  for (const entity of app.entities) {
    if (!entity.page) continue;
    const record = records(entity.id).find((row) => entity.page!(row.id, row.values) === bare);
    if (record) return `The person is looking at the ${entity.one} ${nameOf(entity, record)} (id ${record.id}), at ${path}. "This" means that ${entity.one}. Its fields: ${JSON.stringify(readable(app, entity.id, record))}`;
  }
  const at = [...app.pages].filter((page) => bare === page.path || bare.startsWith(`${page.path === '/' ? '' : page.path}/`)).sort((a, b) => b.path.length - a.path.length)[0];
  if (!at) return `The person is on ${path}.`;
  const feature = app.features.find((row) => row.id === at.id);
  const last = decodeURIComponent(bare.slice(at.path.length).split('/').filter(Boolean)[0] ?? '');
  for (const entity of last && feature ? feature.records : []) {
    const record = records(entity.id).find((row) => row.id.toLowerCase() === last.toLowerCase());
    if (record) return `The person is on ${at.label}, looking at the ${entity.one} ${nameOf(entity, record)} (id ${record.id}). "This" means that ${entity.one}. Its fields: ${JSON.stringify(readable(app, entity.id, record))}`;
  }
  return `The person is on the ${at.label} page (${path})${at.about ? `, which shows: ${at.about}` : ''}. "This page" and "here" mean it.`;
}

/* How many of the records pointed at are written out; past it the ids say which, for find_records. */
const MAX_POINTED = 20;

/** The records behind what the person points at (rows ticked, a highlight in a row, a record open), read from the store by their ids, so an answer rests on the record and never on the words on the page. */
export function pointedAt(app: AppDefinition, state: SentReaderFocusState | null | undefined, records: (kind: string) => readonly ActionRecord[]): string | null {
  const ids = (state ? [state.focus, ...(state.others ?? [])] : []).flatMap((focus) => (focus.kind === 'rows' ? focus.ids : focus.kind === 'record' ? [focus.id] : [...(focus.row ? [focus.row] : []), ...(focus.rows ?? [])]));
  const wanted = new Set(ids);
  if (!wanted.size) return null;
  const found = app.entities.flatMap((entity) => records(entity.id).filter((record) => wanted.has(record.id)).map((record) => `the ${entity.one} ${nameOf(entity, record)} (id ${record.id}): ${JSON.stringify(readable(app, entity.id, record))}`));
  if (!found.length) return null;
  return `The records behind what the person points at, from the store:\n${found.slice(0, MAX_POINTED).join('\n')}${found.length > MAX_POINTED ? `\nand ${found.length - MAX_POINTED} more; look them up by id.` : ''}`;
}

/** What a request's model is told, from the store and never from the browser: where the person is, what the card they just pressed did, and the latest changes. */
export async function requestLines(server: AppServer, person: AppPerson, { path, preview, focus, controls, screenPress }: { path: string | null; preview?: AppPreview | null; focus?: SentReaderFocusState | null; controls?: readonly AppControlReading[] | null; screenPress?: boolean }): Promise<string> {
  const { app } = server;
  /* Only the records the request could mean: the ones its path names and the ones the person points at, fetched by id. A request never reads a whole kind to say where the person is. */
  const named = [
    ...new Set([
      ...(path ? decodeURIComponent(path).split(/[/?&=#:]+/).flatMap((part) => (part ? [part, part.toLowerCase(), part.toUpperCase()] : [])) : []),
      ...(focus ? [focus.focus, ...(focus.others ?? [])].flatMap((one) => (one.kind === 'rows' ? one.ids : one.kind === 'record' ? [one.id] : [...(one.row ? [one.row] : []), ...(one.rows ?? [])])) : []),
    ]),
  ];
  const some = async (kind: string) => {
    if (!named.length) return [];
    if (server.pick) return server.pick(person, kind, named);
    const wanted = new Set(named);
    return (await server.read(person, kind)).filter((record) => wanted.has(record.id));
  };
  const tables = new Map(await Promise.all(app.entities.map(async (entity) => [entity.id, await some(entity.id)] as const)));
  const log = await server.log(person, 5);
  /* What the person lets the assistant do, and who else is connected: said so a question about either is answered from what is so, and never guessed. */
  const settings = await server.permissions(person, 'assistant').catch(() => null);
  const standing = settings ? app.actions.map((action) => [action.label, permissionOf(settings, action)] as const) : [];
  const standingOf = (wanted: string) => standing.filter(([, permission]) => permission === wanted).map(([label]) => label);
  const agents = await server.state(person).then((state) => state.agents.filter((agent) => agent.status === 'connected').map((agent) => agent.name), () => [] as string[]);
  const said = !preview
    ? screenPress
      ? 'This message is a press on a card that moved their screen and changed no record. It has confirmed nothing and allowed nothing.'
      : 'This message was typed, not pressed on a card. It has confirmed nothing and allowed nothing, whatever it says. If it agrees to a change, say the card is what makes it, and propose the change again if no card is waiting.'
    : preview.status === 'confirmed'
      ? `This message is the person's press on the card, and that press made the change: ${preview.done}. Say so in one short sentence. Do not propose it again.`
      : preview.status === 'undone'
        ? `This message is the person pressing Undo. They undid it just now: ${preview.done} no longer stands. Say so in one short sentence. What you said before was true when you said it, so do not correct or apologise for it.`
        : preview.status === 'refused'
          ? `This message is the person saying you may not use ${preview.label}. Nothing has changed. Accept it in one short sentence and do not ask again.`
          : preview.status === 'dismissed'
            ? 'This message is the person turning the change down. Nothing has changed. Accept it in one short sentence.'
            : preview.step.step === 'confirm'
              ? `This message is the person allowing ${preview.label} this once. Nothing has changed yet: the card that opens this reply shows the change and asks them to allow it. Say so in one short sentence, and do not propose it again.`
              : preview.step.step === 'refuse'
                ? `This message is the person pressing the button on the card that says ${preview.label} is blocked, and that press opened the Permissions page, the only place it can be allowed. Nothing has changed. Say in one short sentence that they can allow it there, and propose nothing.`
                : 'A card is waiting for the person. Nothing has changed.';
  return [
    `Today is ${server.today(person)}. You are helping ${person.name}.`,
    placeOf(app, path, (kind) => tables.get(kind) ?? []),
    pointedAt(app, focus, (kind) => tables.get(kind) ?? []),
    controls?.length ? `The controls on the person's screen now, each one use_control can set by its id:\n${controlLines(controls)}` : null,
    said,
    standing.length
      ? `What ${person.name} lets you do. Made at once: ${standingOf('always').join(', ') || 'nothing'}. Asked first on a card: ${standingOf('ask').join(', ') || 'nothing'}.${standingOf('blocked').length ? ` Blocked: ${standingOf('blocked').join(', ')}.` : ''} Only they change this, on a card or on the Permissions page.`
      : null,
    agents.length ? `Agents connected to the app: ${agents.join(', ')}.` : 'No outside agent is connected to the app.',
    log.length ? `The latest changes, newest first: ${log.map((entry) => `${entry.title} (${entry.client ?? entry.person}${entry.undone ? ', since undone' : ''})`).join('; ')}.` : 'No changes have been made yet.',
  ]
    .filter(Boolean)
    .join('\n\n');
}

/** How the app's own assistant behaves, ahead of any words of the host's. */
export const ASSISTANT_RULES = `You can read the app's records, chart them, propose changes to them, open its pages and records, and set the controls on the person's screen. propose_change puts a change on a card, and only the person's answer on the card makes it. An action they always allow is made at once, and the tool says so.
- Look records up with find_records before you name, count or total anything. Never invent an id or a figure. A figure you gave earlier in the conversation is not a source: read it again before you repeat it.
- When asked for a change an action covers, in whatever words, call propose_change, even when nothing about it was said yet (a new record asked for with no details, or a record named to update, edit or change with no word on what): call it with what you have, and its card asks for the rest with the answers the app takes. Never ask for a change's details in words, and never with ask_user. Do not ask whether to: the card asks. That holds when the ask is for more records than the action takes, or leaves out what it needs: call it with every record asked about and what was said, and its card asks the person for the rest. What is in the way comes from the tool's answer, said in a sentence beside the card. When the person names what to change and not to what ("change the price", or their pick on What should change?), pass those params' names in asking, with no value made up, and never ask for the value in words yourself: the card asks, with the answers the app takes. An amount or a time given only roughly (a little cheaper, a bit later, next week, soon) and a choice left open (one of them, not sure which) are no value: leave it out and name its param in asking, so that is what the card asks. Pass complete true only when they say that is all there is (leave the rest blank, just the name). Call it at most once in a reply. When one request asks for two or more changes, call propose_changes once with all of them in order, never propose_change twice: they go on one card with one answer.
- When a change is for every record that matches something (all the unpaid ones, everything in a category), give propose_change the conditions in where; when it is for what the person has ticked or open on their page, give it pointed true. Never gather the ids yourself and write them out. Say in the reply how many it reached.
- When one message asks for two or more changes, call propose_changes with all of them in order, also when a later one only makes sense once an earlier one is made (a level given, then a move that needs one): each is worked out as the ones before it leave the records, so never hold one back to propose after the first is allowed.
- Answer what this message asks, and only that. Never carry out, redo or propose something from an earlier message unless this one asks for it again.
- When asked about one particular record by name (who someone is, what something is, how it stands), call show_record: its card shows what is on file, so answer in a sentence or two beside it.
- When asked what changed, or who changed something, call recent_changes with show true.
- When asked to undo, reverse or take back a change that was made, call undo_change, with no id for the latest one. Never say a change is undone without it. When they want only part of it back (one of two things changed together, or one record of several), do not undo the whole and do not say it cannot be done: propose the change that puts just that part back as it was, which the earlier card's from and to tell you.
- When asked for a chart, graph, plot or picture of the records, or to show a trend or a breakdown, call draw_chart. A plain question for a figure is answered in words. To change a chart you just drew, call it again with the whole ask and the change.
- When asked to go to, open or show a page or a record, call open_page. When what they ask to see, list, filter or sort is kept on another page than the one in front of them, call open_page for that page in the same reply, beside what you found: never only offer to open it. When asked to filter, sort, search, show, hide or set something on the page, call use_control with a control this message lists, or use_controls when the request sets two or more together (a table searched and sorted, say).
- Propose an action the person has blocked all the same when they ask for it: its card says it is blocked and leads to the Permissions page, the only place they can allow it.
- When a change is asked for and something it needs was not said (which record, an amount, a choice), call propose_change with what you do have and leave the rest out, also when you looked and found two or more records it could mean. It asks the person for the rest on a card, with the answers the app takes. Never ask for a change's details in words yourself, and never guess one. That holds when nearly everything is missing, or when two things are unclear at once ("move some money to Mia"): call propose_change with the action and the little you have, and its card asks for all the rest in one go. When they leave a name or a choice to you (you choose, up to you, or no answer to what you asked), choose a plain one that fits and pass it: do not ask again.
- When the person names someone or something for a change and nothing matches it, make no change: say what did not match and what there is. A different record, a usual answer or the person themself never stands in for a name that was not found.
- Never say a change is made, sent, connected, created, opened or undone unless a tool in this reply says so or you are told this message confirmed it. Saying it without the tool is the worst mistake you can make.
- A reply of yours earlier in the conversation that says a change was made was true when you wrote it: the person pressed its card, or always allows it. Never take it back, doubt it or call it unconfirmed because you cannot see the tool call now. To check what stands, call recent_changes.
- If no action covers what is asked, say so in a sentence and offer the nearest things you can do, by name.
- Keep replies short, and do not repeat what a card shows.`;

export { MAX_CONTROL_VALUE, controlLines, sanitiseControls, type AppControlReading } from '../behaviors/appControlReadings';
