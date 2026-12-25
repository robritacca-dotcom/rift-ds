/**
 * Whether a report's name is one the reader gave. A model asked to "save this"
 * will sometimes hand over the report's own title as if it had been said, so
 * the server reads the conversation rather than take the model's word, and a
 * name nobody gave is asked for. The same goes for who a customer is and how to
 * reach them: what nobody typed is never saved (wasSaid).
 */

/** One message of the conversation, as the page sent it. */
export interface SaidMessage {
  role: string;
  content: string;
}

const plain = (text: string) => ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
/* Words that give a name: "save it as Board pack", "call it Board pack", "Save this: "Board pack"". */
const NAMING = /\b(call(ed|ing)?|nam(e|ed|ing)|titled?|label(led|ed)?|rename)\b|\bsav(e|ing)\b.*\b(as|under)\s+(?!an?\b|well\b|is\b|it\b|soon\b)\S|["“”«»]/i;
/* A question about the name, whether in the reply's words or in the answer that carries it. */
const ASKED = /\b(call(ed)?|name)\b[^?]*\?/i;

/** The messages a request's body carries, for `readerGaveName`; none when they are not what a page sends. */
export const saidMessages = (value: unknown): SaidMessage[] =>
  Array.isArray(value) ? value.filter((one): one is SaidMessage => typeof one?.role === "string" && typeof one?.content === "string") : [];

/** Whether these words were typed anywhere in the conversation: a name, an email or a phone the model would save has to have been. */
export const wasSaid = (text: unknown, messages: readonly SaidMessage[]): boolean => messages.some(({ content }) => plain(content).includes(plain(String(text))));

const NUMBERS = ["", "one|a|1", "two|2", "three|3", "four|4", "five|5", "six|6", "seven|7", "eight|8", "nine|9", "ten|10", "eleven|11", "twelve|12"];
/* The lengths payment terms usually run, in words. */
const DAYS: Readonly<Record<number, string>> = { 7: "seven", 10: "ten", 14: "fourteen", 15: "fifteen", 20: "twenty", 30: "thirty", 45: "forty[ -]?five", 60: "sixty", 75: "seventy[ -]?five", 90: "ninety", 120: "a hundred and twenty" };
/** Whether payment terms were given as a length of time: the days themselves, or the weeks or months that come to them ("2 weeks" is Net 14, "a month" Net 30). */
export function termsWereSaid(terms: string, messages: readonly SaidMessage[]): boolean {
  const days = Number(terms.replace(/\D/g, ""));
  const readers = (words: string) => messages.some(({ role, content }) => role === "user" && new RegExp(`\\b(${words})\\b`, "i").test(content));
  if (!days) return wasSaid("receipt", messages) || readers("up ?front|in advance|on delivery|(pays?|paying|due) (right away|straight away|immediately|at once)");
  const said = (count: number, unit: string) => Number.isInteger(count) && Boolean(NUMBERS[count]) && messages.some(({ role, content }) => role === "user" && new RegExp(`\\b(${NUMBERS[count]})[ -]${unit}s?\\b`, "i").test(content));
  return wasSaid(days, messages) || (Boolean(DAYS[days]) && readers(DAYS[days])) || said(days / 7, "week") || said(days / 30, "month");
}

/** The one length of time a message gives, in days: "90 days", "net 45", "two months", or the number alone. Null when it gives none, or several. */
export function daysSaid(text: string): number | null {
  const found = new Set<number>();
  const each = (pattern: string, days: (count: string) => number) => [...text.matchAll(new RegExp(pattern, "gi"))].forEach(([, count]) => found.add(days(count)));
  each("\\b(\\d{1,3})[ -]?days?\\b", Number);
  /* "60 or 90 days" is two of them. */
  each("\\b(\\d{1,3}) ?(?:or|to|and|/|-|\\u2013) ?\\d{1,3}[ -]?days?\\b", Number);
  each("\\bnet[ -]?(\\d{1,3})\\b", Number);
  each("^\\W*(\\d{1,3})\\W*$", Number);
  for (const [days, words] of Object.entries(DAYS)) each(`\\b(${words})[ -]days?\\b`, () => Number(days));
  NUMBERS.forEach((words, count) => {
    if (!words) return;
    each(`\\b(${words})[ -]weeks?\\b`, () => count * 7);
    each(`\\b(${words})[ -]months?\\b`, () => count * 30);
  });
  const [only] = found;
  return found.size === 1 && only > 0 ? only : null;
}

/**
 * Whether the reader named it: in the message being answered, in an earlier one
 * that gave this very name, or by answering when asked, which "you choose" does
 * too. `ownTitle` is what the report is called with no name, which a request to
 * build it says without naming anything.
 */
export function readerGaveName(name: string, ownTitle: string, messages: readonly SaidMessage[]): boolean {
  const readers = messages.filter(({ role }) => role === "user");
  const last = readers.at(-1)?.content ?? "";
  const reply = messages.filter(({ role }) => role === "assistant").at(-1)?.content ?? "";
  if (ASKED.test(reply) || ASKED.test(last) || NAMING.test(last)) return true;
  const holds = (text: string) => plain(text).includes(plain(name));
  if (plain(name) !== plain(ownTitle) && holds(last)) return true;
  return readers.slice(0, -1).some(({ content }) => NAMING.test(content) && holds(content));
}
