/**
 * What every demo's server side shares, whichever app it is served on: the
 * refusal a demo tool answers with, the shape of a code an agent joins by, and
 * the Redis client the guardrails count with.
 *
 * A code names one visitor's demo (SHOP-KX7Q2A, and the Family and Hospital
 * demos' own). The data is fictional, so the code stands in for a sign-in.
 * Each demo keeps its records through the framework's store
 * (lib/demos/app-store.ts) and hands out its codes through the framework's
 * pairing (lib/demos/app-bridge.ts); nothing is kept here.
 */

import { Redis } from "@upstash/redis";

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 6;

/** Why a demo call was refused, in words a person or an agent can act on. */
export class DemoStoreError extends Error {
  constructor(
    message: string,
    readonly status: number = 400,
  ) {
    super(message);
  }
}

/** The Redis client the guardrails count with, when there is one. */
export function storeRedis(): Redis | null {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  return url && token ? new Redis({ url, token }) : null;
}

const CODE_SHAPE = new RegExp(`^([A-Z]{2,12})-([${CODE_ALPHABET}]{${CODE_LENGTH}})$`);

/** A code as typed, made canonical (`shop-kx7q2a` → `SHOP-KX7Q2A`), or null when it cannot be one. */
export function normaliseCode(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const code = value.trim().toUpperCase();
  return CODE_SHAPE.test(code) ? code : null;
}
