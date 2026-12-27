/**
 * A demo is a first-class consumer of rift-ds/app: what its assistant can do
 * comes from the framework, never from a tool written in the demo's own
 * route. The Shop was built before the framework and still carries its own;
 * each is listed in data/demos/assistant-parity.json as owed to the framework
 * or the Shop's alone, and the list only shrinks. A new tool in a demo's route
 * fails here until it is in the framework or named as that demo's alone.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";
import parity from "@/data/demos/assistant-parity.json";

const root = resolve(__dirname, "../../../..");
const toolsIn = (route: string) => [...new Set([...readFileSync(resolve(root, route), "utf8").matchAll(/^\s*name: "([a-z_]+)",?$/gm)].map((match) => match[1]))].sort();

describe("a demo's assistant is the framework's", () => {
  const demos = Object.entries(parity).filter((entry): entry is [string, { route: string; tools: Record<string, { owed: boolean; why: string }> }] => typeof entry[1] === "object");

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
    /* The ceiling: lower it in the change that moves a tool into the framework. It never goes up. */
    expect(Object.keys(parity.shop.tools).length).toBeLessThanOrEqual(17);
  });
});
