"use client";

/**
 * How the live chat home draws what make_chart and make_report send: a
 * chart as a card in the conversation (MessageCard over the library's
 * BarChart or AreaChart), and a report as a document in the artifact panel,
 * composed from the library alone: Heading and Prose for the model's words,
 * Stat for the headline numbers, the same chart for a section's series, and
 * Widget rows linking each component of a category to its page. The data
 * is resolved on the server (lib/site-charts.ts, lib/site-report.ts).
 */

import type { ChatArtifact, ChatArtifactRenderers, ChatCardRenderers } from "rift-ds/chat";
import { AreaChart } from "rift-ds/components/Chart/AreaChart";
import { BarChart } from "rift-ds/components/Chart/BarChart";
import { Heading } from "rift-ds/components/Heading/Heading";
import { MessageCard } from "rift-ds/components/MessageCard/MessageCard";
import { Prose } from "rift-ds/components/Prose/Prose";
import { Stat } from "rift-ds/components/Stat/Stat";
import { Widget, WidgetRow } from "rift-ds/components/Widget/Widget";
import { SITE_CHART_KIND, type SiteChart } from "@/lib/site-charts";
import { SITE_REPORT_KIND, type SiteReport } from "@/lib/site-report";
import styles from "./ChatHome.module.css";

function ChartView({ chart, height }: { chart: SiteChart; height: number }) {
  const data = chart.points.map((point) => ({ label: point.label, value: point.value }));
  return chart.type === "bar" ? (
    <BarChart data={data} xKey="label" yKey="value" dataLabel={chart.dataLabel} height={height} bare />
  ) : (
    <AreaChart data={data} xKey="label" series={[{ dataKey: "value", label: chart.dataLabel }]} height={height} bare />
  );
}

/** A single chart, in the conversation. */
export function SiteChartCard({ chart }: { chart: SiteChart }) {
  return <MessageCard media={<ChartView chart={chart} height={180} />} title={chart.title} meta={chart.source} />;
}

/** A report, in the artifact panel. */
export function SiteReportDocument({ report }: { report: SiteReport }) {
  return (
    <article className={styles.report}>
      <header className={styles.reportHeader}>
        <Heading level={2}>{report.title}</Heading>
        <Prose>
          <p>{report.summary}</p>
        </Prose>
      </header>
      {report.sections.map((section, index) => (
        <section key={index} className={styles.reportSection}>
          <Heading level={3}>{section.heading}</Heading>
          {section.paragraphs.length > 0 && (
            <Prose>
              {section.paragraphs.map((paragraph, at) => (
                <p key={at}>{paragraph}</p>
              ))}
            </Prose>
          )}
          {section.stats && (
            <div className={styles.reportStats}>
              {section.stats.map((stat) => (
                <Stat key={stat.label} value={stat.value} label={stat.label} />
              ))}
            </div>
          )}
          {section.chart && (
            <figure className={styles.reportChart}>
              <ChartView chart={section.chart} height={220} />
              <figcaption className={styles.reportCaption}>
                {section.chart.title}. {section.chart.source}.
              </figcaption>
            </figure>
          )}
          {section.components && (
            <Widget title={section.components.category} count={section.components.items.length}>
              {section.components.items.map((component) => (
                <WidgetRow
                  key={component.slug}
                  title={component.label}
                  description={component.description}
                  href={`/components/${component.slug}`}
                  chevron
                />
              ))}
            </Widget>
          )}
        </section>
      ))}
    </article>
  );
}

export const SITE_CHART_CARDS: ChatCardRenderers = {
  [SITE_CHART_KIND]: (data: unknown) => <SiteChartCard chart={data as SiteChart} />,
};

export const SITE_REPORT_RENDERERS: ChatArtifactRenderers = {
  [SITE_REPORT_KIND]: (artifact: ChatArtifact) => <SiteReportDocument report={artifact.data as SiteReport} />,
};
