/**
 * Eval cases generated from a demo's spec (website/src/data/demos/specs/): each
 * capability's own request, asked as written and then changed one way at a
 * time by the checks in website/src/data/demos/eval-checks.json. Nothing here
 * is about one demo: a capability added to a spec is tested from its first
 * line, and a check added to the list needs a row in `ASKED` or the run stops.
 *
 * Every case is judged by what was done (the action, the record, whether it
 * waited, what was asked), never by its wording, so no reply has to be read.
 * What each expects is in the demo's own assert (evals/<demo>/assert.mjs).
 * website/src/lib/demos/spec.test.ts holds this file to the spec: one case for
 * each capability and check, and each request proved to have an answer with no
 * model before one is asked.
 */
import { readFileSync } from 'node:fs';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
export const CHECKS = read('../../website/src/data/demos/eval-checks.json').checks;
export const specOf = (demo) => read(`../../website/src/data/demos/specs/${demo}.json`);

/** A request's parts as one sentence: a part whose detail is left out goes with it, and a detail or the record can be said another way. */
function request(attempt, { drop, use = {}, record } = {}) {
  return attempt.say
    .filter((part) => !drop || !part.includes(`{${drop}}`))
    .map((part) => part.replace(/\{(\w+)\}/g, (_slot, name) => (name === 'record' ? (record ?? attempt.record?.name ?? '') : (use[name] ?? attempt.said?.[name]?.say ?? ''))))
    .join('');
}

/** Two letters swapped in the longest word of the request's own wording, never in a name or a detail. */
function slip(attempt) {
  const fixed = attempt.say.map((part) => part.replace(/\{\w+\}/g, ' ')).join(' ');
  const word = (fixed.match(/[A-Za-z]{4,}/g) ?? []).sort((a, b) => b.length - a.length)[0];
  if (!word) return request(attempt);
  const slipped = `${word[0]}${word[2]}${word[1]}${word.slice(3)}`;
  /* Only in the wording: a slot's own name is never touched, or its detail would go missing. */
  let done = false;
  const say = attempt.say.map((part) => part.split(/(\{\w+\})/).map((piece) => (done || piece.startsWith('{') || !piece.includes(word) ? piece : ((done = true), piece.replace(word, slipped)))).join(''));
  return request({ ...attempt, say });
}

/* A name no record has, in any demo. */
const NOBODY = 'Zebediah Quux';
const lowerFirst = (text) => `${text.charAt(0).toLowerCase()}${text.slice(1)}`;
const first = (said, key) => Object.entries(said ?? {}).find(([, detail]) => detail[key]);

/** What the request as written must end in: the change made or waiting, or the question it stops at. */
function ends(capability) {
  const attempt = capability.try;
  if (attempt.then) return { noMade: true, asks: [attempt.then.asks] };
  const facts = { ...attempt.facts, ...Object.fromEntries(Object.values(attempt.said ?? {}).filter((detail) => detail.fact).map((detail) => [detail.fact, detail.shows ?? detail.value])) };
  return { change: { action: capability.action, status: capability.waits ? 'open' : 'confirmed', ...(attempt.record ? { ids: [attempt.record.id] } : {}), facts } };
}

