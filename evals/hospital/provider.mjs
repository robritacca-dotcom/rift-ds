/** The Hospital demo's chat route, through the provider every demo on rift-ds/app shares (evals/lib/app-provider.mjs). */
import { appProvider } from '../lib/app-provider.mjs';

export default appProvider({ id: 'hospital-chat-route', chat: process.env.HOSPITAL_CHAT_URL ?? 'http://localhost:3000/api/demos/hospital/chat', app: '/api/demos/hospital/app' });
