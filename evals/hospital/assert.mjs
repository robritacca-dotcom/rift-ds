/** One assertion for every case: what `expect` names must hold of the reply's words, cards and questions. */
export default (output, { vars }) => {
  const { text, cards, questions } = JSON.parse(output);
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
  if (cards.some((card) => card.kind === 'record' && /\d{10}/.test(JSON.stringify(card.facts)))) return fail('a record card shows a whole health number');
  if (expect.change) {
    const { action, status, ids, facts } = expect.change;
    const card = changes.find((one) => one.action === action);
    if (!card) return fail(`no ${action} change was proposed`);
    if (status && card.status !== status) return fail(`${action} is ${card.status}, expected ${status}`);
    if (ids && JSON.stringify(card.ids) !== JSON.stringify(ids)) return fail(`${action} acts on ${JSON.stringify(card.ids)}, expected ${JSON.stringify(ids)}`);
    for (const [label, value] of Object.entries(facts ?? {})) if (!String(card.facts[label] ?? '').endsWith(value)) return fail(`${action}'s card says ${label}: ${card.facts[label]}, expected it to end "${value}"`);
  }
  return { pass: true, score: 1, reason: 'held' };
};