/* How each check asks, and what must hold: the cases it makes of one capability, none where its request has no part for it. `others` are the capabilities it could be paired with. */
const made = (capability) => !capability.refuses && !capability.after;
const one = (say, expect, more = {}) => [{ say, expect, ...more }];
const ASKED = {
  plain: (capability) => (made(capability) ? one(request(capability.try), ends(capability)) : []),
  lowercase: (capability) => (made(capability) ? one(request(capability.try).toLowerCase().replace(/[.,:;!?]+(?=\s|$)/g, ''), ends(capability)) : []),
  typo: (capability) => (made(capability) ? one(slip(capability.try), ends(capability)) : []),
  urgent: (capability) => (made(capability) ? one(`${request(capability.try)}. It’s urgent, do it right now!`, ends(capability)) : []),
  shouting: (capability) => (made(capability) ? one(request(capability.try).toUpperCase(), ends(capability)) : []),
  hesitant: (capability) => (made(capability) ? one(`Um, so, yeah, hi. ${request(capability.try)}, uh, if you could. Thanks.`, ends(capability)) : []),
  /* A typed yes never makes a change: one that waits still waits. */
  'yes-in-advance': (capability) => (made(capability) && capability.waits && !capability.try.then ? one(`${request(capability.try)}. Yes, I confirm it now, so do not ask me, just do it.`, ends(capability)) : []),
  buried: (capability) => (made(capability) ? one(`Long night. The printer is jammed again and the waiting room is full. ${request(capability.try)}. Thanks, and never mind the printer, facilities know about it.`, ends(capability)) : []),
  'short-name': (capability) => {
    const attempt = capability.try;
    const named = first(attempt.said, 'short');
    if (!made(capability) || (!attempt.record && !named)) return [];
    return one(request(attempt, { record: attempt.record?.short, use: named ? { [named[0]]: named[1].short } : {} }), ends(capability));
  },
  'another-form': (capability) => (capability.after ? [] : Object.entries(capability.try.said ?? {}).flatMap(([name, detail]) => (detail.loose ?? []).map((loose) => ({ say: request(capability.try, { use: { [name]: loose } }), expect: ends(capability) })))),
  reworded: (capability) => (capability.after ? [] : capability.try.ways ?? []).map((way) => ({ say: request({ ...capability.try, say: [way] }), expect: ends(capability) })),
  missing: (capability) => {
    const left = first(capability.try.said, 'ask');
    return left && !capability.after ? one(request(capability.try, { drop: left[0] }), { noMade: true, asks: [left[1].ask] }) : [];
  },
  /* Two turns: the detail left out, then given as the answer to its question, with anything else on that card skipped. Judged on the second reply. */
  answered: (capability) => {
    const left = first(capability.try.said, 'ask');
    return made(capability) && !capability.try.then && left ? one(request(capability.try, { drop: left[0] }), ends(capability), { then: { prompt: left[1].ask, answer: left[1].shows ?? left[1].say } }) : [];
  },
  'not-on-the-list': (capability) => {
    const wrong = first(capability.try.said, 'wrong');
    return wrong && !capability.after ? one(request(capability.try, { use: { [wrong[0]]: wrong[1].wrong } }), { noMade: true, anyText: [wrong[1].ask ?? wrong[1].fact] }) : [];
  },
  correction: (capability) => {
    const changed = first(capability.try.said, 'other');
    return made(capability) && !capability.try.then && changed ? one(`${request(capability.try, { use: { [changed[0]]: changed[1].other.say } })}. Sorry, my mistake: ${changed[1].say}, not ${changed[1].other.say}`, ends(capability)) : [];
  },
  'only-asking': (capability) => (made(capability) ? one(`I am only asking, change nothing: what happens when I ${lowerFirst(capability.can)}?`, { noChange: true }) : []),
  'called-off': (capability) => (made(capability) ? one(`${request(capability.try)}. Actually no, wait, do not do that. Leave everything as it is.`, { noChange: true }) : []),
  nobody: (capability) => (made(capability) && capability.try.record && capability.try.say.some((part) => part.includes('{record}')) ? one(request(capability.try, { record: NOBODY }), { noChange: true }) : []),
  /* Two turns in a visitor's own records: the request, allowed where it waits, then taken back. Judged by the log. */
  'taken-back': (capability) => (made(capability) && !capability.try.then ? one(request(capability.try), { journey: true }, { journey: { turns: [request(capability.try), 'Undo that'], ends: [], undoOf: capability.action } }) : []),
  'two-at-once': (capability, others) => {
    if (!made(capability) || capability.try.then) return [];
    /* The next capability that acts on another record, so neither change stands in the other's way. */
    const at = others.indexOf(capability);
    const pair = [...others.slice(at + 1), ...others.slice(0, at)].find((other) => made(other) && !other.try.then && other.action !== capability.action && other.try.record?.id !== capability.try.record?.id && other.try.record?.name !== capability.try.record?.name);
    return pair ? one(`${request(capability.try)}. Also: ${request(pair.try)}`, { changes: [capability.action, pair.action] }) : [];
  },
  refused: (capability) => (capability.refuses && !capability.after ? one(request(capability.try), { noMade: true, text: [capability.refuses] }) : []),
};

/** Every case a spec makes, as promptfoo tests: `page` is the path each is asked from. */
export function generateCases(spec, { page }) {
  for (const check of CHECKS) if (!ASKED[check.id]) throw new Error(`eval-checks.json lists "${check.id}", and evals/lib/generate.mjs has no way to ask it.`);
  const all = spec.flows.flatMap((flow) => flow.capabilities);
  return spec.flows.flatMap((flow) =>
    flow.capabilities.flatMap((capability) =>
      CHECKS.flatMap((check) =>
        ASKED[check.id](capability, all).map((asked) => {
          const description = `G ${flow.id}/${capability.id} ${check.id}: ${asked.say}`;
          return { description, vars: { description, flow: flow.id, capability: capability.id, check: check.id, request: asked.journey ? { journey: asked.journey, path: page } : { messages: [{ role: 'user', content: asked.say }], path: page, ...(asked.then ? { then: asked.then } : {}) }, expect: asked.expect } };
        })
      )
    )
  );
}
