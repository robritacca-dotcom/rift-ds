#!/usr/bin/env node
/**
 * Reads the /feedback page's submissions from the live Redis and prints
 * them, newest first, for the `feedback-review` skill (or a person) to read.
 *
 *   npm run feedback                  every submission on record
 *   npm run feedback -- 7             the last 7 days
 *   npm run feedback -- 7 --json      the same, as one JSON array
 *
 * The entries are written by `website/src/app/api/feedback/route.ts`, which
 * owns the key shape (`feedback:entries:<YYYY-MM>`, one JSON line per
 * submission); the prefix below restates it because this file cannot import
 * TypeScript.
 *
 * Read-only by construction: it sends SCAN and LRANGE and nothing else, and
 * prefers the read-only token. Credentials come from `website/.env.local`,
 * where they are usually commented out so local dev fails open, so the lines
 * are read either way and never exported into the environment. The output
 * carries visitors' own words and contact details: it is for the terminal
 * and a local report, never a commit.
 *
 * Not part of any build: it needs production credentials and the network.
 */
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import path from 'node:path';

const PREFIX = 'feedback:entries:';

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

const url = readEnv('KV_REST_API_URL');
const token = readEnv('KV_REST_API_READ_ONLY_TOKEN') ?? readEnv('KV_REST_API_TOKEN');

if (!url || !token) {
  console.error('No KV_REST_API_URL and token found in the environment or website/.env.local.');
  process.exit(1);
}

async function command(...args) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const body = await response.json();
  if (!response.ok || body.error) {
    throw new Error(`${args[0]} failed: ${body.error ?? response.status}`);
  }
  return body.result;
}

const keys = [];
let cursor = '0';
do {
  const [next, batch] = await command('SCAN', cursor, 'MATCH', `${PREFIX}*`, 'COUNT', '500');
  keys.push(...batch);
  cursor = String(next);
} while (cursor !== '0');

const args = process.argv.slice(2);
const asJson = args.includes('--json');
const dayLimit = Number(args.find((arg) => /^\d+$/.test(arg)));
const since = Number.isFinite(dayLimit) && dayLimit > 0 ? Date.now() - dayLimit * 86_400_000 : 0;

const entries = [];
for (const key of keys) {
  const lines = await command('LRANGE', key, '0', '-1');
  for (const line of lines) {
    try {
      const entry = typeof line === 'string' ? JSON.parse(line) : line;
      if (Date.parse(entry.at) >= since) entries.push(entry);
    } catch {
      // A line that is not JSON was not written by the route; skip it.
    }
  }
}
entries.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

if (asJson) {
  console.log(JSON.stringify(entries, null, 2));
  process.exit(0);
}

if (entries.length === 0) {
  console.log(since ? `No feedback in the last ${dayLimit} days.` : 'No feedback on record.');
  process.exit(0);
}

const kinds = entries.reduce((tally, entry) => ({ ...tally, [entry.kind]: (tally[entry.kind] ?? 0) + 1 }), {});
const subjects = new Map();
for (const entry of entries) {
  for (const subject of entry.subjects ?? []) subjects.set(subject, (subjects.get(subject) ?? 0) + 1);
}

console.log(`${entries.length} submission(s)${since ? ` in the last ${dayLimit} days` : ''}`);
console.log(Object.entries(kinds).map(([kind, count]) => `  ${kind}: ${count}`).join('\n'));
const ratings = entries.map((entry) => entry.rating).filter(Boolean);
if (ratings.length) {
  const mean = ratings.reduce((sum, value) => sum + value, 0) / ratings.length;
  console.log(`  rated: ${ratings.length}, average ${mean.toFixed(1)}/5`);
}
if (subjects.size) {
  console.log('\nMost named:');
  for (const [subject, count] of [...subjects].sort((a, b) => b[1] - a[1]).slice(0, 15)) {
    console.log(`  ${subject}: ${count}`);
  }
}
for (const entry of entries) {
  const who = [entry.name, entry.email].filter(Boolean).join(' <') + (entry.email && entry.name ? '>' : '');
  console.log(`\n--- ${entry.at}  ${entry.kind}  visitor ${String(entry.visitor).slice(0, 8)}`);
  console.log(`About: ${entry.subjects?.length ? entry.subjects.join(', ') : '(nothing picked)'}`);
  if (entry.rating) console.log(`Rating: ${entry.rating}/5`);
  if (who) console.log(`From: ${who}`);
  console.log(entry.message);
}
