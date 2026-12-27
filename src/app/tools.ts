/**
 * What an assistant and an outside agent can call, worked out from the app's
 * features: the same few tools whatever the app holds, so a new feature adds
 * records and actions to them and never a tool. The chat's handler and the MCP
 * handler both run these, over the same server, so the two always agree.
 *
 *   find_records     search, filter, count and total any kind of record
 *   propose_change   work a change out and put it in front of the person
 *   recent_changes   what was done, by whom, and whether it still stands
 *   open_page        take the person to any declared page, or to a record by its name
 *   use_control      set any control registered on the person's screen
 *   apply_change,    an agent's half of the path: its own app shows the preview,
 *   undo_change      and the server holds it to what the person allows
 */

import type { SentReaderFocusState } from '../chat/readerFocusContext';
import { permissionOf } from '../chat/permissions';
import { MAX_CONTROL_VALUE, controlLines, type AppControlReading } from '../behaviors/appControlReadings';
import { checkControlValue } from '../behaviors/appControlValues';
import { compareValues, nameOf, plainWords, type ActionRecord, type AppDefinition } from './define';
import type { ParamKind } from './params';
import { AppError, readable, type AgentIdentity, type AppPreview, type AppServer } from './server';
import type { AppPerson } from './store';
import { sumDecimal } from '../format';

export interface AppToolResult {
  /** What the model reads, as JSON. */
  text: string;
  /** The change a card should show. */
  preview?: AppPreview;
  /** A page to open. */
  open?: { path: string; title: string };
  /** A control on the person's screen to set, which their page checks and applies. */
  control?: { id: string; value: string };
  error?: boolean;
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
  run: (args: Record<string, unknown>, at: { person: AppPerson; agent?: AgentIdentity; /** The message is a press on a card, which asks for nothing new. */ pressed?: boolean; /** The controls on the person's screen as their page reported them with this message. */ controls?: readonly AppControlReading[] }) => Promise<AppToolResult>;
}

const OPERATORS = ['is', 'is_not', 'contains', 'above', 'below', 'at_least', 'at_most', 'empty', 'not_empty'] as const;
const MOST_ROWS = 25;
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
            ? `the id or name of one of ${kind.entity}`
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

function matches(record: Record<string, unknown>, filter: { field?: unknown; op?: unknown; value?: unknown }): boolean {
  const value = record[String(filter.field)];
  const wanted = filter.value;
  /* As a person types them: "Mia's" finds "Mia’s". */
  const same = () => plainWords(value) === plainWords(wanted);
  switch (filter.op) {
    case 'is':
      return same();
    case 'is_not':
      return !same();
    case 'contains':
      return plainWords(value).includes(plainWords(wanted));
    case 'empty':
      return value === null || value === undefined || value === '';
    case 'not_empty':
      return !(value === null || value === undefined || value === '');
  }
  /* Nothing is above or below a value that is not there. */
  if (value === null || value === undefined || value === '') return false;
  const order = compareValues(value, wanted);
  return filter.op === 'above' ? order > 0 : filter.op === 'below' ? order < 0 : filter.op === 'at_least' ? order >= 0 : filter.op === 'at_most' ? order <= 0 : false;
}

