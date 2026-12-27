import { createChatHandler } from 'rift-ds/chat/server';
import { CHAT_MODELS, DEFAULT_CHAT_MODEL } from '../../../components/chat/models';
import { server } from '../../../server/app';
import { guardrails } from './guardrails';

export const maxDuration = 60;

/**
 * The chat. `app` is all it takes to let it read every feature's records,
 * propose every action, open every page and record, set any control on screen, undo a change and draw a chart from the records. These words are only for what the
 * features cannot say: the product's voice, and what it is for.
 */
const SYSTEM = `You are the assistant in this app. Be plain, warm and brief.`;

const handler = createChatHandler({
  app: server,
  apiKey: process.env.ANTHROPIC_API_KEY,
  enabled: process.env.CHAT_ENABLED === 'true' && Boolean(process.env.ANTHROPIC_API_KEY),
  system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
  models: CHAT_MODELS,
  defaultModel: DEFAULT_CHAT_MODEL,
  maxModelCalls: 5,
  askUser: true,
  guardrails,
});

export async function POST(request: Request): Promise<Response> {
  return handler(request);
}
