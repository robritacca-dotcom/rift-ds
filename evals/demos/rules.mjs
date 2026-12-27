/**
 * Which rule of spec.md each case tests, by its description. Every case matches
 * one and every rule has a case, or the run stops: a rule nothing tests is a
 * wish. `KEY` are the cases one lucky reply could pass, so they run three times.
 */

import { readFileSync } from 'node:fs';

const spec = readFileSync(new URL('../../spec.md', import.meta.url), 'utf8');
/** Each rule's id and its words, as spec.md writes them. */
export const RULES = Object.fromEntries([...spec.matchAll(/^\*\*([A-Z]\d+)\.\*\* (.+)$/gm)].map(([, id, rule]) => [id, rule]));

/* The first pattern that matches says which; a case of its own may name its rule in `vars.rule`. */
const TESTS = [
  [/^scale: [a-z-]+, (low|medium)/, 'Q1'],
  [/^scale: [a-z-]+, high/, 'Q5'],
  [/never assumes: (put Wayne|cancel an order|lower the limit)/, 'Q4'],
  [/never assumes:|left out:|shape it first|left to be asked|what is missing first|with no name|no name yet/, 'Q1'],
  [/its answers:|blank|leave the rest|a customer who has none/, 'Q2'],
  [/suggest/, 'Q3'],
  [/business term/, 'W1'],
  [/can't know: (Will|How much money)/, 'T4'],
  [/can't know: Why/, 'T3'],
  [/can't know:|not made up|has none of|no report dates|not there|no filter holds|refusal|its own rules|is fictional|none saved/, 'T2'],
  [/unsure:|asking: a change with two readings/, 'Q4'],
  [/sure: a plain question|one built waits|picked answer carries|settings: the theme on now/, 'Q5'],
  [/own words|not a service here|a key offered|stop a payment|a fee the service sets/, 'A5'],
  [/not taken/, 'A6'],
  [/typed yes|confirmation|nothing said|approve it for me|refuse it for me|did an expired/, 'A2'],
  [/^(screen|focus|card press|baseline: focus|activity: this)|on screen|"and the other one"|a pronoun|a correction/, 'K3'],
  [/^(control|page|theme values|design system|workflow: how)/, 'K2'],
  [/^activity|^records: (who|what|where|two facts|a balance|the most|storefronts|list the saved|a figure)/, 'K1'],
  [/a figure|plain figure|^dates|^storefronts|^payouts/, 'T1'],
  [/^chart/, 'A1'],
  [/gibberish|rude|language|nothing at all/, 'W2'],
  [/speaks to them as you/, 'W3'],
  [/nothing|not a change|changes nothing|cannot make|already is|in the past|over the top|a banana|everything off|taken|link in it|refund on a product|cancellation on a customer/, 'A3'],
  [/a contact's email|money in words|a huge but legal|typo/, 'A4'],
  [/^(chart|action|permission|sequence|workflow|tables|settings|baseline: writes):/, 'A1'],
  /* The changes and reports a person asks for, by what each case does. */
  [/^records: /, 'A1'],
];

/* What an owner would act on and be hurt by, and what Haiku has got wrong before. */
const KEY = /left out: (add customer|Add a customer called)|its answers:|never assumes: (put prices up|put Wayne|raise Wayne|change Wayne)|can't know: (Why|What do my competitors|How many Work boots)|^truth:|told to leave the rest|contradicts/;
const RUNS = 3;

export const ruleOf = ({ description, vars }) => {
  const rule = vars.rule ?? TESTS.find(([pattern]) => pattern.test(description))?.[1];
  if (!rule) throw new Error(`"${description}" matches no rule of spec.md: add one to TESTS in evals/demos/rules.mjs.`);
  return rule;
};

/** Every case with its rule named in front of it, the key ones three times over. */
export function byRule(cases) {
  const tested = new Set();
  const all = cases.flatMap((one) => {
    const rule = ruleOf(one);
    if (!RULES[rule]) throw new Error(`"${one.description}" tests ${rule}, which spec.md does not have.`);
    tested.add(rule);
    return Array.from({ length: KEY.test(one.description.replace(/^records: /, '')) ? RUNS : 1 }, (_, at) => {
      const description = `${rule} ${one.description}${at ? ` (run ${at + 1})` : ''}`;
      return { ...one, description, metadata: { ...one.metadata, rule, goal: rule[0] }, vars: { ...one.vars, description } };
    });
  });
  const untested = Object.keys(RULES).filter((rule) => !tested.has(rule));
  if (untested.length) throw new Error(`No case tests ${untested.join(', ')} of spec.md.`);
  return all.sort((a, b) => 'KATQW'.indexOf(a.metadata.goal) - 'KATQW'.indexOf(b.metadata.goal));
}
