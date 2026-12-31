/**
 * Whole conversations from a demo's spec: each journey is a few things a person
 * says in a row, in one department of their own, and is judged by what the
 * records hold at the end, never by the wording or by the path taken. The
 * person's side is a script, not a model: what they say, the answer they give
 * to each question by its label, and Allow once on a change that waits.
 *
 * Three things hold of every journey with nothing written for it: the records
 * end as the spec says (`endProblems`), no question is asked twice, and a
 * suggestion the person is told to keep was really offered. A journey can also
 * name what must never be asked (`neverAsks`). The spec's own
 * `solution` is played against the app with no model in
 * website/src/lib/demos/spec.test.ts, so a journey is known to be reachable
 * before a model is asked to reach it.
 */

/** Whether a field holds what is wanted: a pattern written "/…/flags", null for nothing there, or the value as written. */
export function holdsValue(value, want) {
  if (want === null) return value === null || value === undefined || value === '';
  const pattern = typeof want === 'string' ? /^\/(.+)\/([a-z]*)$/.exec(want) : null;
  if (pattern) return new RegExp(pattern[1], pattern[2]).test(String(value ?? ''));
  return String(value) === String(want);
}

/** What is wrong with the records as a journey leaves them: nothing, when every end holds. `read` gives a kind's records, each `{ id, values }`. */
export async function endProblems(read, ends) {
  const problems = [];
  for (const end of ends) {
    const rows = await read(end.kind);
    const fits = (row, wants) => Object.entries(wants ?? {}).every(([field, want]) => holdsValue(field === 'id' ? row.id : row.values[field], want));
    const found = rows.filter((row) => fits(row, end.where));
    const said = `${end.kind} where ${JSON.stringify(end.where)}`;
    if (end.none) {
      if (found.length) problems.push(`${said} is still there`);
      continue;
    }
    if (!found.length) problems.push(`no record of ${said}`);
    else if (!found.some((row) => fits(row, end.holds))) problems.push(`${said} holds ${JSON.stringify(Object.fromEntries(Object.keys(end.holds ?? {}).map((field) => [field, found[0].values[field]])))}, expected ${JSON.stringify(end.holds)}`);
  }
  return problems;
}

/** The answer the person gives a question, by its label: what the journey says, the suggestion when it says "keep", and none when it says nothing of it. */
export function answerTo(question, answers = {}) {
  const given = answers[question.prompt];
  if (given === undefined) return { line: `${question.prompt} (no answer)` };
  if (given !== 'keep') return { line: `${question.prompt} ${given}` };
  return question.suggested ? { line: `${question.prompt} ${question.suggested}` } : { line: `${question.prompt} (no answer)`, problem: `nothing was suggested for ${question.prompt}, which the person was to keep` };
}

/** Every journey a spec has, as promptfoo tests: `page` is the path each is asked from. */
export function journeyCases(spec, { page }) {
  return spec.flows.flatMap((flow) =>
    (flow.journeys ?? []).map((journey) => {
      const description = `J ${flow.id}/${journey.id}: ${journey.turns[0]}`;
      return { description, vars: { description, flow: flow.id, journey: journey.id, check: 'journey', request: { journey, path: page }, expect: { journey: true } } };
    })
  );
}
