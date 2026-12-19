import { createAppHandler } from 'rift-ds/app/server';
import { server } from '../../../server/app';

/** What the app's pages and chat cards talk to. */
const handler = createAppHandler(server);

export const GET = (request: Request) => handler(request);
export const POST = (request: Request) => handler(request);
