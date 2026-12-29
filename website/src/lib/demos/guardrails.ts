/**
 * The demos' guardrails, modelled on the site chat's (rift-ds/chat/upstash)
 * and kept in their own `demos:` keys, so demo traffic never spends the chat's
 * budget. A demo's chat is still a model call, so it also stays under the chat's.
 *
 * Layers, outermost last:
 * 1. Stateless caps: in the routes and the framework (body size, rows returned,
 *    entries a log holds).
 * 2. Per visitor (a salted hash of the address, as the chat keys it): calls per
 *    minute and per day for each kind of call. An agent's calls are counted on the
 *    store it names instead, with its address a looser ceiling over them, because
 *    everyone on claude.ai can arrive from the same few addresses; a store an agent
 *    opens has no code to count on yet, so that has a looser limit of its own.
 * 3. Per visitor's demo: lib/demos/app-store.ts (a day's expiry on every key).
 * 4. A site-wide daily breaker on writes and stores opened: past most of the open
 *    cap, new stores stop first while open ones keep working; past a cap, the
 *    demos pause until midnight UTC.
 * 5. A spike pause: when stores open far faster than normal in ten minutes, opening
 *    pauses for an hour on its own.
 * 6. The Upstash plan's own spend cap, which still holds if this file has a bug.
 *
 * The kill switch, three levels: DEMOS_ENABLED (off unless "true" in production,
 * on in development unless "false"); a pause key set at runtime with no redeploy
 * (`npm run demos -- pause [demo]` / `resume`); and dropping one visitor's demo
 * by its code (`npm run demos -- drop <code>`).
 *
 * Fails closed, unlike the chat: there is no provider's cap behind a store as
 * there is behind a model, so with Redis unreachable nothing opens or writes. A
 * refusal carries a notice in plain words; the page falls back to keeping its
 * changes itself, so a pause never breaks it.
 */

import { Ratelimit } from "@upstash/ratelimit";
import type { Redis } from "@upstash/redis";
import { normaliseCode, storeRedis } from "./common";

/** `start` is a demo an agent opens; `open` is kept for a page that opens one. */
export type DemoCallKind = "poll" | "open" | "start" | "write" | "report" | "agent";

export interface DemoRefusal {
  status: number;
  notice: string;
  /** True when the demos as a whole are paused, not just this visitor slowed. */
  paused: boolean;
}

const env = (name: string, fallback: number) => Number(process.env[name] ?? fallback);

const DAILY_WRITE_CAP = env("DEMOS_DAILY_WRITE_CAP", 20_000);
const DAILY_OPEN_CAP = env("DEMOS_DAILY_OPEN_CAP", 2_000);
/** Past this share of the open cap, new stores stop and open ones keep working. */
const OPEN_STOP_FRACTION = env("DEMOS_OPEN_STOP_PCT", 80) / 100;
/** Stores opened in ten minutes that trip the spike pause. */
const SPIKE_OPENS = env("DEMOS_SPIKE_OPENS", 200);
const SPIKE_PAUSE_SECONDS = 60 * 60;

export const NOTICES = {
  off: "Agents are switched off in the demo right now. The page still works on its own.",
  paused: "Agents are paused in the demo right now. The page still works on its own; try connecting again later.",
  today: "Agents are paused in the demo until midnight UTC. The page still works on its own.",
  opening: "The demo is not taking new agents for a while. The page still works on its own; try connecting again later.",
  slow: "That is a lot of requests at once. Give it a minute and try again.",
  daily: "You have reached today's limit for the demo. It resets tomorrow; the page still works on its own.",
  down: "Agents can't reach the demo right now, so nothing they ask for is changed. The page still works on its own.",
};

/** Whether the demos are switched on in this deployment. */
export const demosEnabled = () =>
  process.env.NODE_ENV === "production" ? process.env.DEMOS_ENABLED === "true" : process.env.DEMOS_ENABLED !== "false";

const dayKey = () => new Date().toISOString().slice(0, 10);
const tenMinuteKey = () => Math.floor(Date.now() / 600_000);
export const PAUSE_KEY = "demos:paused";
const OPEN_PAUSE_KEY = "demos:paused:open";

/* Per visitor, per kind of call: a poll every two seconds is thirty a minute, and the page reads its agents and permissions every few seconds beside it, so its limit leaves room for two tabs. */
const LIMITS: Record<DemoCallKind | "agentAddress", { minute: number; day: number }> = {
  poll: { minute: 120, day: 20_000 },
  open: { minute: 3, day: 30 },
  start: { minute: 20, day: 300 },
  write: { minute: 30, day: 600 },
  report: { minute: 60, day: 5_000 },
  /* Per store; `agentAddress` is the ceiling over every store one address reaches. */
  agent: { minute: 40, day: 1_000 },
  agentAddress: { minute: 400, day: 10_000 },
};

let limiters: Map<string, Ratelimit> | null = null;
function limiter(redis: Redis, kind: keyof typeof LIMITS, window: "minute" | "day") {
  limiters ??= new Map();
  const key = `${kind}:${window}`;
  let found = limiters.get(key);
  if (!found) {
    found = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(LIMITS[kind][window], window === "minute" ? "1 m" : "24 h"),
      prefix: `demos:rl:${key}`,
      analytics: false,
    });
    limiters.set(key, found);
  }
  return found;
}

