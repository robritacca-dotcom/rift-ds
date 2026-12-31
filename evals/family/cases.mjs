/**
 * The Family demo's assistant, held from a parent's phone. Every case is generated from the demo's spec
 * (website/src/data/demos/specs/family.json): each capability's own request, asked as written and then changed one
 * way at a time ("G", evals/lib/generate.mjs), and each flow's whole conversations in a household of their own,
 * judged by where the records end ("J", evals/lib/journeys.mjs). A balance a journey ends on is the ledger's own
 * arithmetic, proved with no model in website/src/lib/demos/spec.test.ts before a model is asked.
 *
 * promptfoo's --filter-pattern picks a flow ("G money/"), a check (" missing:") or the journeys ("^J ").
 */
import { generateCases, specOf } from '../lib/generate.mjs';
import { journeyCases } from '../lib/journeys.mjs';

const HOME = '/demo/family';
const spec = specOf('family');

export default [...generateCases(spec, { page: HOME }), ...journeyCases(spec, { page: HOME })];
