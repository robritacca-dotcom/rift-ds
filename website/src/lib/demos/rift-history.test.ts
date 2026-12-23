/** The Rift demo's seeded year of changes: it agrees with the orders it speaks of, sits before today, and is never undoable. */

import { describe, expect, it } from "vitest";
import { ledgerRows } from "@/data/order-ledger";
import { catalogueRecord } from "./rift-catalogue";
import { HISTORY_AGENTS, historySummary, riftHistory } from "./rift-history";

const NOW = Date.parse("2026-12-23T15:00:00Z");
const DAY = 86_400_000;
const orders = new Map(ledgerRows().map((row) => [row.id, row.values]));

describe("the seeded year of changes", () => {
  const lines = riftHistory(NOW);

  it("says of each record only what the record itself shows", () => {
    for (const { entry, ids } of lines) {
      for (const id of ids) {
        const values = orders.get(id);
        if (!values) {
          /* Any other record is one the business has now, left as the change left it. */
          expect(catalogueRecord(id)?.listed).toBe(true);
          continue;
        }
        if (entry.undone || entry.undoes) expect(values.payment).toBe("Paid");
        else if (entry.action === "fulfil") expect(values.shippedOn).toBeTruthy();
        else if (entry.action === "cancel") expect(values.status).toBe("Cancelled");
        else expect(values.payment).toBe("Refunded");
      }
    }
  });

  it("lies within the year before today, newest first, under ids of its own", () => {
    const times = lines.map(({ entry }) => Date.parse(entry.at));
    expect(Math.max(...times)).toBeLessThan(Math.floor(NOW / DAY) * DAY);
    expect(Math.min(...times)).toBeGreaterThan(NOW - 366 * DAY);
    expect(times).toEqual([...times].sort((a, b) => b - a));
    expect(new Set(lines.map(({ entry }) => entry.id)).size).toBe(lines.length);
    expect(lines.length).toBeGreaterThan(120);
    expect(lines.length).toBeLessThan(200);
  });

  it("is all agents and Rift AI, each for a person, with no agent before it was connected, and nothing to undo", () => {
    expect(new Set(lines.map(({ entry }) => entry.source))).toEqual(new Set(["assistant", "agent"]));
    for (const { entry } of lines) {
      expect(entry.undoable).toBe(false);
      expect(entry.person).toBeTruthy();
      if (entry.source !== "agent") continue;
      const agent = HISTORY_AGENTS.find((row) => row.name === entry.client)!;
      const ago = (NOW - Date.parse(entry.at)) / DAY;
      expect(ago).toBeLessThan(agent.joined + 1);
      expect(ago).toBeGreaterThan((agent.left ?? 0) - 1);
    }
  });

  it("tells an assistant who made how many, and the latest", () => {
    const { made, latest } = historySummary(5, NOW);
    expect(latest).toHaveLength(5);
    expect(Object.values(made).reduce((all, count) => all + count, 0)).toBe(lines.filter(({ entry }) => !entry.undoes).length);
  });
});
