/**
 * promptfoo provider for /api/chat, through the real route.
 *
 * A case asks one question by default: its `question` var as the only
 * message, from the page in its `page` var (an empty path is dropped by the
 * route). A case about a conversation sets `request` instead, what the
 * widget would send: `messages` (each user message with the `context` it
 * was sent with, when the context selector was on) and `context` (the
 * latest message's, as an object; the provider writes it as the string the
 * widget sends). One object var, because promptfoo expands a top-level
 * array var into one test per item.
 *
 * The route streams NDJSON, one ChatEvent per line; the union in
 * src/chat/types.ts is authoritative, and types this file does not read
 * (status, model, exchange, done) are skipped. The output is the assembled
 * answer text. Notices and errors are prefixed with a marker instead of
 * being dropped, so a rate-limit or breaker response fails assertions loudly
 * rather than being scored as a strange answer. A `question` event (the
 * ask_user tool) is appended as a `[question]` line naming each prompt, so a
 * case can assert whether the reply asked.
 */
const URL = process.env.CHAT_URL ?? 'http://localhost:3000/api/chat';

const asString = (context) => (typeof context === 'string' ? context : JSON.stringify(context));

/** The request body a case describes. */
function bodyFor(prompt, vars) {
  if (!vars.request) return { messages: [{ role: 'user', content: prompt }], path: vars.page ?? '' };
  const { messages, context } = vars.request;
  return {
    messages: messages.map(({ role, content, context: sent }) => (sent ? { role, content, context: asString(sent) } : { role, content })),
    ...(context ? { path: asString(context) } : {}),
  };
}

/** The answer text from the NDJSON stream, with the markers above. */
export function readAnswer(text) {
  let out = '';
  let notice = null;
  let error = null;
  let question = null;
  for (const line of String(text || '').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    let event;
    try {
      event = JSON.parse(trimmed);
    } catch {
      continue;
    }
    if (event.type === 'delta') out += event.text;
    else if (event.type === 'notice') notice = event.text;
    else if (event.type === 'error') error = event.message;
    else if (event.type === 'question') {
      question = (event.set?.questions ?? []).map((q) => q.prompt).join(' | ');
    }
  }
  if (error) return `[error] ${error}`;
  if (!out && notice) return `[notice] ${notice}`;
  return question ? `${out}\n[question] ${question}` : out;
}

export default class ChatRouteProvider {
  id() {
    return 'chat-route';
  }

  async callApi(prompt, context) {
    const response = await fetch(URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(bodyFor(prompt, context.vars)),
    });
    if (!response.ok) return { error: `HTTP ${response.status}` };
    return { output: readAnswer(await response.text()) };
  }
}