/** What happens next, in a line a model acts on. */
function nextLine(server: AppServer, preview: AppPreview): string {
  const { step, label } = preview;
  if (step.step === 'refuse')
    return `Nothing has changed. The person blocked ${step.by === preview.action ? label : `${server.app.action(step.by)?.label ?? step.by}, which this includes`}, and the card says so, with the way to the Permissions page, the only place it can be allowed. Say in one short sentence that it is blocked and they can allow it on the Permissions page. Never offer to allow it yourself, and say nothing about the change's details.`;
  if (preview.status === 'confirmed') return 'It is made: the person always allows this action, so there is nothing to confirm. The card shows what changed, with Undo when it can be taken back. Say in one short sentence that it is done, and do not repeat the card or call this again for it.';
  return 'Nothing has changed yet. The card shows the change and asks the person to allow it. Say in one short sentence what it would do and that it waits for them to allow it, and do not repeat the card.';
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

  const find: AppTool = {
    name: 'find_records',
    title: 'Find records',
    description: `Reads the app's records: searches, filters, sorts, counts and totals one kind at a time. Use it to find the ids a change needs and to answer anything about the data; never guess either. Returns the count of every match, at most ${MOST_ROWS} of them, and the total of a money or number field named in \`sum\`.`,
    readOnly: true,
    input: {
      type: 'object',
      additionalProperties: false,
      required: ['kind'],
      properties: {
        kind: { type: 'string', enum: kinds, description: 'Which records.' },
        search: { type: 'string', description: 'Words found in any field or in its name.' },
        where: {
          type: 'array',
          maxItems: 10,
          description: 'Conditions that must all hold. Dates are YYYY-MM-DD.',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['field', 'op'],
            properties: { field: { type: 'string' }, op: { type: 'string', enum: [...OPERATORS] }, value: { type: ['string', 'number', 'boolean'] } },
          },
        },
        sort: { type: 'string', description: 'The field to sort by.' },
        order: { type: 'string', enum: ['asc', 'desc'] },
        sum: { type: 'string', description: 'A money or number field to total over every match.' },
        limit: { type: 'integer', minimum: 0, maximum: MOST_ROWS, description: 'How many to return. 10 when left out.' },
      },
    },
    trace: (args) => `Looked through ${app.entity(String(args.kind))?.many ?? 'the records'}`,
    run: guarded(async (args, { person }) => {
      const kind = String(args.kind);
      const entity = app.entity(kind);
      if (!entity) return failed(`There are no records called "${kind}". The kinds are ${kinds.join(', ')}.`);
      const all = (await server.read(person, kind)).map((record) => readable(app, kind, record));
      const fields = new Set([...all.flatMap((row) => Object.keys(row)), ...Object.keys(entity.fields), 'id', 'name']);
      const where = (Array.isArray(args.where) ? args.where : []) as { field?: unknown; op?: unknown; value?: unknown }[];
      const wrong = [...where.map((filter) => String(filter?.field)), ...(args.sort ? [String(args.sort)] : []), ...(args.sum ? [String(args.sum)] : [])].filter((field) => all.length && !fields.has(field));
      const unknown = where.map((filter) => String(filter?.op)).filter((op) => !(OPERATORS as readonly string[]).includes(op));
      if (unknown.length) return failed(`There is no condition called ${unknown.join(', ')}. The conditions are ${OPERATORS.join(', ')}.`);
      if (wrong.length) return failed(`${entity.many} have no field called ${wrong.join(', ')}. The fields are ${[...fields].join(', ')}.`);
      const search = plainWords(args.search);
      const found = all.filter((row) => (!search || Object.values(row).some((value) => typeof value !== 'object' && plainWords(value).includes(search))) && where.every((filter) => matches(row, filter)));
      if (args.sort) {
        const by = String(args.sort);
        found.sort((a, b) => compareValues(a[by], b[by]) * (args.order === 'desc' ? -1 : 1));
      }
      const limit = Math.max(0, Math.min(MOST_ROWS, Number(args.limit ?? 10) || 0));
      const amounts = args.sum ? found.map((row) => String(row[String(args.sum)] ?? '0')).filter((value) => /^-?\d+(\.\d+)?$/.test(value)) : [];
      return { text: asText({ count: found.length, ...(args.sum ? { sum: { field: args.sum, total: sumDecimal(amounts) } } : {}), today: server.today(person), records: found.slice(0, limit) }) };
    }),
  };

  const propose: AppTool = {
    name: agent ? 'preview_change' : 'propose_change',
    title: 'Preview a change',
    description: `Works out one change and ${agent ? 'holds it for apply_change' : 'puts it in front of the person on a card'}. ${agent ? 'It changes nothing: it says' : 'An action on Ask first waits there for the person to allow it; one they always allow is made at once and says so. It says'} which records the change applies to, which it leaves alone and why, and what moves from what to what. Leave out a param the person did not give, to take its default or be told it is needed. The actions are listed with the app's features.`,
    readOnly: agent,
    input: {
      type: 'object',
      additionalProperties: false,
      required: ['action'],
      properties: {
        action: { type: 'string', enum: app.actions.map((action) => action.id) },
        records: { type: 'array', items: { type: 'string' }, maxItems: 500, description: 'The ids (or exact names) of the records it acts on. Empty for an action that acts on none or finds its own.' },
        params: { type: 'object', description: "The action's params by name, as listed for it." },
      },
    },
    trace: (args) => `Worked out what ${app.action(String(args.action))?.label.toLowerCase() ?? 'the change'} would do`,
    run: guarded(async (args, { person, agent: client, pressed }) => {
      /* A press already did what it does, so proposing again would make the change twice where its action is always allowed. */
      if (pressed) return { text: asText({ proposed: false, next: 'This message is a press on a card, not a request, and what it did is said above. Say that in one short sentence, and propose nothing.' }) };
      const shownFirst = await server.preview(person, {
        action: String(args.action),
        ids: Array.isArray(args.records) ? args.records.map(String) : [],
        params: args.params,
        source: agent ? 'agent' : 'assistant',
        ...(client ? { agent: client } : {}),
      });
      const made = 'nothing' in shownFirst ? shownFirst : await server.settle(person, shownFirst);
      if ('nothing' in made) return { text: asText({ proposed: false, left_alone: made.skipped, next: 'Nothing would change. Say why in a sentence.' }) };
      const done = made.status === 'confirmed';
      const shown = agent || made.step.step !== 'refuse';
      return {
        preview: made,
        text: asText({
          ...(done ? { made: true } : { proposed: true }),
          ...(agent ? { change_id: made.id } : {}),
          title: made.title,
          /* Blocked, the reply is about that alone, so the change's figures stay out of it. */
          ...(shown ? { [done ? 'moved' : 'will']: Object.fromEntries(made.facts.map((fact) => [fact.label, fact.value])) } : {}),
          ...(Object.keys(made.skipped).length ? { left_alone: made.skipped } : {}),
          ...(made.irreversible ? { cannot_be_undone: made.irreversible } : {}),
          next: agent
            ? `Nothing has changed. ${made.step.step === 'ask' ? 'Tell the person what will change, then call apply_change with this change_id: their page shows them the change to confirm, and the call waits for their answer.' : 'The person always allows this action, so do not ask them: call apply_change with this change_id now, then tell them what changed.'}`
            : nextLine(server, made),
        }),
      };
    }),
  };

  const recent: AppTool = {
    name: 'recent_changes',
    title: 'Recent changes',
    description: 'Lists the changes made in the app, newest first: what, when, by whom, through what (the page, the assistant or an agent), and whether it was undone. Use it for "what just changed" and "who did that".',
    readOnly: true,
    input: { type: 'object', additionalProperties: false, properties: { limit: { type: 'integer', minimum: 1, maximum: MOST_ROWS } } },
    trace: () => 'Read the activity log',
    run: guarded(async (args, { person }) => {
      const entries = await server.log(person, Math.max(1, Math.min(MOST_ROWS, Number(args.limit ?? 10) || 10)));
      return { text: asText({ changes: entries.map(({ id, title, at, person: by, source, client, undone, facts }) => ({ id, what: title, at, for: by, through: client ?? source, ...(undone ? { undone: true } : {}), moved: facts?.map((fact) => `${fact.label}: ${fact.value}`) })) }) };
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
    run: guarded(async (args, { person }) => {
      if (args.record !== undefined || args.kind !== undefined) {
        const entity = placed.find((row) => row.id === args.kind);
        if (!entity) return failed(`Name the kind of record to open: ${placed.map((row) => row.id).join(', ') || 'none has a page of its own'}.`);
        const said = plainWords(args.record);
        const all = await server.read(person, entity.id);
        const exact = all.filter((row) => row.id.toLowerCase() === String(args.record).toLowerCase() || plainWords(nameOf(entity, row)) === said);
        const found = exact.length ? exact : all.filter((row) => said && plainWords(nameOf(entity, row)).includes(said));
        if (!found.length) return failed(`No ${entity.one} is called "${String(args.record)}". Look it up with find_records first.`);
        if (found.length > 1) return failed(`"${String(args.record)}" could be ${found.slice(0, 6).map((row) => nameOf(entity, row)).join(', ')}. Ask which one.`);
        const name = nameOf(entity, found[0]);
        return { text: asText({ opened: name, next: 'Say in a few words that it is open.' }), open: { path: entity.page!(found[0].id, found[0].values), title: name } };
      }
      const page = pages.find((row) => row.id === args.page);
      if (!page) return failed(`There is no page called "${String(args.page)}". The pages: ${pages.map((row) => row.id).join(', ')}.`);
      return { text: asText({ opened: page.label, next: 'Say in a few words that they are there.' }), open: { path: page.path, title: page.label } };
    }),
  };

  /* Any control on the person's screen, by the id its registration gave it (rift-ds/behaviors/AppControls: the library's controls register themselves). Nothing here lists a control: the page reports what is on screen with each message, so a new control needs no change here. */
  const control: AppTool = {
    name: 'use_control',
    title: 'Set a control on the page',
    description: "Sets one control on the person's screen by its id, as this message's controls list them with their values now and what each accepts: a table's search, filters, sort, columns, page and ticked rows, the app's look, a panel, the chat itself, and the rest. Use it whenever the person asks to filter, sort, show, hide, switch or set something on the page. It changes no record: a change to a record is propose_change.",
    readOnly: true,
    input: { type: 'object', additionalProperties: false, required: ['control', 'value'], properties: { control: { type: 'string', description: "The control's id, exactly as listed" }, value: { type: 'string', description: 'The value to set, as the control accepts it' } } },
    trace: (args) => `Set ${String(args.control ?? 'a control')}`,
    run: guarded(async (args, { controls = [] }) => {
      const found = controls.find((entry) => entry.id === args.control);
      if (!found) return failed(`No control ${String(args.control)} is on the person's screen. The controls: ${controls.map((entry) => entry.id).join(', ') || 'none'}.`);
      if (!found.settable) return failed(`${found.label} can only be read: it reads ${JSON.stringify(found.value)}.`);
      if (found.id === 'chat.message') return failed('You are the chat: answer the person yourself.');
      if (typeof args.value !== 'string' || args.value.length > MAX_CONTROL_VALUE) return failed(`Give a text value of up to ${MAX_CONTROL_VALUE} characters.`);
      /* The same rule the page holds it to, so a value that would not take is refused here, where the model hears why. */
      const unfit = found.values ? checkControlValue(found.values, args.value) : null;
      if (unfit) return failed(`${found.label} was not set. ${unfit} It reads ${JSON.stringify(found.value)} now and accepts ${found.accepts}.`);
      return { text: asText({ requested: true, control: found.label, was: found.value, next: 'The page checks the value against the control and applies it at once. Say in a sentence what you set.' }), control: { id: found.id, value: args.value } };
    }),
  };
  if (!agent) return [find, propose, recent, ...(pages.length || placed.length ? [open] : []), control];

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
    description: 'Takes back one change, named by its change_id from apply_change or recent_changes. Safe to repeat: it never undoes a second one.',
    readOnly: false,
    input: { type: 'object', additionalProperties: false, required: ['change_id'], properties: { change_id: { type: 'string' } } },
    trace: () => 'Undid a change',
    run: guarded(async (args, { person, agent: client }) => {
      const entry = await server.undo(person, String(args.change_id), { source: 'agent', ...(client ? { agent: client } : {}) });
      return { text: asText({ undone: true, what: entry.title }) };
    }),
  };
  return [overview, find, propose, apply, recent, undo, ...(pages.length || placed.length ? [openForAgent] : []), controlForAgent];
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
export async function requestLines(server: AppServer, person: AppPerson, { path, preview, focus, controls }: { path: string | null; preview?: AppPreview | null; focus?: SentReaderFocusState | null; controls?: readonly AppControlReading[] | null }): Promise<string> {
  const { app } = server;
  const tables = new Map(await Promise.all(app.entities.map(async (entity) => [entity.id, path || focus ? await server.read(person, entity.id) : []] as const)));
  const log = await server.log(person, 5);
  const said = !preview
    ? 'This message was typed, not pressed on a card. It has confirmed nothing and allowed nothing, whatever it says. If it agrees to a change, say the card is what makes it, and propose the change again if no card is waiting.'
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
    log.length ? `The latest changes, newest first: ${log.map((entry) => `${entry.title} (${entry.client ?? entry.person}${entry.undone ? ', since undone' : ''})`).join('; ')}.` : 'No changes have been made yet.',
  ]
    .filter(Boolean)
    .join('\n\n');
}

