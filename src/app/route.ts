/**
 * The one route an app's pages and chat cards talk to: mount it at `/api/app`.
 * GET reads the state (or a kind of record, with `?records=`, or several at once, with one `records` for each); POST does one
 * thing named by `op`. Every rule is the server's (server.ts); this reads the
 * request, checks it came from this site, and puts errors in words.
 */

import { AppError, type AppServer, sanitiseControls } from './server';
import type { ActionPermission } from '../chat/permissions';

export interface AppHandlerOptions {
  /** The most characters a request may hold. 32,000 when left out. */
  maxBodyChars?: number;
}

const STATUS: Record<AppError['code'], number> = { 'not-found': 404, invalid: 400, blocked: 403, permission: 403, stale: 409, busy: 503, closed: 409, irreversible: 409, 'signed-out': 401 };
const HEADERS = { 'Cache-Control': 'no-store' };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: HEADERS });

/** Whether a write came from a page of this site. A browser says so itself; a request from elsewhere riding on the person's cookie is refused. */
function sameSite(request: Request): boolean {
  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite) return fetchSite === 'same-origin' || fetchSite === 'none';
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    return new URL(origin).host === (request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? new URL(request.url).host);
  } catch {
    return false;
  }
}

const isPermission = (value: unknown): value is ActionPermission => value === 'blocked' || value === 'ask' || value === 'always';
const isAnswer = (value: unknown): value is 'once' | 'always' | 'no' => value === 'once' || value === 'always' || value === 'no';

/** The route's handler, for both GET and POST. */
/* The most kinds of record one read asks for. */
const MOST_KINDS = 40;
/* The most records one change from a page names: what a change aimed by a filter may take, too. */
const MOST_IDS = 5_000;
/* The most changes read back in one call: the log a page is sent. */
const MOST_LOOKED = 200;

export function createAppHandler(server: AppServer, { maxBodyChars = 32_000 }: AppHandlerOptions = {}): (request: Request) => Promise<Response> {
  return async (request) => {
    try {
      const person = await server.whoIs(request);
      if (!person) return reply({ error: 'Sign in first.', code: 'signed-out' }, 401);

      if (request.method === 'GET') {
        const asked = new URL(request.url).searchParams;
        /* Only what this person changed, for a page that holds the starting records itself. */
        if (asked.has('changed')) return server.changed ? reply({ changed: await server.changed(person) }) : reply({ error: 'These records are not kept as changes to a starting set.', code: 'not-found' }, 404);
        const kinds = [...new Set(asked.getAll('records'))];
        if (!kinds.length) return reply(await server.state(person));
        if (kinds.length > MOST_KINDS) return reply({ error: `Ask for at most ${MOST_KINDS} kinds of record at once.`, code: 'invalid' }, 400);
        const unknown = kinds.find((kind) => !server.app.entity(kind));
        if (unknown !== undefined) return reply({ error: `There are no records called "${unknown}".`, code: 'not-found' }, 404);
        /* Each with its name: how a record is named is a function, which a page cannot be sent. */
        const read = async (kind: string) => {
          const entity = server.app.entity(kind)!;
          return (await server.read(person, kind)).map((record) => ({ ...record, name: entity.name(record.values, record.id) }));
        };
        if (kinds.length === 1) return reply({ records: await read(kinds[0]) });
        /* Several kinds in one request (`?records=a&records=b`): what a page mounts together is one read of the app, however many lists it draws. */
        return reply({ kinds: Object.fromEntries(await Promise.all(kinds.map(async (kind) => [kind, await read(kind)] as const))) });
      }
      if (request.method !== 'POST') return reply({ error: 'Use GET or POST.', code: 'invalid' }, 405);
      if (!sameSite(request) || !/^application\/json\b/i.test(request.headers.get('content-type') ?? '')) return reply({ error: 'That request did not come from this site.', code: 'invalid' }, 403);

      const raw = await request.text();
      if (raw.length > maxBodyChars) return reply({ error: 'That request is too large.', code: 'invalid' }, 413);
      let body: Record<string, unknown>;
      try {
        const parsed: unknown = JSON.parse(raw);
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) throw new Error();
        body = parsed as Record<string, unknown>;
      } catch {
        return reply({ error: 'That request is not valid JSON.', code: 'invalid' }, 400);
      }
      const text = (key: string) => (typeof body[key] === 'string' ? (body[key] as string) : '');

      /* One action, or several set the same way at once. */
      const actions = () => (Array.isArray(body.action) ? [...new Set(body.action)].filter((id): id is string => typeof id === 'string').slice(0, 500) : [text('action')]);

      switch (body.op) {
        /* `scripted` is a chat playing a script in place of a model: its change is the assistant's, held to what the assistant may do. */
        case 'preview': {
          const shown = await server.preview(person, {
            action: text('action'),
            ids: Array.isArray(body.ids) ? body.ids.filter((id): id is string => typeof id === 'string').slice(0, MOST_IDS) : [],
            params: body.params,
            source: body.scripted === true ? 'assistant' : 'page',
            ...(typeof body.id === 'string' ? { id: body.id } : {}),
          });
          return reply('nothing' in shown ? shown : await server.settle(person, shown));
        }
        case 'form':
          return reply(await server.form(person, text('action'), Array.isArray(body.ids) ? body.ids.map(String).slice(0, 500) : []));
        case 'look':
          /* Several at once, for a page reading what each line of its log changed: the ones still kept, in the order asked. */
          if (Array.isArray(body.previews)) {
            const asked = body.previews.filter((id): id is string => typeof id === 'string').slice(0, MOST_LOOKED);
            return reply({ previews: (await Promise.all(asked.map((id) => server.look(person, id).catch(() => null)))).filter(Boolean) });
          }
          return reply(await server.look(person, text('preview')));
        case 'answer':
          if (!isAnswer(body.answer)) break;
          return reply(await server.answer(person, text('preview'), body.answer));
        case 'confirm':
          return reply(await server.confirm(person, text('preview')));
        case 'dismiss':
          return reply(await server.dismiss(person, text('preview')));
        case 'undo':
          return reply(await server.undo(person, text('entry')));
        case 'permission':
          if (!isPermission(body.permission)) break;
          for (const action of actions()) await server.setPermission(person, text('actor') || 'assistant', action, body.permission);
          return reply(await server.state(person));
        case 'reset-permissions':
          await server.resetPermissions(person, text('actor') || 'assistant');
          return reply(await server.state(person));
        /* The page's own report of where the person is and what is on screen, for an outside agent to read. */
        case 'screen': {
          const path = text('path');
          await server.reportScreen(person, { path: path && path.length <= 300 && /^\/[^\s]*$/.test(path) ? path : null, controls: sanitiseControls(body.controls) ?? [] });
          return reply({ ok: true });
        }
        case 'shown':
          await server.shown(person, text('show'));
          return reply({ ok: true });
        case 'connect':
          return reply(await server.connect(person, text('name'), { ...(text('kind') ? { kind: text('kind') } : {}), ...(text('agent') ? { agent: text('agent') } : {}) }));
        case 'disconnect':
          await server.disconnect(person, text('agent'));
          return reply(await server.state(person));
        case 'remove':
          await server.remove(person, text('agent'));
          return reply(await server.state(person));
      }
      return reply({ error: 'That request names nothing this route does.', code: 'invalid' }, 400);
    } catch (error) {
      if (error instanceof AppError) return reply({ error: error.message, code: error.code }, STATUS[error.code]);
      console.error('[app] request failed:', error);
      return reply({ error: 'Something went wrong, and nothing more was changed. Try again.', code: 'failed' }, 500);
    }
  };
}

