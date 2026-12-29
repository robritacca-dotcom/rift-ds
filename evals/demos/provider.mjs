/**
 * promptfoo provider for /api/merchant-chat. Each case's `request` var holds
 * `messages` and `context`, what the page would send: the conversation, and
 * what the Shop's own parts say of the page (the reader's focus, the controls
 * on screen, and for a visitor the server has not met, the edits the page held
 * and what it lets Rift AI do, which the route takes up once). The output is
 * JSON: the reply's words, the cards it carried and the questions it ended in,
 * each reduced to what the assertions read. One object var, because promptfoo
 * expands a top-level array var into one test per item.
 *
 * The chat is the engine's handler over the Shop's server, so two things a
 * page does are done here the same way:
 *   - what the reader points at goes in the request's own `focus` field too
 *     (rows ticked, a record open), which is what a change to "these" is aimed
 *     at;
 *   - a press on a change's card is a change the server holds, and so is every
 *     change made before the message. A case whose context carries
 *     `confirmation` (the action and the records a card's yes made) or `made`
 *     (earlier changes, for undo) is given a visitor, the changes are made for
 *     them through the Shop's own route (/api/demos/shop/app) as a card or the
 *     page would make them, and the message goes with the visitor's cookie and,
 *     for a press, that change's id. A case with `did` sends the engine's mark
 *     of a press that moved the screen.
 *
 * The engine's cards are read as the kinds the cases name: `change` (one
 * action, with its ids and params) or `changes` (several steps), `undone`,
 * `chart`, `record`, `open-page` and `control`.
 */
const URL_CHAT = process.env.MERCHANT_CHAT_URL ?? 'http://localhost:3000/api/merchant-chat';
const URL_APP = new URL('/api/demos/shop/app', URL_CHAT).href;
/* Haiku, the page's default; EVAL_MODEL=sonnet measures the other model on offer. */
const MODEL = process.env.EVAL_MODEL ?? 'haiku';

/* A change to one record is worked out from what the record holds, so its params carry every field as it stands beside what was asked. What was asked is what the card says moved: a param whose value no fact shows was only carried. */
const flat = (text) => String(text).toLowerCase().replace(/(\d),(?=\d)/g, '$1').replace(/[^\p{L}\p{N}.@]+/gu, ' ').trim();
function asked(params, facts, count, action) {
  /* Only an edit carries its record's fields: any other action's params are what was asked. */
  if (!params || count !== 1 || !facts?.length || !/^edit-/.test(String(action))) return params;
  const moved = flat(facts.map((fact) => `${fact.label} ${fact.value}`).join(' '));
  return Object.fromEntries(Object.entries(params).filter(([, value]) => value === null || typeof value === 'object' || typeof value === 'boolean' || moved.includes(/^-?\d+(\.\d+)?$/.test(String(value)) ? String(Math.abs(Number(value))) : flat(value))));
}
const BLANK = { action: null, steps: null, ids: null, params: null, settings: null, name: null, count: null, skipped: null, sets: null, value: null, opens: null, chart: null, charted: null, made: null, blocked: null };
/* A record's id from the name its table's row is keyed on, as the Shop slugs one. */
const slug = (name) => String(name).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** What the reader points at, as the engine's own focus field has it: rows or a record, by id. */
function engineFocus(page) {
  const one = (focus) => {
    if (!focus) return null;
    if (focus.kind === 'orders') return { kind: 'rows', table: 'orders', label: 'orders', ids: focus.all ? [] : (focus.ids ?? []), count: focus.count ?? focus.ids?.length ?? 0, all: focus.all === true };
    if (focus.kind === 'rows') return { kind: 'rows', table: focus.table, label: focus.table, ids: focus.all ? [] : (focus.ids ?? []).map(slug), count: focus.count ?? focus.ids?.length ?? 0, all: focus.all === true };
    return null;
  };
  const record = page?.record ? { kind: 'record', id: page.record.id, label: page.record.id, recordKind: `${page.record.kind}s` } : null;
  const [first, ...others] = [one(page?.focus), record, ...(page?.also ?? []).map(one)].filter(Boolean);
  return first ? { focus: first, ...(others.length ? { others } : {}) } : undefined;
}

/** One card of the reply, as the cases read it. */
function read(card) {
  const data = card.data ?? {};
  if (card.kind === 'app-receipt') {
    if (data.kind === 'page') return [{ ...BLANK, kind: 'open-page', opens: data.path ?? null }];
    if (data.kind === 'control') return [{ ...BLANK, kind: 'control', sets: data.control ?? null, value: data.value ?? null }];
    if (data.kind === 'controls') return (data.items ?? []).map((item) => ({ ...BLANK, kind: 'control', sets: item.control ?? null, value: item.value ?? null }));
    if (data.kind === 'undone') return [{ ...BLANK, kind: 'undone', name: data.title ?? null }];
    return [];
  }
  if (card.kind === 'app-change') {
    const made = data.status === 'confirmed';
    const blocked = data.step?.step === 'refuse';
    const opens = data.opens?.path ?? null;
    /* One action asked of a few records, a step each, is still that one change: the action, over all of them. */
    const same = (data.steps?.length ?? 0) > 1 && data.steps.every((step) => step.action === data.steps[0].action);
    if (same) return [{ ...BLANK, kind: 'change', action: data.steps[0].action, ids: data.steps.flatMap((step) => step.ids ?? []), params: data.steps[0].params ?? null, count: data.steps.flatMap((step) => step.ids ?? []).length, skipped: data.skipped ?? null, made, blocked, opens }];
    /* Several different steps are one card; one step is the change itself. */
    if ((data.steps?.length ?? 0) > 1) return [{ ...BLANK, kind: 'changes', steps: data.steps.map((step) => step.action), ids: [...new Set(data.steps.flatMap((step) => step.ids ?? []))], made, blocked, opens }];
    const step = data.steps?.[0] ?? data;
    return [{ ...BLANK, kind: 'change', action: step.action ?? data.action ?? null, ids: step.ids ?? data.ids ?? [], params: asked(step.params ?? data.params ?? null, step.facts ?? data.facts, (step.ids ?? data.ids ?? []).length, step.action ?? data.action), count: (step.ids ?? data.ids ?? []).length, skipped: data.skipped ?? null, made, blocked, opens }];
  }
  if (card.kind === 'app-chart') return [{ ...BLANK, kind: 'chart', chart: data.spec?.kind ?? null, charted: data.spec?.rows?.table ?? null, opens: data.rows?.path ?? null }];
  if (card.kind === 'app-record') return [{ ...BLANK, kind: 'record', name: data.title ?? null, ids: data.id ? [data.id] : null, opens: data.opens?.path ?? null }];
  /* The Shop's own: a report, with the control it sets. */
  return [{ ...BLANK, kind: card.kind, settings: data.settings ?? null, name: data.name ?? null, sets: data.sets?.control ?? null, value: data.sets?.value ?? null }];
}

