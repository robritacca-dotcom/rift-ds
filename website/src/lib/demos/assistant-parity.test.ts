/**
 * A demo is a first-class consumer of rift-ds/app: what its assistant can do
 * comes from the framework, never from a tool written in the demo's own
 * route. The Shop was built before the framework; what its chat still writes
 * itself is listed in data/demos/assistant-parity.json as owed to the framework
 * or the Shop's alone, and the list only shrinks. A new tool in a demo's route
 * fails here until it is in the framework or named as that demo's alone.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";
import parity from "@/data/demos/assistant-parity.json";

const root = resolve(__dirname, "../../../..");
const namesIn = (file: string) => [...readFileSync(resolve(root, file), "utf8").matchAll(/^\s*name: "([a-z_]+)",?$/gm)].map((match) => match[1]);
/* A route's tools, with the ones it takes from a module beside it: the Shop's own are written in lib/demos/shop/chat.ts and passed in whole, so reading the route alone would miss them. */
const BESIDE: Readonly<Record<string, readonly string[]>> = { "website/src/app/api/merchant-chat/route.ts": ["website/src/lib/demos/shop/chat.ts"] };
const toolsIn = (route: string) => [...new Set([route, ...(BESIDE[route] ?? [])].flatMap(namesIn))].sort();

describe("a demo's assistant is the framework's", () => {
  const demos = Object.entries(parity).filter((entry): entry is [string, { route: string; tools: Record<string, { owed: boolean; why: string }> }] => typeof entry[1] === "object" && "tools" in entry[1]);

  test("every demo's chat route is listed, so none goes unheld", () => {
    const api = resolve(root, "website/src/app/api");
    const routes = [
      ...(existsSync(resolve(api, "merchant-chat/route.ts")) ? ["website/src/app/api/merchant-chat/route.ts"] : []),
      ...readdirSync(resolve(api, "demos"), { withFileTypes: true }).filter((entry) => entry.isDirectory() && existsSync(resolve(api, "demos", entry.name, "chat/route.ts"))).map((entry) => `website/src/app/api/demos/${entry.name}/chat/route.ts`),
    ];
    expect(demos.map(([, demo]) => demo.route).sort()).toEqual(routes.sort());
  });

  test("each route's hand-written tools are exactly the ones listed, each owed to the framework or said to be that demo's alone", () => {
    for (const [name, demo] of demos) {
      expect(toolsIn(demo.route), name).toEqual(Object.keys(demo.tools).sort());
      for (const [tool, row] of Object.entries(demo.tools)) expect(row.why.length, `${name}.${tool}`).toBeGreaterThan(10);
    }
  });

  test("the Family demo's route writes no tool of its own, and the Shop's list has not grown", () => {
    expect(Object.keys(parity.family.tools)).toEqual([]);
    expect(readFileSync(resolve(root, parity.family.route), "utf8")).toMatch(/app: familyServer/);
    /* The Shop's chat is the engine's too, given its server (2026-12-28): what is left is its own business. */
    expect(readFileSync(resolve(root, parity.shop.route), "utf8")).toMatch(/app: shopServer/);
    /* The ceiling: lower it in the change that moves a tool into the framework. It never goes up (it read 17 until the Shop's chat took the engine's tools, and 15 before two written outside the route were found and counted). */
    expect(Object.keys(parity.shop.tools).length).toBeLessThanOrEqual(6);
  });

  /* The same rule for what a chat draws: a card kind a demo renders itself is listed, owed to the engine's own card or that demo's alone. */
  test("the Shop's hand-drawn cards are exactly the ones listed, and the list has not grown", () => {
    const source = readFileSync(resolve(root, "website/src/components/demos/orders/MerchantChat.tsx"), "utf8");
    const block = source.slice(source.indexOf("const RENDERERS: ChatRenderers = {"), source.indexOf("\n};", source.indexOf("const RENDERERS: ChatRenderers = {")));
    const kinds = [...block.matchAll(/^  "?([a-z-]+)"?: \(data/gm)].map((match) => match[1]).sort();
    expect(kinds).toEqual(Object.keys(parity.shop.cards).sort());
    /* The ceiling: lower it in the change that hands a card to the engine. It never goes up. */
    expect(kinds.length).toBeLessThanOrEqual(2);
  });

  /* Every chat is on the engine's rails: its reach over the screen comes from `app` or `screen`, so a tool or a card the engine gains reaches it with nothing to wire. */
  test("every chat route takes the engine's app or screen, or is listed with its reason", () => {
    const api = resolve(root, "website/src/app/api");
    const found: string[] = [];
    const walk = (folder: string) => {
      for (const entry of readdirSync(folder, { withFileTypes: true })) {
        const path = resolve(folder, entry.name);
        if (entry.isDirectory()) {
          /* A gitignored local lab is nobody's consumer. */
          if (entry.name !== "local") walk(path);
        } else if (entry.name === "route.ts" && /\bcreateChatHandler\(/.test(readFileSync(path, "utf8"))) found.push(path.slice(root.length + 1).replaceAll("\\", "/")); /* forward slashes, whatever the machine writes */
      }
    };
    walk(api);
    const listed = Object.entries(parity.routes).filter((entry): entry is [string, { owed: boolean; why: string }] => typeof entry[1] === "object");
    const off = found.filter((route) => !/^\s*(app|screen): /m.test(readFileSync(resolve(root, route), "utf8"))).sort();
    expect(off).toEqual(listed.map(([route]) => route).sort());
    for (const [route, row] of listed) expect(row.why.length, route).toBeGreaterThan(10);
    /* The ceiling: lower it in the change that puts a route on the engine. It never goes up. */
    expect(listed.length).toBeLessThanOrEqual(1);
  });
});
