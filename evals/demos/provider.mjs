/**
 * promptfoo provider for /api/merchant-chat. Each case's `request` var holds
 * `messages` and `context`, what the page would send (the conversation, and the
 * table's setup with the reader's focus, edits, change log and any card
 * confirmation). The output is JSON: the reply's words, the cards it carried
 * and the questions it ended in, each reduced to what the assertions read. One object var, because
 * promptfoo expands a top-level array var into one test per item.
 */
const URL = process.env.MERCHANT_CHAT_URL ?? 'http://localhost:3000/api/merchant-chat';
/* Haiku, the page's default; EVAL_MODEL=sonnet measures the other model on offer. */
const MODEL = process.env.EVAL_MODEL ?? 'haiku';

export default class MerchantChatProvider {
  id() {
    return 'merchant-chat-route';
  }

  async callApi(_prompt, context) {
    const { messages, context: page } = context.vars.request;
    const response = await fetch(URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      /* The controls on screen go twice, as the page sends them: in its own context, and in the engine's field for its use_control. */
      body: JSON.stringify({ messages, path: JSON.stringify(page), model: MODEL, controls: page?.controls }),
    });
    if (!response.ok) return { error: `HTTP ${response.status}` };
    let text = '';
    let error = null;
    const cards = [];
    const questions = [];
    for (const line of (await response.text()).split('\n')) {
      if (!line.trim()) continue;
      const event = JSON.parse(line);
      if (event.type === 'delta') text += event.text;
      else if (event.type === 'error' || event.type === 'notice') error = event.message ?? event.text;
      else if (event.type === 'question') {
        for (const question of event.set?.questions ?? []) {
          questions.push({ prompt: question.prompt, other: Boolean(question.other), options: (question.options ?? []).map((option) => option.label) });
        }
      } else if (event.type === 'card') {
        const data = event.card.data ?? {};
        /* The engine's screen receipts, read as the kinds the cases name: a page opened, a control set, or several, a card each. */
        if (event.card.kind === 'app-receipt') {
          const blank = { action: null, steps: null, ids: null, params: null, settings: null, name: null, count: null, skipped: null, sets: null, value: null, opens: null, table: null, chart: null, charted: null };
          if (data.kind === 'page') cards.push({ ...blank, kind: 'open-page', opens: data.path ?? null });
          else if (data.kind === 'control') cards.push({ ...blank, kind: 'control', sets: data.control ?? null, value: data.value ?? null });
          else if (data.kind === 'controls') for (const item of data.items ?? []) cards.push({ ...blank, kind: 'control', sets: item.control ?? null, value: item.value ?? null });
          continue;
        }
        cards.push({ kind: event.card.kind, action: data.action ?? null, steps: data.steps?.map((step) => step.action) ?? null, ids: data.ids ?? null, params: data.params ?? null, settings: data.settings ?? null, name: data.name ?? null, count: Array.isArray(data.ids) ? data.ids.length : null, skipped: data.skipped ?? null, sets: data.sets?.control ?? data.control ?? null, value: data.sets?.value ?? data.value ?? null, opens: data.open?.path ?? data.path ?? null, table: event.card.kind === 'table-view' ? (data.table ?? 'orders') : null, chart: data.spec?.kind ?? null, charted: data.spec?.rows?.table ?? null });
      }
    }
    if (error) return { output: JSON.stringify({ text: `[error] ${error}`, cards, questions }) };
    return { output: JSON.stringify({ text, cards, questions }) };
  }
}
