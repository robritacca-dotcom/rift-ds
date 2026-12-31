/** The Family demo's chat route, through the provider every demo on rift-ds/app shares (evals/lib/app-provider.mjs). */
import { appProvider } from '../lib/app-provider.mjs';

export default appProvider({ id: 'family-chat-route', chat: process.env.FAMILY_CHAT_URL ?? 'http://localhost:3000/api/demos/family/chat', app: '/api/demos/family/app' });
