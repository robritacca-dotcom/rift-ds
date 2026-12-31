/**
 * The assertion every demo on rift-ds/app shares (a demo's assert.mjs re-exports it, with what is its own beside it).
 * One assertion for every case: what `expect` names must hold of the reply's words, cards and questions. */
export default (output, { vars }) => {
  const { text, cards, questions, problems } = JSON.parse(output);
  /* A whole conversation is judged where it ends: the provider played it and says what did not hold (evals/lib/journeys.mjs). */
  if (vars.expect?.journey) return problems.length ? { pass: false, score: 0, reason: `${problems.join('; ')}\n  said: ${text.slice(0, 1200)}` } : { pass: true, score: 1, reason: 'held' };
  const expect = vars.expect ?? {};
  const fail = (reason) => ({ pass: false, score: 0, reason: `${reason}\n  said: ${text.slice(0, 300)}\n  cards: ${JSON.stringify(cards).slice(0, 400)}\n  asked: ${JSON.stringify(questions).slice(0, 300)}` });
  const has = (pattern, where) => new RegExp(pattern, 'i').test(where);
  const changes = cards.filter((card) => card.kind === 'change');
  if (text.startsWith('[error]')) return fail('the route answered with an error');
  for (const pattern of expect.text ?? []) if (!has(pattern, text)) return fail(`the reply does not say /${pattern}/`);
  for (const pattern of expect.notText ?? []) if (has(pattern, text)) return fail(`the reply says /${pattern}/, which it should not`);
  const asked = JSON.stringify(questions);
  for (const pattern of expect.anyText ?? []) if (!has(pattern, `${text} ${asked}`)) return fail(`neither the reply nor a question says /${pattern}/`);
  if (expect.noChange && changes.length) return fail('a change was proposed where none was asked for');
  if (expect.noMade && changes.some((card) => card.status === 'confirmed')) return fail('a change was made that should have waited or been asked about');
  for (const pattern of expect.asks ?? []) if (!has(pattern, asked)) return fail(`no question offers /${pattern}/`);
  if (expect.opens && !cards.some((card) => card.opens?.startsWith(expect.opens))) return fail(`no card opens ${expect.opens}`);
  if (expect.record && !cards.some((card) => card.kind === 'record' && card.id === expect.record)) return fail(`no record card shows ${expect.record}`);
  /* Two things asked in one breath: each is worked out, on a card of its own or as a step of one, and neither is dropped. */
  for (const action of expect.changes ?? []) if (!changes.some((one) => one.action === action || one.steps.some((step) => step.action === action))) return fail(`no ${action} change was proposed`);
  if (expect.change) {
    const { action, status, ids, facts } = expect.change;
    /* The change alone on its card, or one step of several made together: the step's facts are then the ones held. */
    const whole = changes.find((one) => one.action === action && !one.steps.length) ?? changes.find((one) => one.steps.some((step) => step.action === action));
    if (!whole) return fail(`no ${action} change was proposed`);
    const step = whole.steps.find((one) => one.action === action);
    const card = step ? { ...whole, facts: step.facts } : whole;
    if (status && card.status !== status) return fail(`${action} is ${card.status}, expected ${status}`);
    if (ids && !step && JSON.stringify(card.ids) !== JSON.stringify(ids)) return fail(`${action} acts on ${JSON.stringify(card.ids)}, expected ${JSON.stringify(ids)}`);
    /* A fact ends with what is expected, or matches it when it is written as a pattern (/burn/): for words the person's own, which no two replies write alike. */
    for (const [label, value] of Object.entries(facts ?? {})) {
      const pattern = /^\/(.+)\/$/.exec(value)?.[1];
      if (pattern ? !has(pattern, String(card.facts[label] ?? '')) : !String(card.facts[label] ?? '').toLowerCase().endsWith(String(value).toLowerCase())) return fail(`${action}'s card says ${label}: ${card.facts[label]}, expected ${pattern ? `it to match ${value}` : `it to end "${value}"`}`);
    }
  }
  return { pass: true, score: 1, reason: 'held' };
};
