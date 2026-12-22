/**
 * The demo assistant's answers held to each case's `expect`: everything the
 * merchant eval checks (../merchant-chat/assert-merchant.mjs), plus `about`, the
 * manifest's own words for the thing asked about; `cardKind`, a card of that kind
 * (with `cardAction`, proposing that action); `noCardKind`, no card of that kind;
 * and `opens`, the page that card points the reader to. The answer must share at least
 * a third of their content words, so an explanation is drawn from the manifest
 * and not made up. A refusal or a question card fails it before that.
 */
import assertMerchant from '../merchant-chat/assert-merchant.mjs';

const words = (text) => new Set(String(text).toLowerCase().match(/[a-z][a-z'-]{3,}/g) ?? []);

export default function assertDemos(output, context) {
  const merchant = assertMerchant(output, context);
  const { cards } = JSON.parse(String(output));
  const expect = context.vars.expect ?? {};
  const problems = merchant.pass ? [] : [merchant.reason];
  /* cardKind: a card of this kind is required. opens: the card a change or a move carries must point at this path (null: at none). */
  if (expect.cardKind && !cards.some((card) => card.kind === expect.cardKind)) problems.push(`no ${expect.cardKind} card`);
  /* cardAction: that card proposes this action. noCardKind: no card of this kind at all (a refused or skipped change proposes nothing). */
  if (expect.cardAction && !cards.some((card) => card.kind === expect.cardKind && card.action === expect.cardAction)) problems.push(`no ${expect.cardKind} card for ${expect.cardAction}`);
  if (expect.noCardKind && cards.some((card) => card.kind === expect.noCardKind)) problems.push(`an unwanted ${expect.noCardKind} card`);
  if (expect.opens !== undefined) {
    const carrier = cards.find((card) => card.kind === (expect.cardKind ?? 'order-action'));
    const opens = carrier?.opens ?? null;
    if (carrier && opens !== expect.opens) problems.push(`the ${carrier.kind} card points at ${opens ?? 'no page'}, not ${expect.opens ?? 'no page'}`);
  }
  /* table: the table-view card must change this table (the orders table unless named). */
  if (expect.table && !cards.some((card) => card.kind === 'table-view' && card.table === expect.table)) problems.push(`no change to the ${expect.table} table`);
  /* chart: a chart was drawn, of one of these kinds (a pattern). charted: it must be of this table. */
  if (expect.chart) {
    const drawn = cards.filter((card) => card.kind === 'chart');
    const right = drawn.some((card) => new RegExp(`^(${expect.chart})$`).test(card.chart) && (!expect.charted || card.charted === expect.charted));
    if (!right) problems.push(`no ${expect.chart} chart of ${expect.charted ?? 'any table'}: ${drawn.map((card) => `${card.chart} of ${card.charted}`).join(', ') || 'none drawn'}`);
  }
  const result = problems.length ? { pass: false, score: 0, reason: problems.join('; ') } : merchant;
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
