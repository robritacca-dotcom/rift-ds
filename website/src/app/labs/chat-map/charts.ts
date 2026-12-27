/**
 * One chart of every kind the chat can draw, for the chat map: planned on the
 * server by the engine the assistants use (rift-ds/app/chart, through the
 * demo's own orders table), so each is what draw_chart would hand the chat
 * for the words beside it. No figure here is written by hand.
 */
import { modelTable } from "@/lib/model-tables";
import { CHART_KINDS, CHART_KIND_IDS, type ChartAsk, type ChartKind, type ChartSpec } from "@/lib/demos/engine/chart";

const year = { column: "placedOn", operator: "between", value: ["2025-11-01", "2026-10-31"] } as never;
const october = { column: "placedOn", operator: "between", value: ["2026-10-01", "2026-10-31"] } as never;
const revenue = { metric: "sum", column: "netRevenue" };
const count = { metric: "count", column: null };
const margin = { metric: "margin_rate", column: null };

/* What a person says, and the ask the model makes of it. */
const ASKS: Record<ChartKind, { said: string; ask: Partial<ChartAsk> }> = {
  line: { said: "“Chart revenue by month this year”", ask: { group_by: "placedOn", interval: "month", filters: [year] } },
  area: { said: "“Revenue over the year, by channel”", ask: { group_by: "placedOn", interval: "month", split_by: "channel", filters: [year] } },
  bar: { said: "“Who are the top customers?”", ask: { group_by: "customer", filters: [year] } },
  "stacked-bar": { said: "“Revenue by region, split by segment”", ask: { group_by: "region", split_by: "segment", filters: [year] } },
  combo: { said: "“Revenue and margin by category”", ask: { measures: [revenue, margin], group_by: "category", filters: [year] } },
  donut: { said: "“What share of revenue is each segment?”", ask: { group_by: "segment", filters: [year] } },
  radial: { said: "“On-time rate by segment”", ask: { measures: [{ metric: "rate", column: "onTime" }], group_by: "segment", filters: [year] } },
  treemap: { said: "“Which products make up revenue?”", ask: { group_by: "product", filters: [year] } },
  radar: { said: "“Compare margin across regions by segment”", ask: { measures: [margin], group_by: "region", split_by: "segment", filters: [year] } },
  scatter: { said: "“Do bigger customers have better margins?”", ask: { measures: [revenue, margin], group_by: "customer", split_by: "segment", filters: [year] } },
  funnel: { said: "“How far did October’s orders get?”", ask: { measures: [count], group_by: "status", filters: [october] } },
  calendar: { said: "“Show orders day by day”", ask: { measures: [count], group_by: "placedOn" } },
  gauge: { said: "“What share of October’s orders were on time?”", ask: { measures: [{ metric: "rate", column: "onTime" }], filters: [october] } },
};

export interface MapChart {
  kind: ChartKind;
  /** What the kind is for, in the engine's own words to the model. */
  use: string;
  said: string;
  spec: ChartSpec;
}

/** Every kind, planned over the demo's orders. A kind the engine would not draw for its ask is left out. */
export function mapCharts(): MapChart[] {
  const table = modelTable("orders");
  return CHART_KIND_IDS.flatMap((kind) => {
    const { said, ask } = ASKS[kind];
    const plan = table.tools.chart("orders", { measures: [revenue], kind, ...ask });
    return "error" in plan ? [] : [{ kind, use: CHART_KINDS[kind].use, said, spec: plan.spec }];
  });
}
