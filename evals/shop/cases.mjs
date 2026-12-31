/**
 * The Shop's assistant, held from its spec. Every case is generated from website/src/data/demos/specs/shop.json:
 * each capability's own request, asked as written and then changed one way at a time ("G", evals/lib/generate.mjs),
 * and each flow's whole conversations in a Shop of their own, judged by where the records end ("J",
 * evals/lib/journeys.mjs). It runs beside `eval:demos`, which holds Rift AI to the rules of spec.md and is where a
 * figure, a refusal or a question of judgment is tested.
 *
 * promptfoo's --filter-pattern picks a flow ("G orders/"), a check (" missing:") or the journeys ("^J ").
 */
import { generateCases, specOf } from '../lib/generate.mjs';
import { journeyCases } from '../lib/journeys.mjs';

/* What the Shop's page sends in place of a path: what is on the reader's screen. Each case is asked from Orders, with nothing ticked. */
const PAGE = JSON.stringify({ assistant: 'Rift AI', page: 'Orders', onScreen: [], focus: null });
const spec = specOf('shop');

export default [...generateCases(spec, { page: PAGE }), ...journeyCases(spec, { page: PAGE })];
