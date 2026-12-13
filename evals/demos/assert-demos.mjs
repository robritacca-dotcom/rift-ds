/**
 * The demo assistant's answers held to each case's `expect`: everything the
 * merchant eval checks (../merchant-chat/assert-merchant.mjs), plus `about`, the
 * manifest's own words for the thing asked about. The answer must share at least
 * a third of their content words, so an explanation is drawn from the manifest
 * and not made up. A refusal or a question card fails it before that.
 */
import assertMerchant from '../merchant-chat/assert-merchant.mjs';

const words = (text) => new Set(String(text).toLowerCase().match(/[a-z][a-z'-]{3,}/g) ?? []);

export default function assertDemos(output, context) {
  const result = assertMerchant(output, context);
  const about = context.vars.expect?.about;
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
