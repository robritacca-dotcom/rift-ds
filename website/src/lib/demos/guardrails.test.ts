import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/*
 * Who a demo call is counted against (guardrails.ts), over a stand-in for the
 * rate limiter that counts per key and never forgets. Everyone on claude.ai can
 * arrive from one address, so an agent's calls count on the store it names, with
 * the address a looser ceiling over them.
 */

const counts = new Map<string, number>();
const switches = new Map<string, string>();
vi.mock("@upstash/ratelimit", () => ({
  Ratelimit: class {
    static slidingWindow = (tokens: number) => tokens;
    constructor(private readonly config: { prefix: string; limiter: number }) {}
    async limit(key: string) {
      const name = `${this.config.prefix}:${key}`;
      counts.set(name, (counts.get(name) ?? 0) + 1);
      return { success: counts.get(name)! <= this.config.limiter };
    }
  },
}));
vi.mock("./common", async (original) => ({
  ...(await original<typeof import("./common")>()),
  storeRedis: () => ({ get: async (key: string) => switches.get(key) ?? null, incr: async () => 1, expire: async () => 1, set: async () => "OK" }),
}));

import { NOTICES, PAUSE_KEY, checkDemoCall, type DemoCallKind } from "./guardrails";

const from = (address: string) => new Request("https://example.test/api/mcp", { headers: { "x-forwarded-for": address } });
const calls = async (times: number, address: string, kind: DemoCallKind, code?: string) => {
  let through = 0;
  for (let i = 0; i < times; i += 1) if (!(await checkDemoCall(from(address), { kind, code }))) through += 1;
  return through;
};

beforeEach(() => vi.stubEnv("DEMOS_ENABLED", "true"));
afterEach(() => {
  counts.clear();
  switches.clear();
  vi.unstubAllEnvs();
});

describe("an agent's limits", () => {
  it("count on the store, so a busy one never slows another at the same address", async () => {
    expect(await calls(100, "1.1.1.1", "agent", "RIFT-AAAAAA")).toBe(40);
    expect(await calls(10, "1.1.1.1", "agent", "RIFT-BBBBBB")).toBe(10);
  });

  it("follow the store to another address, however its code is typed", async () => {
    await calls(40, "1.1.1.1", "agent", "RIFT-AAAAAA");
    expect(await calls(5, "2.2.2.2", "agent", " rift-aaaaaa ")).toBe(0);
  });

  it("still stop one address across many stores, or with codes that are not one", async () => {
    let total = 0;
    for (const letter of "ABCDEFGHJKMN") total += await calls(40, "1.1.1.1", "agent", `RIFT-${letter.repeat(6)}`);
    expect(total).toBe(400);
    expect(await calls(500, "3.3.3.3", "agent", "not a code")).toBe(400);
  });

  it("let more people start a demo through an agent than one visitor may open on the page", async () => {
    expect(await calls(30, "1.1.1.1", "start")).toBe(20);
    expect(await calls(30, "1.1.1.1", "open")).toBe(3);
  });
});

describe("a pause", () => {
  it("refuses every kind of call in words that promise no time", async () => {
    switches.set(PAUSE_KEY, "rift");
    for (const kind of ["poll", "write", "report", "agent"] as const) {
      expect(await checkDemoCall(from("1.1.1.1"), { kind, code: "RIFT-AAAAAA" })).toEqual({ status: 503, notice: NOTICES.paused, paused: true });
    }
    expect(await checkDemoCall(from("1.1.1.1"), { kind: "agent", code: "OTHER-AAAAAA" })).toBeNull();
    expect(NOTICES.paused).not.toMatch(/midnight|today/);
  });
});