async function visitorOf(request: Request) {
  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  const salt = process.env.CHAT_VISITOR_SALT ?? "";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:demos:${address}`));
  return Array.from(new Uint8Array(digest).slice(0, 16), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/* Development without Redis: one pause flag per process, so the switch can be tried locally. */
const local = ((globalThis as { __demoPause?: { paused: Set<string> } }).__demoPause ??= { paused: new Set() });

/** Whether a demo (or all of them) is paused by the runtime switch. */
async function pausedBySwitch(redis: Redis | null, demo: string | undefined): Promise<boolean> {
  if (!redis) return local.paused.has("all") || (demo ? local.paused.has(demo) : false);
  const value = await redis.get<string>(PAUSE_KEY);
  if (!value) return false;
  const paused = String(value).split(",");
  return paused.includes("all") || (demo ? paused.includes(demo) : false);
}

/** Sets or clears the runtime pause (the by-hand script, and the local switch in development). */
export async function setPause(paused: boolean, demo = "all") {
  const redis = storeRedis();
  if (!redis) {
    if (paused) local.paused.add(demo);
    else local.paused.clear();
    return;
  }
  if (!paused) await redis.del(PAUSE_KEY, OPEN_PAUSE_KEY);
  else await redis.set(PAUSE_KEY, demo);
}

/**
 * Checks one call against every layer. Returns null to let it through, or the
 * refusal to answer with. `code` names the store, whose demo a pause may cover.
 */
export async function checkDemoCall(request: Request, call: { kind: DemoCallKind; code?: string; demo?: string }): Promise<DemoRefusal | null> {
  if (!demosEnabled()) return { status: 503, notice: NOTICES.off, paused: true };
  const demo = call.demo ?? (call.code ? call.code.split("-")[0].toLowerCase() : undefined);
  const redis = storeRedis();
  try {
    if (await pausedBySwitch(redis, demo)) return { status: 503, notice: NOTICES.paused, paused: true };
    /* Development without Redis has no counters to keep: the store itself is in memory. */
    if (!redis) return null;

    const visitor = await visitorOf(request);
    const over = async (kind: keyof typeof LIMITS, key: string): Promise<DemoRefusal | null> => {
      const [minute, day] = await Promise.all([limiter(redis, kind, "minute").limit(key), limiter(redis, kind, "day").limit(key)]);
      if (!minute.success) return { status: 429, notice: NOTICES.slow, paused: false };
      return day.success ? null : { status: 429, notice: NOTICES.daily, paused: false };
    };
    /* The address first, so calls past its ceiling never reach a store's own count; a code that cannot be one is held by the address alone. */
    const store = call.kind === "agent" ? normaliseCode(call.code) : null;
    const slowed = call.kind === "agent" ? ((await over("agentAddress", visitor)) ?? (store ? await over("agent", store) : null)) : await over(call.kind, visitor);
    if (slowed) return slowed;

    const today = dayKey();
    if (call.kind === "open" || call.kind === "start") {
      if (await redis.get(OPEN_PAUSE_KEY)) return { status: 503, notice: NOTICES.opening, paused: true };
      const opens = await redis.incr(`demos:day:${today}:opens`);
      if (opens === 1) await redis.expire(`demos:day:${today}:opens`, 60 * 60 * 48);
      if (opens > DAILY_OPEN_CAP * OPEN_STOP_FRACTION) return { status: 503, notice: NOTICES.opening, paused: true };
      const spike = await redis.incr(`demos:spike:${tenMinuteKey()}`);
      if (spike === 1) await redis.expire(`demos:spike:${tenMinuteKey()}`, 60 * 20);
      if (spike > SPIKE_OPENS) {
        await redis.set(OPEN_PAUSE_KEY, "spike", { ex: SPIKE_PAUSE_SECONDS });
        return { status: 503, notice: NOTICES.opening, paused: true };
      }
    }
    if (call.kind === "write" || call.kind === "agent") {
      const writes = await redis.incr(`demos:day:${today}:writes`);
      if (writes === 1) await redis.expire(`demos:day:${today}:writes`, 60 * 60 * 48);
      if (writes > DAILY_WRITE_CAP) return { status: 503, notice: NOTICES.today, paused: true };
    }
    return null;
  } catch (error) {
    console.error("[demos] guardrail check failed, refusing:", error);
    return { status: 503, notice: NOTICES.down, paused: true };
  }
}

/** The day's counts and the switch, for the by-hand status script. Counts only, never a store's contents. */
export async function demoStatus() {
  const redis = storeRedis();
  if (!redis) return { redis: false, enabled: demosEnabled(), paused: [...local.paused] };
  const today = dayKey();
  const [paused, openPaused, opens, writes] = await Promise.all([
    redis.get<string>(PAUSE_KEY),
    redis.get<string>(OPEN_PAUSE_KEY),
    redis.get<number>(`demos:day:${today}:opens`),
    redis.get<number>(`demos:day:${today}:writes`),
  ]);
  return { redis: true, enabled: demosEnabled(), paused: paused ?? null, openingPaused: openPaused ?? null, today: { opens: opens ?? 0, writes: writes ?? 0, openCap: DAILY_OPEN_CAP, writeCap: DAILY_WRITE_CAP } };
}
