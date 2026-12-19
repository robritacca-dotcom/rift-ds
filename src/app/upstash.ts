/**
 * An app's store over Upstash Redis (the optional peer `@upstash/redis`): what
 * `createMemoryStore` is, kept between restarts and shared by every server.
 */

import { Redis } from '@upstash/redis';
import type { AppStore } from './store';

export interface UpstashStoreOptions {
  /** The database's REST URL. */
  url: string;
  /** Its REST token. */
  token: string;
  /** What every key starts with, so one database can hold several apps. "app" when left out. */
  prefix?: string;
}

/** The store, or an error that names what is missing. */
export function createUpstashStore({ url, token, prefix = 'app' }: UpstashStoreOptions): AppStore {
  if (!url || !token) throw new Error('createUpstashStore needs the database URL and token.');
  /* Values are written and read as JSON here, so what comes back is exactly what went in. */
  const redis = new Redis({ url, token, automaticDeserialization: false });
  const at = (key: string) => `${prefix}:${key}`;
  const parse = (value: unknown): unknown => (typeof value === 'string' ? JSON.parse(value) : null);
  return {
    get: async (keys) => (keys.length ? (await redis.mget<unknown[]>(...keys.map(at))).map(parse) : []),
    set: async (key, value, { ttlSeconds, ifAbsent } = {}) => {
      const text = JSON.stringify(value);
      /* SET with NX is one step in Redis, which is the store's one promise. */
      const options = ttlSeconds ? (ifAbsent ? { ex: ttlSeconds, nx: true as const } : { ex: ttlSeconds }) : ifAbsent ? { nx: true as const } : undefined;
      return (await redis.set(at(key), text, options)) !== null;
    },
    remove: async (key) => {
      await redis.del(at(key));
    },
    push: async (key, value, max) => {
      await redis.pipeline().lpush(at(key), JSON.stringify(value)).ltrim(at(key), 0, max - 1).exec();
    },
    range: async (key, count) => (count > 0 ? (await redis.lrange(at(key), 0, count - 1)).map(parse) : []),
  };
}
