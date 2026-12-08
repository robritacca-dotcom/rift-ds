import { COMPONENT_COUNT, componentCategoryMetadata, componentMetadata } from "rift-ds/components/registry";
import { TOKEN_COUNT } from "rift-ds/tokens/registry";
import { BLOCK_COUNT } from "@/data/blocks";
import { RELEASE_COUNT, latestRelease } from "@/data/release-log";
import { SKILL_COUNT } from "@/data/skills-registry";
import { THEME_TILES } from "@/lib/theme/theme-tiles.generated";
import { SITE_CHART_SERIES, isSiteChartSeries, siteChart, type SiteChart } from "@/lib/site-charts";

/**
 * A report the chat writes about the system, drawn as the `rift-report`
 * artifact in the chat home's artifact panel. The model writes the words
 * (the title, the summary, each section's heading and paragraphs) and picks
 * the pieces; every number, chart and component list is resolved here from
 * the registries and the release log, so a report can say anything in its
 * prose but can only show what the published data holds.
 *
 * The chat reaches it through the make_report tool (api/chat/route.ts),
 * which checks the input with `buildSiteReport` and sends the result as an
 * artifact; pure data, so the renderer can share the types in the browser.
 */

/** The kind a report artifact travels as; the chat home registers a renderer for it. */
export const SITE_REPORT_KIND = "rift-report";

/** The headline numbers a section can show, each read from its registry. */
export const SITE_STATS = ["components", "tokens", "themes", "releases", "skills", "blocks"] as const;
export type SiteStatId = (typeof SITE_STATS)[number];

const STAT_VALUES: Record<SiteStatId, () => { value: number; label: string }> = {
  components: () => ({ value: COMPONENT_COUNT, label: "Components" }),
  tokens: () => ({ value: TOKEN_COUNT, label: "Semantic tokens" }),
  themes: () => ({ value: THEME_TILES.light.length, label: "Themes" }),
  releases: () => ({ value: RELEASE_COUNT, label: latestRelease ? `Releases, latest ${latestRelease.version}` : "Releases" }),
  skills: () => ({ value: SKILL_COUNT, label: "Agent skills" }),
  blocks: () => ({ value: BLOCK_COUNT, label: "Blocks" }),
};

export interface SiteReportComponent {
  label: string;
  slug: string;
  description: string;
}

export interface SiteReportSection {
  heading: string;
  /** Paragraphs, in the model's words. */
  paragraphs: string[];
  stats?: { value: number; label: string }[];
  chart?: SiteChart;
  components?: { category: string; items: SiteReportComponent[] };
}

/** What a `rift-report` artifact carries in its `data`. */
export interface SiteReport {
  title: string;
  summary: string;
  sections: SiteReportSection[];
}

export const REPORT_LIMITS = { title: 80, summary: 600, heading: 60, body: 1200, sections: 8, stats: 4, components: 12 } as const;

const CATEGORY_IDS = componentCategoryMetadata.map((category) => category.id);
export const SITE_REPORT_CATEGORIES: readonly string[] = CATEGORY_IDS;

const text = (value: unknown, max: number): string | null => {
  if (typeof value !== "string") return null;
  const trimmed = value.replace(/\s+\n/g, "\n").trim();
  return trimmed ? trimmed.slice(0, max) : null;
};

/* The model's paragraphs: split on blank lines, any markdown markers it
   slipped in dropped, since the report draws its own headings and lists. */
const paragraphsOf = (body: string | null): string[] =>
  body
    ? body
        .split(/\n\s*\n/)
        .map((paragraph) => paragraph.replace(/^#+\s*|\*\*/g, "").replace(/\s*\n\s*/g, " ").trim())
        .filter(Boolean)
    : [];

/** Checks the model's input and resolves its pieces. Returns an error the model can fix, never throws. */
export function buildSiteReport(input: Record<string, unknown>): { report: SiteReport } | { error: string } {
  const title = text(input.title, REPORT_LIMITS.title);
  const summary = text(input.summary, REPORT_LIMITS.summary);
  if (!title || !summary) return { error: "a report needs a title and a summary" };
  if (!Array.isArray(input.sections) || input.sections.length === 0) return { error: "a report needs at least one section" };

  const sections: SiteReportSection[] = [];
  for (const raw of input.sections.slice(0, REPORT_LIMITS.sections)) {
    if (typeof raw !== "object" || raw === null) continue;
    const section = raw as Record<string, unknown>;
    const heading = text(section.heading, REPORT_LIMITS.heading);
    if (!heading) return { error: "every section needs a heading" };
    const built: SiteReportSection = { heading, paragraphs: paragraphsOf(text(section.body, REPORT_LIMITS.body)) };

    if (Array.isArray(section.stats)) {
      const ids = section.stats.filter((id): id is SiteStatId => (SITE_STATS as readonly string[]).includes(id as string));
      if (ids.length) built.stats = [...new Set(ids)].slice(0, REPORT_LIMITS.stats).map((id) => STAT_VALUES[id]());
    }
    if (section.chart != null) {
      if (!isSiteChartSeries(section.chart)) return { error: `chart must be one of ${SITE_CHART_SERIES.join(", ")}` };
      built.chart = siteChart(section.chart);
    }
    if (section.components != null) {
      const category = componentCategoryMetadata.find((entry) => entry.id === section.components);
      if (!category) return { error: `components must be a category id: ${CATEGORY_IDS.join(", ")}` };
      built.components = {
        category: category.label,
        items: componentMetadata
          .filter((component) => component.category === category.id)
          .slice(0, REPORT_LIMITS.components)
          .map((component) => ({ label: component.label, slug: component.slug, description: component.description })),
      };
    }
    if (!built.paragraphs.length && !built.stats && !built.chart && !built.components) {
      return { error: `section "${heading}" is empty: give it a body, stats, a chart or components` };
    }
    sections.push(built);
  }
  return sections.length ? { report: { title, summary, sections } } : { error: "a report needs at least one section" };
}

/** What the model is told once the report is drawn. */
export function siteReportText(report: SiteReport): string {
  const shown = report.sections.flatMap((section) => [
    ...(section.stats ?? []).map((stat) => `${stat.label} ${stat.value}`),
    ...(section.chart ? [`the "${section.chart.title}" chart`] : []),
    ...(section.components ? [`${section.components.items.length} ${section.components.category} components`] : []),
  ]);
  return [
    `Drew the report "${report.title}" with ${report.sections.length} sections; it is open beside the conversation.`,
    shown.length ? `It shows ${shown.join(", ")}.` : "",
    "Say in one or two sentences what is in it; do not repeat the report.",
  ].join(" ");
}
