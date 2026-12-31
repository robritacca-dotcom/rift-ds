/** The Shop's chat route (Rift AI in the Rift demo), through the provider every demo on rift-ds/app shares (evals/lib/app-provider.mjs). */
import { appProvider } from '../lib/app-provider.mjs';

export default appProvider({ id: 'shop-chat-route', chat: process.env.MERCHANT_CHAT_URL ?? 'http://localhost:3000/api/merchant-chat', app: '/api/demos/shop/app', ownVisitor: true });
