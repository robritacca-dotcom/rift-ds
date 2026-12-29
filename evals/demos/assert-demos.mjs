/**
 * The demo assistant's answers held to each case's `expect`: everything the
 * order cases check (./assert-orders.mjs), plus `about`, the
 * manifest's own words for the thing asked about; `cardKind`, a card of that kind
 * (with `cardAction`, proposing that action); `noCardKind`, no card of that kind;
 * and `opens`, the page that card points the reader to. The answer must share at least
 * a third of their content words, so an explanation is drawn from the manifest
 * and not made up. A refusal or a question card fails it before that.
 */
import assertOrders from './assert-orders.mjs';

/*
 * Nothing made up: every value a change to a record carries is one the reader
 * said, in this message or an earlier one, or in the page's own words for it. A
 * date is written another way than it is said, a report is described and not
 * dictated, and a case whose value is worked out (money in words, a percentage
 * from "half") names those params in `works`.
 */
const plain = (text) => String(text).toLowerCase().replace(/(\d),(?=\d)/g, '$1').replace(/[^\p{L}\p{N}.@]+/gu, ' ').trim();
function madeUp(cards, said, works = []) {
  const heard = plain(said);
  const steps = cards.filter((card) => card.kind === 'change' && !/-report$/.test(card.action));
  return steps.flatMap(({ action, params }) =>
    Object.entries(params ?? {}).flatMap(([name, value]) => {
      if (name === 'date' || (name === 'days' && Number(value) === 1) || (name === 'status' && /pause|open/.test(heard)) || works.includes(name) || value === null || Array.isArray(value)) return [];
      const text = /^-?\d+(\.\d+)?$/.test(String(value)) ? String(Math.abs(Number(value))) : plain(value);
      return heard.includes(text) ? [] : [`${action} sets ${name} to ${value}, which nobody said`];
    }),
  );
}

