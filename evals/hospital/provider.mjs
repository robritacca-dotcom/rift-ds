/**
 * promptfoo provider for /api/demos/hospital/chat. Each case's `request` var
 * holds `messages` and the `path` of the page the person is on. No cookie is
 * sent, so every case talks to a department that has changed nothing. The
 * output is JSON: the reply's words, the cards it carried (a change by its
 * action, its status and its facts; a page opened; a control set; a chart)
 * and the questions it ended in.
 */
const URL = process.env.HOSPITAL_CHAT_URL ?? 'http://localhost:3000/api/demos/hospital/chat';
/* Haiku, the page's default, by the owner's budget rule. */
const MODEL = process.env.EVAL_MODEL ?? 'haiku';

export default class HospitalChatProvider {
  id() {
    return 'hospital-chat-route';
  }

  async callApi(_prompt, context) {
    const { messages, path } = context.vars.request;
    const response = await fetch(URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages, path, model: MODEL }) });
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
      else if (event.type === 'question') for (const question of event.set?.questions ?? []) questions.push({ prompt: question.prompt, options: (question.options ?? []).map((option) => option.label) });
      else if (event.type === 'card') {
        const data = event.card.data ?? {};
        if (event.card.kind === 'app-change') cards.push({ kind: 'change', action: data.action, status: data.status, ids: data.ids ?? [], facts: Object.fromEntries((data.facts ?? []).map((fact) => [fact.label, fact.value])) });
        else if (event.card.kind === 'app-record') cards.push({ kind: 'record', entity: data.entity, id: data.id, facts: Object.fromEntries((data.facts ?? []).map((fact) => [fact.label, fact.value])) });
        else if (event.card.kind === 'app-receipt') cards.push({ kind: data.kind, opens: data.path ?? null, sets: data.control ?? null, value: data.value ?? null });
        else cards.push({ kind: event.card.kind });
      }
    }
    if (error) return { output: JSON.stringify({ text: `[error] ${error}`, cards, questions }) };
    return { output: JSON.stringify({ text, cards, questions }) };
  }
}
