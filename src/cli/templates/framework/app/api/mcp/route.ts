import { createAppMcpHandler } from 'rift-ds/app/server';
import { server } from '../../../server/app';

/** The app for outside agents, over MCP. Each needs a key, made on the Permissions page. */
const handler = createAppMcpHandler(server);

export const maxDuration = 60;
export const GET = (request: Request) => handler(request);
export const POST = (request: Request) => handler(request);
