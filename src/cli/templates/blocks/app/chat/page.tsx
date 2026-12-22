'use client';

/**
 * The chat block's page: the chat (components/blocks/ChatScreen.tsx) with a
 * sample history and a scripted conversation, so every part of it works
 * before a model does. Nothing you type leaves the browser.
 *
 * To connect a model, run `npx rift-ds init chat` for the route, then delete
 * TRANSPORT and the line that passes it. The provider posts to /api/chat
 * when it has none. The other samples come from rift-ds/chat/demo as well:
 * swap each for your own, and the import goes with the last of them.
 */

import { ChatProvider, type ChatModelOption } from 'rift-ds/chat';
import {
  DEMO_ARTIFACT_RENDERERS,
  DEMO_MENTIONS,
  DEMO_RENDERERS,
  DEMO_THREADS,
  DemoBoard,
  createDemoTransport,
  demoAgentTabs,
} from 'rift-ds/chat/demo';
import { ChatScreen } from '../../components/blocks/ChatScreen';

const PRODUCT_NAME = 'Acme';

/** Connect a model here: the scripted conversation stands in for one. */
const TRANSPORT = createDemoTransport();

/** The models a reader can pick from. `init chat` writes the list its route reads (components/chat/models.ts): import that one. */
const MODELS: ChatModelOption[] = [
  { value: 'quick', id: 'your-quick-model', label: 'Quick', description: 'Fast answers to everyday questions.', adaptiveThinking: false },
  { value: 'thorough', id: 'your-thorough-model', label: 'Thorough', description: 'Takes longer over harder ones.', adaptiveThinking: true },
];

const THREADS = { ...DEMO_THREADS, pins: true, details: true };
const AGENT = { defaultOpen: false, tabs: demoAgentTabs(PRODUCT_NAME), profile: { name: PRODUCT_NAME, status: 'Connected' } };

export default function ChatPage() {
  return (
    <ChatProvider
      transport={TRANSPORT}
      renderers={DEMO_RENDERERS}
      artifactRenderers={DEMO_ARTIFACT_RENDERERS}
      threads={THREADS}
      followups={false}
      feedback={false}
    >
      <ChatScreen
        name={PRODUCT_NAME}
        tagline="How can we help you today?"
        person={{ name: 'Alex Morgan', email: 'alex@example.com' }}
        tiles={(ask) => <DemoBoard onAsk={ask} />}
        mentions={DEMO_MENTIONS}
        models={MODELS}
        agent={AGENT}
      />
    </ChatProvider>
  );
}
