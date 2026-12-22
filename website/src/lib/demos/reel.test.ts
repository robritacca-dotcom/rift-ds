/**
 * The home page's frame of the demo answers from saved replies
 * (components/HomeDemoFrame/replies.json), so what they say is held to the
 * ledger here: the chart is the one the engine draws, the words quote its
 * figures, and the orders they fulfil are still ones that can be, at the top
 * of the table the chart opens.
 */
import { describe, expect, it } from "vitest";
import saved from "@/components/HomeDemoFrame/replies.json";
import { ledgerRows } from "@/data/order-ledger";
import { modelTable } from "@/lib/model-tables";
import type { ChartAsk } from "./engine/chart";

type Line = { type: string; text?: string; card?: { kind: string; data: Record<string, unknown> } };
const replies = saved.replies as unknown as Line[][];
const words = (reply: Line[]) => reply.map((line) => line.text ?? "").join("");
const card = (reply: Line[]) => reply.find((line) => line.card)!.card!;

describe("the home page's saved replies", () => {
  it("draws the chart the engine draws", () => {
    const plan = modelTable("orders").tools.chart("orders", (saved as unknown as { chartAsk: ChartAsk }).chartAsk);
    if ("error" in plan) throw new Error(plan.error);
    const { spec } = card(replies[0]).data as { spec: typeof plan.spec };
    expect(spec).toEqual(JSON.parse(JSON.stringify(plan.spec)));
    const key = spec.series[0].key;
    const most = spec.data[0][key];
    const leaders = spec.data.filter((row) => row[key] === most).map((row) => row.label);
    expect(words(replies[0])).toContain(`${spec.rows.count} orders`);
    expect(words(replies[0])).toContain(`${leaders.join(" and ")} lead, with ${most} each`);
  });

  it("fulfils the first orders waiting to ship, at their worth", () => {
    const { ids } = card(replies[1]).data as { ids: string[] };
    const waiting = ledgerRows()
      .filter((row) => row.values.status === "Placed")
      .sort((a, b) => String(b.values.placedOn).localeCompare(String(a.values.placedOn)));
    expect(ids).toEqual(waiting.slice(0, ids.length).map((row) => row.id));
    const worth = waiting.slice(0, ids.length).reduce((sum, row) => sum + Number(row.values.netRevenue), 0);
    expect(words(replies[3])).toContain(`$${Math.round(worth).toLocaleString("en-US")}`);
  });
});
