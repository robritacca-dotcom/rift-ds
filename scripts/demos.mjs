#!/usr/bin/env node
/**
 * The demos' kill switch and status (the Rift demo and Fernwork Studio, which share the stores' keys), by hand, against the live Redis.
 *
 *   npm run demos -- status          the switch, the day's counts and how many stores are open
 *   npm run demos -- pause [demo]    pause every demo (or one, by id: rift or studio) with no redeploy
 *   npm run demos -- resume          lift every pause, the spike pause included
 *   npm run demos -- drop <CODE>     delete one store at once
 *
 * The keys are written by `website/src/lib/demos/guardrails.ts` (the pause and the
 * day's counters) and `website/src/lib/demos/store.ts` (a store's data and version);
 * this file restates their shapes because it cannot import TypeScript. Status
 * prints counts only, never what a store holds.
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
const STORE_VERSION_KEYS = 'demos:store:*:v';
const CODE_SHAPE = /^[A-Z]{2,12}-[A-HJ-NP-Z2-9]{6}$/;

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

async function countStores() {
  let cursor = '0';
  let count = 0;
  do {
    const [next, keys] = await command('SCAN', cursor, 'MATCH', STORE_VERSION_KEYS, 'COUNT', '500');
    cursor = next;
    count += keys.length;
  } while (cursor !== '0');
  return count;
}

const today = new Date().toISOString().slice(0, 10);

if (action === 'status') {
  const [paused, openingPaused, opens, writesToday, stores] = await Promise.all([
    command('GET', PAUSE_KEY),
    command('GET', OPEN_PAUSE_KEY),
    command('GET', `demos:day:${today}:opens`),
    command('GET', `demos:day:${today}:writes`),
    countStores(),
  ]);
  console.log(`Paused: ${paused ?? 'no'}`);
  console.log(`New stores paused: ${openingPaused ? `yes (${openingPaused})` : 'no'}`);
  console.log(`Today (${today} UTC): ${opens ?? 0} stores opened, ${writesToday ?? 0} changes and agent calls`);
  console.log(`Open stores: ${stores}`);
} else if (action === 'pause') {
  const scope = argument ?? 'all';
  if (!/^[a-z][a-z-]{0,30}$/.test(scope)) {
    console.error('Pause takes a demo id (rift) or nothing for every demo.');
    process.exit(1);
  }
  await command('SET', PAUSE_KEY, scope);
  console.log(`Paused: ${scope}. The pages fall back to working on their own; resume with npm run demos -- resume.`);
} else if (action === 'resume') {
  await command('DEL', PAUSE_KEY, OPEN_PAUSE_KEY);
  console.log('Resumed: every pause lifted.');
} else {
  const code = (argument ?? '').trim().toUpperCase();
  if (!CODE_SHAPE.test(code)) {
    console.error('Drop takes a store code, such as RIFT-KX7Q2A.');
    process.exit(1);
  }
  const removed = await command('DEL', `demos:store:${code}`, `demos:store:${code}:v`);
  console.log(removed ? `Dropped ${code}.` : `No store ${code} was open.`);
}