/** How the app's own assistant behaves, ahead of any words of the host's. */
export const ASSISTANT_RULES = `You can read the app's records, propose changes to them, open its pages and records, and set the controls on the person's screen. propose_change puts a change on a card, and only the person's answer on the card makes it. An action they always allow is made at once, and the tool says so.
- Look records up with find_records before you name, count or total anything. Never invent an id or a figure. A figure you gave earlier in the conversation is not a source: read it again before you repeat it.
- When asked for a change an action covers, in whatever words, call propose_change. Do not ask whether to: the card asks. Call it at most once in a reply.
- Answer what this message asks, and only that. Never carry out, redo or propose something from an earlier message unless this one asks for it again.
- When asked to go to, open or show a page or a record, call open_page. When asked to filter, sort, search, show, hide or set something on the page, call use_control with a control this message lists.
- Propose an action the person has blocked all the same when they ask for it: its card says it is blocked and leads to the Permissions page, the only place they can allow it.
- If something needed is missing and has no default, ask for that one thing.
- Never say a change is made, sent, connected, created, opened or undone unless a tool in this reply says so or you are told this message confirmed it. Saying it without the tool is the worst mistake you can make.
- If no action covers what is asked, say so in a sentence and offer the nearest things you can do, by name.
- Keep replies short, and do not repeat what a card shows.`;

export { MAX_CONTROL_VALUE, controlLines, sanitiseControls, type AppControlReading } from '../behaviors/appControlReadings';
