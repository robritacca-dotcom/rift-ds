---
name: new-demo-chart
description: Add a kind of chart Rift AI and a connected agent can draw on the fly from a demo's records, or teach a table's charts a rule of its own, written once so the tool, the prompt, the card, the agent's query and the tests all follow. Use when asked to add a chart type to the chat, make a table chartable, or change how a drawn chart counts something.
icon: insert_chart
displayDescription: "Adds a kind of chart the demo's assistant can draw from a question. One row says what it is for and what it needs, one entry draws it with a library chart, and the tool, the agent's version and the tests follow. A new table is chartable with no work at all."
invoke: ["let Rift AI draw a [X] chart","chart the [X] table in chat","new demo chart"]
category: build
metadata:
  internal: true
---

# new-demo-chart

**The engine is the framework's** (`src/app/chart.ts`, published as `rift-ds/app/chart`), so a kind added here reaches every app on `rift-ds/app`; the Shop's table rules and its agent's `demo_query` copy are the Shop's own.

**Read `agent-ready.md` first, every time.** It holds the rules every part of a demo keeps, and its last section, In this repository, says which plan to read next and what checks each rule. If the master plan freezes this kind of change, stop and say so before writing anything.

A chart in chat is planned, never typed: the assistant asks for measures, a group and rows, and `planChart` (`src/app/chart.ts`) works out every figure from the table the reader sees. The model cannot supply a value, so a chart cannot show one the records do not hold. Keep it that way: a kind that needs the model to write data does not belong here.

## A new table

Nothing to do. A row of `website/src/lib/demos/tables.ts` is chartable by its own columns the day it lands, and `website/src/lib/demos/chart.test.ts` draws one of it. Give the row a `chart` only when its page has a rule its charts must keep:

- `leaveOut`: the rows its money never counts (cancelled orders, drafts), by which measures, and the words the chart says it in. Use the page's own rule, so a chart and the page's figures agree.
  `included` is what is said of a count that does hold them.
- `rates`: which rows have an answer for a yes or no column (only a finished order is on time or late), so its rate is a share of those alone.
- `stages`: the stages of its status column in order, and which stage any other status had reached. A funnel needs it.

## A new kind

1. **The library has the chart.** Draw it with a component from `rift-ds`. If none fits, extend or add one in the library first (`new-component`), with a story: the chat never draws a chart of its own.
2. **The row.** In `CHART_KINDS`, add the kind: `use` (what it shows best, written for a model), `group`, `measures`, `split` and `whole` if they apply, `most` and, if it needs one, `least`. If it groups or refuses in a way no other kind does, add that to `planChart`, with an error that says what to ask instead.
3. **The drawing.** In `src/chat/AppChartDrawing.tsx`, add its entry to `DRAWN` as `(spec, bare)`, spreading `head(spec, bare)` so the chart draws alone when the card's header says its title. Give it a header icon in `KIND_ICON` in `src/chat/charts.tsx` (the name written whole, for the site's icon cut) and an ask in `ASKS` in `website/src/app/labs/chat-map/charts.ts`; the types fail the build until all three exist. Pass the spec's formats, and no colours: the system's series colours are the defaults.
4. **The example.** In `chart.test.ts`, add its ask to `EXAMPLES`; the type asks for that too.

## A new option on the ask

A way of counting or grouping that every kind may use, as `running`, `over` and the `weekday` interval are.

1. **The engine.** In `src/app/chart.ts`: the field on `ChartAsk` or `ChartMeasure`, its property in the tool's schema, its key in `CHART_ASK_KEYS` when it is a top-level one, and its rule in `planChart`, with an error that says what to ask instead. Add a line to the prompt only if the model must be told when to use it.
2. **The agent's copy.** The same field in the `chart` object of `demo_query` in `website/src/app/api/mcp/route.ts`. It is written by hand, so an option added only to the engine reaches Rift AI and not an agent.
3. **The checks.** A case in `website/src/lib/demos/chart.test.ts` and one in `evals/demos/cases.mjs`.

## What follows with no edit

Rift AI's `draw_chart` in the Shop (and the framework's own `draw_chart`, which every app on `rift-ds/app` gets over any kind of record, from the same engine), with its description, schema and prompt; an agent's `demo_query` `chart`, over the same plan; the card with its way to the rows it counts; the subtitle, which the plan writes so the period and the rows left out are always said.

If a new kind needs an edit to a route, a tool or the prompt, stop: that is a gap in the plumbing, fixed in the engine first.

## Check

- `npx vitest run --project site website/src/lib/demos/chart.test.ts` and the website's type-check.
- Ask Rift AI for it in words against the dev server, once, on Haiku. Look at it in the docked chat and on a phone, in light and dark: nothing clipped, every group named or named in its tooltip.
- Ask for it where it cannot work (a donut of an average): the reply draws the nearest kind that can and says why.
- The chart cases of `npm run eval:demos` before a ship.
