/**
 * The app's server half: the one path every change takes, whoever asks for it.
 * A feature needs nothing here. Three things are yours to replace as the app
 * becomes real: who is signed in, where records live, and where it remembers.
 */
import { createAppServer, createMemoryData, createMemoryStore, type AppPerson } from 'rift-ds/app/server';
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

  /* Who is asking, from your own sign-in: return null for nobody. The sample
     person is for development alone, so a deployed app refuses everyone until
     you replace this. */
  person: (_request): AppPerson | null => (process.env.NODE_ENV === 'production' ? null : { id: 'sample', name: 'Alex Morgan' }),
});