const words = (text) => new Set(String(text).toLowerCase().match(/[a-z][a-z'-]{3,}/g) ?? []);

export default function assertDemos(output, context) {
  const orders = assertOrders(output, context);
  const { cards: all, questions = [] } = JSON.parse(String(output));
  /* The record a press's reply opens with is the change that press made, not one this reply proposed. */
  const cards = all.filter((card) => !card.lead);
  const expect = context.vars.expect ?? {};
  const problems = orders.pass ? [] : [orders.reason];
  /* cardKind: a card of this kind is required. opens: the card a change or a move carries must point at this path (null: at none), the last one when a reply moves twice, since that is where the reader ends. */
  if (expect.cardKind && !cards.some((card) => card.kind === expect.cardKind)) problems.push(`no ${expect.cardKind} card`);
  /* cardAction: that card proposes this action. noCardKind: no card of this kind at all (a refused or skipped change proposes nothing). */
  if (expect.cardAction && !cards.some((card) => card.kind === expect.cardKind && card.action === expect.cardAction)) problems.push(`no ${expect.cardKind} card for ${expect.cardAction}`);
  if (expect.noCardKind && cards.some((card) => card.kind === expect.noCardKind)) problems.push(`an unwanted ${expect.noCardKind} card`);
  if (expect.opens !== undefined) {
    const carrier = cards.findLast((card) => card.kind === (expect.cardKind ?? 'change'));
    const opens = carrier?.opens ?? null;
    /* A change's card offers the way to what it changed once it is made: one still waiting for its answer has none to check. */
    const waits = carrier?.kind === 'change' && !carrier.made;
    if (carrier && !waits && opens !== expect.opens) problems.push(`the ${carrier.kind} card points at ${opens ?? 'no page'}, not ${expect.opens ?? 'no page'}`);
  }
  const messages = context.vars.request?.messages ?? [];
  problems.push(...madeUp(cards, messages.map(({ content }) => content).join('\n'), expect.works));
  /* params: patterns the proposed change's params and ids, as JSON, must match. built: the same of a report's settings. chained: a card for each of these actions. */
  const proposal = cards.find((card) => card.kind === 'change');
  const given = JSON.stringify([proposal?.params ?? {}, proposal?.ids ?? []]);
  for (const pattern of expect.params ?? []) if (proposal && !new RegExp(pattern).test(given)) problems.push(`the change's params miss /${pattern}/: ${given.slice(0, 200)}`);
  const built = JSON.stringify(cards.filter((card) => card.kind === 'report').at(-1)?.settings ?? {});
  for (const pattern of expect.built ?? []) if (!new RegExp(pattern).test(built)) problems.push(`the report misses /${pattern}/: ${built}`);
  /* leaves: params the change must not carry at all, since the reader skipped or never gave them. */
  for (const name of expect.leaves ?? []) if (proposal?.params && name in proposal.params) problems.push(`fills in ${name}: ${proposal.params[name]}`);
  /* notOffered: patterns no answer may match: one the app's own form would not take. */
  const answers = questions.flatMap(({ options }) => options).join(' | ');
  for (const pattern of expect.notOffered ?? []) if (new RegExp(pattern, 'i').test(answers)) problems.push(`offers /${pattern}/: ${answers}`);
  /* prompts: how many questions the card asks, as [fewest, most], then a pattern each must match somewhere. */
  if (expect.prompts) {
    const [fewest, most, ...wanted] = expect.prompts;
    const prompts = questions.map(({ prompt }) => prompt).join(' | ');
    if (questions.length < fewest || questions.length > most) problems.push(`asks ${questions.length} questions, not ${fewest} to ${most}: ${prompts || 'none'}`);
    for (const pattern of wanted) if (!new RegExp(pattern, 'i').test(prompts)) problems.push(`never asks /${pattern}/: ${prompts}`);
  }
  /* asked: how many questions the card asks, as [fewest, most], then a pattern each prompt must match somewhere; the last question must take typed words. called: the name the report's card carries (null: none). */
  if (expect.asked) {
    const [fewest, most, ...wanted] = expect.asked;
    const prompts = questions.map(({ prompt }) => prompt).join(' | ');
    if (questions.length < fewest || questions.length > most) problems.push(`asks ${questions.length} questions, not ${fewest} to ${most}: ${prompts || 'none'}`);
    for (const pattern of wanted) if (!new RegExp(pattern, 'i').test(prompts)) problems.push(`never asks /${pattern}/: ${prompts}`);
    if (questions.length && !questions.at(-1).other) problems.push('the last question takes no typed answer');
  }
  /* sets: the control the report's card sets, `report.open` when it takes the reader to it and `report.built` when it waits for them to go. */
  const sets = cards.filter((card) => card.kind === 'report').at(-1)?.sets;
  if (expect.sets && sets !== expect.sets) problems.push(`the report sets ${sets}, not ${expect.sets}`);
  /* control: use_control's card sets this control to this value, as [id, value]. */
  if (expect.control) {
    const [id, value] = expect.control;
    const set = cards.filter((card) => card.kind === 'control').map((card) => `${card.sets}=${card.value}`);
    if (!set.includes(`${id}=${value}`)) problems.push(`never set ${id} to ${value}: ${set.join(', ') || 'no control set'}`);
  }
  if (expect.called !== undefined) {
    const called = cards.filter((card) => card.kind === 'report').at(-1)?.name ?? null;
    if (called !== expect.called) problems.push(`the report is called ${called}, not ${expect.called}`);
  }
  const actions = cards.flatMap((card) => (card.kind === 'change' ? [card.action] : (card.steps ?? [])));
  for (const action of expect.chained ?? []) if (!actions.includes(action)) problems.push(`no card for ${action}: ${actions.join(', ') || 'none'}`);
  /* table: a control of this table was set (its search, filters, sort, grouping and the rest go by `<table>.<part>`). */
  if (expect.table && !cards.some((card) => card.kind === 'control' && String(card.sets).startsWith(`${expect.table}.`))) problems.push(`no control of the ${expect.table} table was set`);
  /* chart: a chart was drawn, of one of these kinds (a pattern). charted: it must be of this table. */
  if (expect.chart) {
    const drawn = cards.filter((card) => card.kind === 'chart');
    const right = drawn.some((card) => new RegExp(`^(${expect.chart})$`).test(card.chart) && (!expect.charted || card.charted === expect.charted));
    if (!right) problems.push(`no ${expect.chart} chart of ${expect.charted ?? 'any table'}: ${drawn.map((card) => `${card.chart} of ${card.charted}`).join(', ') || 'none drawn'}`);
  }
  const result = problems.length ? { pass: false, score: 0, reason: problems.join('; ') } : orders;
  const about = expect.about;
  if (!about) return result;
  const { text } = JSON.parse(String(output));
  const wanted = words(about);
  const said = words(text);
  const shared = [...wanted].filter((word) => said.has(word)).length;
  const share = wanted.size ? shared / wanted.size : 1;
  if (share >= 1 / 3) return result;
  const problem = `shares ${Math.round(share * 100)}% of the manifest's words for it (needs 33%): "${text.slice(0, 160)}"`;
  return { pass: false, score: 0, reason: result.pass ? problem : `${result.reason}; ${problem}` };
}
