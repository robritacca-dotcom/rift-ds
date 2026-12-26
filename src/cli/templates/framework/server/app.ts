/**
 * The app's server half: the one path every change takes, whoever asks for it.
 * A feature needs nothing here. Three things are yours to replace as the app
 * becomes real: who is signed in, where records live, and where it remembers.
 */
import { AppError, createAppServer, createMemoryData, createMemoryStore, type AppPerson } from 'rift-ds/app/server';
import { createUpstashStore } from 'rift-ds/app/upstash';
import { app } from '../features';

const { KV_REST_API_URL: url, KV_REST_API_TOKEN: token } = process.env;

export const server = createAppServer({
  app,

  /* Your records. In memory to start, from each feature's `sample`. For a real
     database give `read` (every record of a kind this person may see) and
     `write` (the changes, all of them or none). */
  data: createMemoryData(app, { keep: 'app' }),

  /* Permissions, previews and the activity log. Redis when its keys are set. */
  store: url && token ? createUpstashStore({ url, token }) : createMemoryStore({ keep: 'app' }),

  /* "Today" is each person's own date, from their browser. To hold everyone to one
     zone, such as the shop's, name it here: timeZone: 'America/New_York', */

  /* Who is asking, from your own sign-in: return null for nobody, and their page
     says to sign in. The sample person is for development alone, so a deployed app
     (and `npm start`) shows nobody the records, and says why, until you replace this.
     The chat's own routes, in app/api/chat, answer anyone once a model is on. */
  person: (_request): AppPerson | null => {
    if (process.env.NODE_ENV !== 'production') return { id: 'sample', name: 'Alex Morgan' };
    throw new AppError('signed-out', 'Sign-in is not set up yet, so the records are closed. The sample person works only under npm run dev. Add your own sign-in at "person" in server/app.ts.');
  },
});
