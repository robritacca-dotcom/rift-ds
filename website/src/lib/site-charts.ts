import { componentCategoryMetadata, componentMetadata } from "rift-ds/components/registry";
import { TOKEN_COUNTS } from "rift-ds/tokens/registry";
import { predecessorReleases, releases } from "@/data/release-log";

/**
 * Charts of the system's own published data, drawn as the `rift-chart`
 * card in the chat home's conversation, inside its reports, and on its
 * board. Every series reads a
 * registry or the release log, the same generated, already-published data
 * the corpus and the MCP tools read, so a chart can be shown to any visitor
 * and holds no one's words but the owner's. Nothing here calls a model or
 * the network.
 *
 * Pure data, so the board can import it in the browser. The chat reaches
 * them through its make_chart tool (api/chat/route.ts), which answers with
 * the series as text for the model and the chart as a card for the visitor,
 * and through make_report's sections; the chat home draws the same series
 * on its board, so a tile and the chart it asks for agree.
 */

/** The card kind a chart travels as; the chat home registers a renderer for it. */
export const SITE_CHART_KIND = "rift-chart";

/**
 * The pages whose chat draws the chart card and seats the artifact panel
 * for a report. Elsewhere (the docked site chat) make_chart hands the model
 * the numbers to tell in words and make_report draws nothing.
 */
export const CHART_PAGES: readonly string[] = ["/templates/chat-home"];

/** The series the chat can draw. */
export const SITE_CHART_SERIES = [
  "releases_by_month",
  "releases_over_time",
  "components_by_category",
  "tokens_by_category",
] as const;

export type SiteChartSeries = (typeof SITE_CHART_SERIES)[number];

export interface SiteChartPoint {
  label: string;
  value: number;
}

/** A month's point, with the month it stands for (YYYY-MM), so another monthly series can be laid beside it. */
export interface SiteMonthPoint extends SiteChartPoint {
  month: string;
}

/** What a `rift-chart` card carries in its `data`. */
export interface SiteChart {
  series: SiteChartSeries;
  /** A bar per point, or a filled line through them. */
  type: "bar" | "area";
  title: string;
  /** What the chart counts, for the tooltip and the screen reader's table. */
  dataLabel: string;
  /** Where the numbers come from, under the chart. */
  source: string;
  points: SiteChartPoint[];
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/* Every published version, under either package name, by the month it
   went out, oldest first, with the empty months between kept so the axis
   is time. */
export function releasesByMonth(): SiteMonthPoint[] {
  const dates = [...releases, ...predecessorReleases].map((entry) => entry.date).sort();
  if (dates.length === 0) return [];
  const counts = new Map<string, number>();
  for (const date of dates) counts.set(date.slice(0, 7), (counts.get(date.slice(0, 7)) ?? 0) + 1);
  const [firstYear, firstMonth] = dates[0].split("-").map(Number);
  const [lastYear, lastMonth] = dates[dates.length - 1].split("-").map(Number);
  const spansYears = firstYear !== lastYear;
  const points: SiteMonthPoint[] = [];
  for (let year = firstYear, month = firstMonth; year < lastYear || (year === lastYear && month <= lastMonth); ) {
    const key = `${year}-${String(month).padStart(2, "0")}`;
    const name = MONTHS[month - 1];
    points.push({ month: key, label: spansYears ? `${name} ${String(year).slice(2)}` : name, value: counts.get(key) ?? 0 });
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return points;
}

export function siteChart(series: SiteChartSeries): SiteChart {
  switch (series) {
    case "releases_by_month":
      return {
        series,
        type: "bar",
        title: "Releases by month",
        dataLabel: "Releases",
        source: "Every published npm version, under both package names, from the release log",
        points: releasesByMonth().map(({ label, value }) => ({ label, value })),
      };
    case "releases_over_time": {
      let total = 0;
      return {
        series,
        type: "area",
        title: "Releases over time",
        dataLabel: "Versions published",
        source: "Running total of published npm versions, under both package names, from the release log",
        points: releasesByMonth().map((point) => ({ label: point.label, value: (total += point.value) })),
      };
    }
    case "components_by_category":
      return {
        series,
        type: "bar",
        title: "Components by category",
        dataLabel: "Components",
        source: "The component registry",
        points: componentCategoryMetadata
          .map((category) => ({
            label: category.label,
            value: componentMetadata.filter((component) => component.category === category.id).length,
          }))
          .filter((point) => point.value > 0)
          .sort((a, b) => b.value - a.value),
      };
    case "tokens_by_category":
      return {
        series,
        type: "bar",
        title: "Tokens by category",
        dataLabel: "Tokens",
        source: "The semantic token registry",
        points: Object.entries(TOKEN_COUNTS)
          .map(([label, value]) => ({ label: label[0].toUpperCase() + label.slice(1), value }))
          .sort((a, b) => b.value - a.value),
      };
  }
}

export const isSiteChartSeries = (value: unknown): value is SiteChartSeries =>
  typeof value === "string" && (SITE_CHART_SERIES as readonly string[]).includes(value);

/** The series as plain text, for the model to read and talk about: `drawn` says whether the visitor sees it as a chart. */
export function siteChartText(chart: SiteChart, drawn: boolean): string {
  const numbers = `The numbers: ${chart.points.map((point) => `${point.label} ${point.value}`).join(", ")}.`;
  return drawn
    ? [
        `Drew "${chart.title}" for the visitor as a chart in the conversation (${chart.source}).`,
        numbers,
        "Say in a sentence or two what it shows; do not repeat every number.",
      ].join(" ")
    : [
        `"${chart.title}" (${chart.source}). This chat cannot show a chart on this page, so nothing was drawn: answer in words, with the few numbers that matter.`,
        numbers,
      ].join(" ");
}
