/**
 * A chat that acts in the app with no model behind it: a script says what each
 * prompt asks for, and everything after that is real, the same previews,
 * permissions, changes and log. For a new app before it has a key, a story, and
 * a demo.
 *
 *   createAppScript(connection, [{ prompt: 'Raise the mug to $18', action: 'edit-product', records: ['p-1'], params: { price: '18.00' } }])
 */

import type { ChatEvent, ChatTransport } from '../chat/types';
import type { AppConnection } from './connection';
import type { AppDefinition } from './define';
import type { ParamValues } from './params';
import type { AppPreview } from './server';
import { APP_CHANGE_CARD_KIND } from '../chat/changeCard';

/** One prompt, and the change it asks for. */
export interface AppScriptLine {
  /** What the person says, or presses as a starter. */
  prompt: string;
  action: string;
  records?: readonly string[];
  params?: ParamValues;
}

const BEAT_MS = 500;
const normalise = (text: string) => text.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
const beat = (signal: AbortSignal) => new Promise<void>((resolve) => {
  const timer = setTimeout(resolve, BEAT_MS);
  signal.addEventListener('abort', () => {
    clearTimeout(timer);
    resolve();
  }, { once: true });
});

/** What a reply says after a card's press, read from how the change stands. */
function said(preview: AppPreview): string {
  switch (preview.status) {
    case 'confirmed':
      return `Done. ${preview.done}.`;
    case 'undone':
      return `Undone. ${preview.done} no longer stands.`;
    case 'refused':
      return `Understood. ${preview.label} was not used, and nothing has changed.`;
    case 'dismissed':
      return 'Left as it is. Nothing has changed.';
    case 'open':
      return 'Here is the change. Check it, then confirm.';
  }
}

/** What an app's features say can be asked for. */
export const promptsOf = (app: AppDefinition) => app.features.flatMap((feature) => feature.prompts);

/** The app's prompts that a script can play: the ones that name their action. */
export const scriptOf = (app: AppDefinition): AppScriptLine[] => promptsOf(app).flatMap(({ say, action, records, params }) => (action ? [{ prompt: say, action, records, params }] : []));

/** A transport for ChatProvider that plays `lines` over a real app. */
export function createAppScript(connection: AppConnection, lines: readonly AppScriptLine[]): ChatTransport {
  const byPrompt = new Map(lines.map((line) => [normalise(line.prompt), line]));
  const others = (line?: AppScriptLine) => lines.filter((row) => row !== line).map((row) => row.prompt).slice(0, 3);
  return async function* appScript(messages, signal): AsyncGenerator<ChatEvent> {
    const latest = messages[messages.length - 1];
    yield { type: 'status', label: 'Working it out' };
    await beat(signal);
    if (signal.aborted) return;
    try {
      if (latest?.change) {
        const preview = await connection.look(latest.change);
        const opens = preview.status === 'confirmed' || (preview.status === 'open' && preview.step.step === 'confirm');
        if (opens) yield { type: 'card', card: { kind: APP_CHANGE_CARD_KIND, data: preview, lead: true } };
        yield { type: 'delta', text: said(preview) };
        yield { type: 'followups', items: preview.status === 'open' ? [] : others() };
        yield { type: 'done' };
        return;
      }
      const line = byPrompt.get(normalise(latest?.content ?? ''));
      if (!line) {
        yield { type: 'delta', text: lines.length ? 'This chat is playing a script until a model is connected, so it answers the suggestions it offers.' : 'A model has to be connected before this chat can answer.' };
        yield { type: 'followups', items: others() };
        yield { type: 'done' };
        return;
      }
      const made = await connection.preview(line.action, line.records, line.params, { scripted: true });
      if ('nothing' in made) yield { type: 'delta', text: `Nothing would change: ${Object.keys(made.skipped).join(', ') || 'it is already so'}.` };
      else {
        yield { type: 'card', card: { kind: APP_CHANGE_CARD_KIND, data: made } };
        yield { type: 'delta', text: made.step.step === 'refuse' ? `${made.label} is blocked. You can allow it on the Permissions page.` : made.status === 'confirmed' ? said(made) : 'Nothing changes until you confirm it.' };
      }
      yield { type: 'followups', items: 'nothing' in made ? others(line) : [] };
    } catch (error) {
      yield { type: 'delta', text: error instanceof Error ? error.message : 'That did not work.' };
      yield { type: 'followups', items: others() };
    }
    yield { type: 'done' };
  };
}
