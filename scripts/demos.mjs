#!/usr/bin/env node
/**
 * The demos' kill switch and status, by hand, against the live Redis.
 *
 *   npm run demos -- status          the switch, the day's counts and how many codes each demo has open
 *   npm run demos -- pause [demo]    pause every demo (or one, by id: rift, family, hospital) with no redeploy
 *   npm run demos -- resume          lift every pause, the spike pause included
 *   npm run demos -- drop <CODE>     end one code at once, and delete what is kept for the visitor it names
 *
 * Every demo is an app on `rift-ds/app`, kept under its own prefix
 * (`website/src/lib/demos/app-store.ts`): a code an agent joins by is the
 * framework's pairing (`src/app/pairing.ts`), and a visitor's records,
 * permissions and log are keyed by the visitor the code names
 * (`src/app/server.ts`). The pause and the day's counters are written by
 * `website/src/lib/demos/guardrails.ts`. This file restates those shapes
 * because it cannot import TypeScript. Status prints counts only, never what
 * a visitor's demo holds.
 *
 * Credentials come from `website/.env.local`, where they are usually commented
 * out so local dev runs on the in-memory store, so the lines are read either way
 * and never exported. Status prefers the read-only token; pause, resume and drop
 * need the read-write one. A pause only reaches a deployment that has Redis; one
 * without it already fails closed. `DEMOS_ENABLED`, the deploy setting, is the
 * switch above this one.
 *
 * Not part of any build: it needs production credentials and the network.
 */
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import path from 'node:path';

const PAUSE_KEY = 'demos:paused';
const OPEN_PAUSE_KEY = 'demos:paused:open';
/* Each demo: the id a pause names, the prefix its codes carry, and the prefix its keys are kept under. */
const DEMOS = [
  { id: 'rift', code: 'SHOP', keys: 'shop' },
  { id: 'family', code: 'FAM', keys: 'family' },
  { id: 'hospital', code: 'HSP', keys: 'hospital' },
];
const CODE_SHAPE = /^[A-Z]{2,6}-[A-HJ-NP-Z2-9]{6}$/;

const root = execSync('git rev-parse --show-toplevel', { encoding: 'utf8' }).trim();
const envPath = path.join(root, 'website', '.env.local');

function readEnv(name) {
  if (process.env[name]) return process.env[name];
  let text;
  try {
    text = readFileSync(envPath, 'utf8');
  } catch {
    return undefined;
  }
  const match = text.match(new RegExp(`^\\s*#?\\s*${name}\\s*=\\s*(.+)$`, 'm'));
  return match?.[1].trim().replace(/^["']|["']$/g, '');
}

const [action = 'status', argument] = process.argv.slice(2);
const writes = action !== 'status';
const url = readEnv('KV_REST_API_URL');
const token = writes ? readEnv('KV_REST_API_TOKEN') : readEnv('KV_REST_API_READ_ONLY_TOKEN') ?? readEnv('KV_REST_API_TOKEN');

if (!['status', 'pause', 'resume', 'drop'].includes(action)) {
  console.error('Usage: npm run demos -- status | pause [demo] | resume | drop <CODE>');
  process.exit(1);
}
if (!url || !token) {
  console.error(`No KV_REST_API_URL and ${writes ? 'read-write ' : ''}token found in the environment or website/.env.local.`);
  process.exit(1);
}

async function command(...args) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const body = await response.json();
  if (!response.ok || body.error) throw new Error(`Redis said: ${body.error ?? response.status}`);
  return body.result;
}

async function scan(match) {
  let cursor = '0';
  const found = [];
  do {
    const [next, keys] = await command('SCAN', cursor, 'MATCH', match, 'COUNT', '500');
    cursor = next;
    found.push(...keys);
  } while (cursor !== '0');
  return found;
}

const today = new Date().toISOString().slice(0, 10);

if (action === 'status') {
  const [paused, openingPaused, opens, writesToday, stores] = await Promise.all([
    command('GET', PAUSE_KEY),
    command('GET', OPEN_PAUSE_KEY),
    command('GET', `demos:day:${today}:opens`),
    command('GET', `demos:day:${today}:writes`),
    Promise.all(DEMOS.map(async (demo) => `${demo.id} ${(await scan(`${demo.keys}:paircode:*`)).length}`)),
  ]);
  console.log(`Paused: ${paused ?? 'no'}`);
  console.log(`New agents paused: ${openingPaused ? `yes (${openingPaused})` : 'no'}`);
  console.log(`Today (${today} UTC): ${opens ?? 0} demos opened by an agent, ${writesToday ?? 0} changes and agent calls`);
  console.log(`Codes open: ${stores.join(', ')}`);
} else if (action === 'pause') {
  const scope = argument ?? 'all';
  if (scope !== 'all' && !DEMOS.some((demo) => demo.id === scope)) {
    console.error(`Pause takes a demo id (${DEMOS.map((demo) => demo.id).join(', ')}) or nothing for every demo.`);
    process.exit(1);
  }
  await command('SET', PAUSE_KEY, scope);
  console.log(`Paused: ${scope}. The pages fall back to working on their own; resume with npm run demos -- resume.`);
} else if (action === 'resume') {
  await command('DEL', PAUSE_KEY, OPEN_PAUSE_KEY);
  console.log('Resumed: every pause lifted.');
} else {
  const code = (argument ?? '').trim().toUpperCase();
  const demo = DEMOS.find((row) => code.startsWith(`${row.code}-`));
  if (!CODE_SHAPE.test(code) || !demo) {
    console.error(`Drop takes a demo's code, such as SHOP-KX7Q2A (${DEMOS.map((row) => `${row.code}- for ${row.id}`).join(', ')}).`);
    process.exit(1);
  }
  /* The code names a visitor; everything the app keeps for them carries their name in its key. */
  const held = await command('GET', `${demo.keys}:paircode:${code}`);
  const holder = held ? JSON.parse(held).holder : null;
  if (typeof holder !== 'string' || !/^[A-Za-z0-9_-]{8,64}$/.test(holder)) {
    console.log(`No code ${code} is open.`);
  } else {
    const keys = [...new Set([`${demo.keys}:paircode:${code}`, ...(await scan(`${demo.keys}:pairagent:${code}:*`)), ...(await scan(`${demo.keys}:*${holder}*`))])];
    for (let at = 0; at < keys.length; at += 100) await command('DEL', ...keys.slice(at, at + 100));
    console.log(`Dropped ${code}: ${keys.length} keys.`);
  }
}
