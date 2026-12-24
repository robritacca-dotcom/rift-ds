/**
 * The app: its features, and nothing else to wire. Everything listed here has
 * its permissions, its place in the chat and over MCP, its nav row and its lines
 * in the activity log.
 *
 * `npx rift-ds init feature <name>` writes a feature and adds it here. By hand,
 * import it and put it in the list.
 */
import { defineApp } from 'rift-ds/app';
import { products } from './products';
// rift:imports

export const app = defineApp({
  name: 'My app',
  /* What your own agent is called, wherever it is named. */
  assistant: 'Assistant',
  /* Where the card for something blocked leads. */
  permissionsPath: '/permissions',
  features: [
    products,
    // rift:features
  ],
});