/**
 * A visitor of their own with a history on the server, made through the Shop's own route as a page makes it: what
 * they let Rift AI do (`settings`), the changes the case says were made before the message (`made`, each an action
 * with its ids and params, `undone` for one since taken back), and the change a card's press just made
 * (`confirmation`), whose id the message is then sent with.
 */
async function visitorWith({ confirmation, settings, made = [] }) {
  const reset = await fetch(URL_APP, { method: 'DELETE' });
  const cookie = (reset.headers.get('set-cookie') ?? '').split(';')[0];
  if (!cookie) throw new Error('The Shop gave no visitor.');
  const call = async (body) => {
    const response = await fetch(URL_APP, { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(body) });
    if (!response.ok) throw new Error(`${body.op}: HTTP ${response.status} ${await response.text()}`);
    return response.json();
  };
  const actionsIn = (keys = []) => keys.filter((key) => key.startsWith('act:')).map((key) => key.slice(4));
  const assistant = settings?.assistant ?? {};
  for (const [permission, keys] of [['blocked', assistant.block], ['ask', assistant.ask], ['always', assistant.always]]) {
    if (actionsIn(keys).length) await call({ op: 'permission', actor: 'assistant', action: actionsIn(keys), permission });
  }
  /* A change as a card makes it: asked first where the action is, then made. What the case says is always allowed is pressed as Always allow. */
  const make = async (step, source) => {
    let shown = await call({ op: 'preview', action: step.action, ids: step.ids, params: step.params ?? {}, ...source });
    if (shown.status === 'open' && shown.step?.step === 'ask') shown = await call({ op: 'answer', preview: shown.id, answer: actionsIn(assistant.always).includes(step.action) ? 'always' : 'once' });
    if (shown.status === 'open' && shown.step?.step === 'confirm') shown = await call({ op: 'confirm', preview: shown.id });
    if (shown.status !== 'confirmed') throw new Error(`${step.action} was not made: ${shown.status ?? JSON.stringify(shown).slice(0, 200)}`);
    return shown.id;
  };
  for (const step of made) {
    const id = await make(step, {});
    if (step.undone) await call({ op: 'undo', entry: id });
  }
  let change = null;
  for (const step of confirmation ? (confirmation.steps ?? [confirmation]) : []) change = await make(step, { scripted: true });
  return { cookie, change };
}

export default class MerchantChatProvider {
  id() {
    return 'merchant-chat-route';
  }

  async callApi(_prompt, context) {
    const { messages, context: sent, did } = context.vars.request;
    let page = sent;
    let visitor = null;
    if (sent?.confirmation || sent?.made) {
      try {
        visitor = await visitorWith(sent);
      } catch (error) {
        return { error: `The visitor's history could not be made: ${error.message}` };
      }
      /* The server holds the visitor and their changes now: nothing of either is sent as the page's word. */
      page = Object.fromEntries(Object.entries(sent).filter(([key]) => !['confirmation', 'made', 'edits', 'changes', 'settings'].includes(key)));
    }
    const response = await fetch(URL_CHAT, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(visitor ? { cookie: visitor.cookie } : {}) },
      /* The controls on screen go in the engine's field, for its use_control; the Shop's own parts read them from the context. */
      body: JSON.stringify({ messages, path: JSON.stringify(page), model: MODEL, controls: page?.controls, focus: engineFocus(page), ...(visitor?.change ? { change: visitor.change } : {}), ...(did ? { did } : {}) }),
    });
    if (!response.ok) return { error: `HTTP ${response.status}` };
    let text = '';
    let error = null;
    const cards = [];
    const questions = [];
    for (const line of (await response.text()).split('\n')) {
      if (!line.trim()) continue;
      const event = JSON.parse(line);
      if (event.type === 'delta') text += event.text;
      else if (event.type === 'error' || event.type === 'notice') error = event.message ?? event.text;
      else if (event.type === 'question') {
        for (const question of event.set?.questions ?? []) {
          questions.push({ prompt: question.prompt, other: Boolean(question.other), options: (question.options ?? []).map((option) => option.label) });
        }
      } else if (event.type === 'card') {
        /* The record a press's reply opens with is the change already made, not one this reply proposed. */
        cards.push(...read(event.card).map((card) => (event.card.lead ? { ...card, lead: true } : card)));
      }
    }
    if (error) return { output: JSON.stringify({ text: `[error] ${error}`, cards, questions }) };
    return { output: JSON.stringify({ text, cards, questions }) };
  }
}
