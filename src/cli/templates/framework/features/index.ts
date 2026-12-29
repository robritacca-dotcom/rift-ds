/**
 * The app: its features and its pages, and nothing else to wire. Everything listed here has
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
  activityPath: '/activity',
  features: [
    products,
    // rift:features
  ],
  /* Every page that is not a feature's own. The assistant can open any page listed here or above, and the chat names the one the person is on: a page left out is one it cannot take them to. */
  pages: [
    { id: 'home', label: 'Home', path: '/', about: 'Where the app opens.' },
    { id: 'activity', label: 'Activity', path: '/activity', about: 'Every change made, by whom, with Undo.' },
    { id: 'permissions', label: 'Permissions', path: '/permissions', about: 'What the assistant and each agent may do.' },
  ],
});
