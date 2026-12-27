'use client';

/**
 * A chart the assistant drew, as the library's own charts draw it: the spec
 * (src/app/chart.ts) holds every number, label and format, and this hands them
 * to the chart of its kind, in the system's series colours. DRAWN has a
 * drawing for every kind and the type requires it, so a kind added to
 * CHART_KINDS does not compile until it is drawn here. Loaded when a reply
 * first carries a chart, since it brings every chart; published through
 * rift-ds/chat/charts, which needs the optional recharts peer.
 */
import { memo, useMemo, type ReactElement } from "react";
import { AreaChart } from '../components/Chart/AreaChart';
import { BarChart } from '../components/Chart/BarChart';
import { ComboChart } from '../components/Chart/ComboChart';
import { LineChart } from '../components/Chart/LineChart';
import { PieChart } from '../components/Chart/PieChart';
import { RadarChart } from '../components/Chart/RadarChart';
import { RadialChart } from '../components/Chart/RadialChart';
import { ScatterChart } from '../components/Chart/ScatterChart';
import { StackedBarChart } from '../components/Chart/StackedBarChart';
import { Treemap } from '../components/Chart/Treemap';
import { ContributionGraph, type ContributionDay } from '../components/ContributionGraph/ContributionGraph';
import { FunnelChart } from '../components/FunnelChart/FunnelChart';
import { Gauge } from '../components/Gauge/Gauge';
import { chartValue, type ChartFormat, type ChartKind, type ChartSpec } from '../app/chart';

/** The height the playground draws its charts at. */
export const CHART_HEIGHT = 240;
/** A sideways bar's row, and what its axis takes. */
const ROW = 28;
const AXIS = 32;
/** A name longer than this, or more groups than this, reads better beside its bar than under it. */
const SHORT_NAME = 9;
const FEW_BARS = 7;
const LEVELS = 4;

type Drawing = (spec: ChartSpec) => ReactElement;

const full = (format: ChartFormat) => (value: number) => chartValue(value, format);
const short = (format: ChartFormat) => (value: number) => chartValue(value, format, true);
const head = ({ title, subtitle }: ChartSpec) => ({ title, subtitle, height: CHART_HEIGHT });
const values = ({ series }: ChartSpec) => ({ yAxisFormatter: short(series[0].format), valueFormatter: full(series[0].format) });
const lines = ({ series }: ChartSpec) => series.map(({ key, label, dashed }) => ({ dataKey: key, label, ...(dashed ? { strokeDasharray: "5 4" } : {}) }));
const slices = ({ data }: ChartSpec) => data.map((row) => ({ name: String(row.label), value: Number(row.s0) }));

/* Bars of long or many names lie on their side, a row each; bars in order of time or size of number always stand. */
const lie = (spec: ChartSpec) =>
  spec.ranked && (spec.data.length > FEW_BARS || spec.data.some((row) => String(row.label).length > SHORT_NAME))
    ? { orientation: "horizontal" as const, height: Math.max(CHART_HEIGHT, spec.data.length * ROW + AXIS) }
    : {};

const DRAWN: Record<ChartKind, Drawing> = {
  line: (spec) => <LineChart {...head(spec)} {...values(spec)} data={spec.data} xKey="label" series={lines(spec)} />,
  area: (spec) => <AreaChart {...head(spec)} {...values(spec)} data={spec.data} xKey="label" series={lines(spec)} stacked={spec.series.length > 1} />,
  bar: (spec) => <BarChart {...head(spec)} {...values(spec)} {...lie(spec)} data={spec.data} xKey="label" yKey="s0" dataLabel={spec.series[0].label} />,
  "stacked-bar": (spec) => <StackedBarChart {...head(spec)} {...values(spec)} {...lie(spec)} data={spec.data} xKey="label" series={lines(spec)} />,
  combo: (spec) => {
    const [bars, line] = spec.series;
    const apart = bars.format.style !== line.format.style;
    return <ComboChart {...head(spec)} {...values(spec)} data={spec.data} xKey="label" barKey={bars.key} barLabel={bars.label} lineKey={line.key} lineLabel={line.label} secondaryAxis={apart} secondaryAxisFormatter={short(line.format)} secondaryValueFormatter={full(line.format)} />;
  },
  donut: (spec) => <PieChart {...head(spec)} data={slices(spec)} innerRadius={52} outerRadius={84} valueFormatter={full(spec.series[0].format)} />,
  radial: (spec) => <RadialChart {...head(spec)} data={slices(spec)} innerRadius={28} outerRadius={76} maxValue={spec.series[0].format.style === "percent" ? 100 : undefined} valueFormatter={full(spec.series[0].format)} />,
  treemap: (spec) => <Treemap {...head(spec)} data={spec.data.map((row) => ({ name: String(row.label), size: Number(row.s0) }))} sizeLabel={spec.series[0].label} valueFormatter={full(spec.series[0].format)} />,
  radar: (spec) => <RadarChart {...head(spec)} data={spec.data} categoryKey="label" series={lines(spec)} valueFormatter={full(spec.series[0].format)} />,
  scatter: (spec) => {
    const [x, y] = spec.series;
    const clouds = new Map<string, ChartSpec["data"]>();
    for (const row of spec.data) clouds.set(String(row.split ?? spec.groupLabel), [...(clouds.get(String(row.split ?? spec.groupLabel)) ?? []), row]);
    return <ScatterChart {...head(spec)} datasets={[...clouds].map(([name, data]) => ({ name, data }))} nameKey="label" xKey={x.key} yKey={y.key} xLabel={x.label} yLabel={y.label} xAxisFormatter={short(x.format)} xValueFormatter={full(x.format)} yAxisFormatter={short(y.format)} valueFormatter={full(y.format)} />;
  },
  funnel: (spec) => <FunnelChart {...head(spec)} data={spec.data.map((row) => ({ label: String(row.label), value: Number(row.s0), displayValue: chartValue(Number(row.s0), spec.series[0].format) }))} />,
  calendar: (spec) => {
    const most = Math.max(...spec.data.map((row) => Number(row.s0)));
    const days: ContributionDay[] = spec.data.map((row) => ({ date: String(row.label), count: Number(row.s0), level: (Number(row.s0) > 0 ? Math.max(1, Math.ceil((Number(row.s0) / most) * LEVELS)) : 0) as ContributionDay["level"] }));
    const write = full(spec.series[0].format);
    return <ContributionGraph title={spec.title} subtitle={spec.subtitle} days={days} gridLabel={`${spec.title}. ${spec.subtitle}`} cellLabel={(count, date) => `${write(count)}, ${date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`} />;
  },
  gauge: (spec) => <Gauge title={spec.title} subtitle={spec.subtitle} value={Number(spec.data[0].s0)} label={spec.series[0].label} formatValue={full(spec.series[0].format)} />,
};

/** The drawing of a spec. Memoised on the spec, so words arriving under it never draw it again. */
function Drawing({ spec }: { spec: ChartSpec }) {
  return useMemo(() => DRAWN[spec.kind](spec), [spec]);
}

/** A chart spec, drawn. */
export const AppChartDrawing = memo(Drawing);
export default AppChartDrawing;
