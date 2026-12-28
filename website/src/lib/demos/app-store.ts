/**
 * Where a demo built on rift-ds/app keeps what a visitor changed and what the
 * app remembers of them (their permissions, their log, their agents' keys).
 * On the live site that is Redis, since a serverless function keeps no memory
 * from one request to the next, under the demo's own prefix, every key ending
 * a day after its last use. In development with no Redis it is the process's
 * own memory.
 */
import { Redis } from "@upstash/redis";
import { createMemoryStore, type AppStore } from "rift-ds/app/server";

/** How long a visitor's records are kept after their last use. */
export const DAY = 60 * 60 * 24;

/** The Redis store: the app's five operations, each key ending a day after it was last written. */
function redisStore(url: string, token: string, prefix: string): AppStore {
  /* Values are written and read as JSON here, so what comes back is exactly what went in. */
  const redis = new Redis({ url, token, automaticDeserialization: false });
  const at = (key: string) => `${prefix}:${key}`;
  const parse = (value: unknown): unknown => (typeof value === "string" ? JSON.parse(value) : null);
  return {
    get: async (keys) => (keys.length ? (await redis.mget<unknown[]>(...keys.map(at))).map(parse) : []),
    set: async (key, value, { ttlSeconds, ifAbsent } = {}) => (await redis.set(at(key), JSON.stringify(value), ifAbsent ? { ex: Math.min(ttlSeconds ?? DAY, DAY), nx: true as const } : { ex: Math.min(ttlSeconds ?? DAY, DAY) })) !== null,
    remove: async (key) => {
      await redis.del(at(key));
    },
    push: async (key, value, max) => {
      await redis.pipeline().lpush(at(key), JSON.stringify(value)).ltrim(at(key), 0, max - 1).expire(at(key), DAY).exec();
    },
    range: async (key, count) => (count > 0 ? (await redis.lrange(at(key), 0, count - 1)).map(parse) : []),
  };
}

/** A demo's store for this deployment: Redis under `prefix` where it is configured, else memory kept under `keep` (or a memory of its own, for a test). */
export function demoAppStore(prefix: string, keep?: string): AppStore {
  const [url, token] = [process.env.KV_REST_API_URL, process.env.KV_REST_API_TOKEN];
  return keep && url && token ? redisStore(url, token, prefix) : createMemoryStore(keep ? { keep } : {});
}
