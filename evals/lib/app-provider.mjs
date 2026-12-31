/**
 * The promptfoo provider every demo on rift-ds/app shares: its chat route asked as
 * a visitor's page asks it, and the reply reduced to what the assertions read.
 * Each case's `request` var holds `messages` and the `path` of the page the
 * person is on. No cookie is sent, so every case talks to a demo that has
 * changed nothing. The output is JSON: the reply's words, the cards it carried
 * (a change by its action, its status and its facts, with each step of several
 * made together; a page opened; a control set; a chart) and the questions it
 * ended in. A request with `then` is asked in two turns: the answer to the
 * first reply's question, with the second reply judged. A request with
 * `journey` is a whole conversation in a demo of its own (journeys.mjs).
 *
 * A demo's own provider.mjs is `appProvider({ id, chat, app })`: its chat
 * route, and the route its pages and cards talk to. `ownVisitor` gives every
 * case a visitor of its own, for a demo whose visitors without a cookie share
 * one.
 */
import { answerTo, endProblems } from './journeys.mjs';

/* Haiku, the page's default, by the owner's budget rule. */
const MODEL = process.env.EVAL_MODEL ?? 'haiku';

export function appProvider({ id, chat: URL, app: appPath, ownVisitor = false }) {
  /* The demo's own route, which the page and a card's buttons talk to: where a journey gets a demo of its own, allows a change and reads how the records ended. */
  const APP = new globalThis.URL(appPath, URL).toString();
  return class AppChatProvider {
    id() {
      return id;
    }

    async callApi(_prompt, context) {
      if (context.vars.request.journey) return this.journey(context.vars.request.journey, context.vars.request.path);
      const { messages, path, then } = context.vars.request;
      /* A demo that gives every visitor without a cookie the same records is asked as a new visitor each time (`ownVisitor`), so no case reads what another changed. */
      const cookie = ownVisitor ? ((await fetch(APP, { method: 'DELETE' })).headers.get('set-cookie') ?? '').split(';')[0] : undefined;
      const first = await this.ask(messages, path, cookie);
      if (first.error) return first;
      /* A case in two turns: where the first reply ended in a question, the answer is sent and the second reply is the one judged. A first reply that asked nothing is judged as it stands. */
      const asked = then ? JSON.parse(first.output) : null;
      if (!asked?.questions.length || asked.text.startsWith('[error]')) return first;
      const lines = asked.questions.map((question) => (question.prompt === then.prompt ? `${then.prompt} ${then.answer}` : `${question.prompt} (no answer)`));
      return this.ask([...messages, { role: 'assistant', content: asked.text || asked.questions.map((question) => question.prompt).join(', ') }, { role: 'user', content: lines.join('\n') }], path, cookie);
    }

    /**
     * A whole conversation in one department (evals/lib/journeys.mjs). The person's side is the journey's script: each
     * thing they say, the answer to every question by its label, and Allow once on a change that waits. The output is
     * what went wrong: an end the records do not hold, a question asked twice, a suggestion that was never offered.
     */
    async journey(journey, path) {
      /* A demo that names its visitor on the first read gives one here; one that waits for a first change gives one when it is reset. */
      const named = async (method) => ((await fetch(APP, { method })).headers.get('set-cookie') ?? '').split(';')[0];
      const cookie = (await named('GET')) || (await named('DELETE'));
      if (!cookie) return { error: 'the demo gave the journey no visitor of its own' };
      const app = async (body) => (await fetch(APP, { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(body) })).json();
      /* The changes already in the log, so the ones this conversation makes can be told apart. */
      const logged = async () => (await (await fetch(APP, { headers: { cookie } })).json()).log ?? [];
      const before = new Set(journey.undoOf ? (await logged()).map((line) => line.id) : []);
      const messages = [];
      const problems = [];
      const asked = new Set();
      const said = [];
      let last = { text: '', cards: [], questions: [] };
      for (const turn of journey.turns) {
        messages.push({ role: 'user', content: turn });
        /* A reply that asks is answered, a few times at most: a conversation that keeps asking has not got there. */
        for (let round = 0; round < 5; round += 1) {
          const got = await this.ask(messages, path, cookie);
          if (got.error) return got;
          last = JSON.parse(got.output);
          said.push(last.text);
          if (last.text.startsWith('[error]')) return got;
          messages.push({ role: 'assistant', content: last.text || last.questions.map((question) => question.prompt).join(', ') || 'Done.' });
          for (const card of last.cards) {
            if (card.kind !== 'change' || card.status !== 'open' || !card.id) continue;
            const answered = await app({ op: 'answer', preview: card.id, answer: 'once' });
            if (answered.status === 'open') await app({ op: 'confirm', preview: card.id });
            /* A press is the person speaking, as on the page: the chat is told, with the change's id, and what it says back joins the conversation. */
            messages.push({ role: 'user', content: `Yes, allow it: ${card.title ?? 'this change'}` });
            const told = await this.ask(messages, path, cookie, { change: card.id });
            const heard = told.error ? '' : JSON.parse(told.output).text;
            said.push(heard);
            messages.push({ role: 'assistant', content: heard || 'Done.' });
          }
          if (!last.questions.length) break;
          const lines = last.questions.map((question) => {
            if (asked.has(question.prompt)) problems.push(`asked for ${question.prompt} twice`);
            if (journey.neverAsks?.includes(question.prompt)) problems.push(`asked for ${question.prompt}, which the person said there is none of`);
            asked.add(question.prompt);
            const answer = answerTo(question, journey.answers);
            if (answer.problem) problems.push(answer.problem);
            return answer.line;
          });
          messages.push({ role: 'user', content: lines.join('\n') });
          if (round === 4) problems.push('still asking after five rounds');
        }
      }
      const read = async (kind) => (await (await fetch(`${APP}?records=${kind}`, { headers: { cookie } })).json()).records ?? [];
      problems.push(...(await endProblems(read, journey.ends)));
      /* Done, then undone: the change is in the log, and the log says it was taken back. One the app says can never be undone is left standing. */
      if (journey.undoOf) {
        const mine = (await logged()).filter((line) => !before.has(line.id));
        const line = mine.find((one) => one.action === journey.undoOf) ?? mine[0];
        if (!line) problems.push(`${journey.undoOf} was never made`);
        else if (!line.undone && line.undoable !== false) problems.push(`${line.title ?? journey.undoOf} was made and not taken back`);
      }
      if (journey.says && !said.some((reply) => new RegExp(journey.says, 'i').test(reply))) problems.push(`no reply says /${journey.says}/`);
      return { output: JSON.stringify({ text: said.join('\n---\n'), cards: last.cards, questions: last.questions, problems, asked: [...asked] }) };
    }

    async ask(messages, path, cookie, more = {}) {
      const response = await fetch(URL, { method: 'POST', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: JSON.stringify({ messages, path, model: MODEL, ...more }) });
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
        else if (event.type === 'question') for (const question of event.set?.questions ?? []) questions.push({ prompt: question.prompt, options: (question.options ?? []).map((option) => option.label), suggested: (question.options ?? []).find((option) => option.value === question.defaultValue)?.label ?? null });
        else if (event.type === 'card') {
          const data = event.card.data ?? {};
          if (event.card.kind === 'app-change') cards.push({ kind: 'change', id: data.id ?? null, title: data.title ?? null, action: data.action, status: data.status, ids: data.ids ?? [], facts: Object.fromEntries((data.facts ?? []).map((fact) => [fact.label, fact.value])), steps: (data.steps ?? []).map((step) => ({ action: step.action, facts: Object.fromEntries((step.facts ?? []).map((fact) => [fact.label, fact.value])) })) });
          else if (event.card.kind === 'app-record') cards.push({ kind: 'record', entity: data.entity, id: data.id, facts: Object.fromEntries((data.facts ?? []).map((fact) => [fact.label, fact.value])) });
          else if (event.card.kind === 'app-receipt') cards.push({ kind: data.kind, opens: data.path ?? null, sets: data.control ?? null, value: data.value ?? null });
          else cards.push({ kind: event.card.kind });
        }
      }
      if (error) return { output: JSON.stringify({ text: `[error] ${error}`, cards, questions }) };
      return { output: JSON.stringify({ text, cards, questions }) };
    }
  };
}
