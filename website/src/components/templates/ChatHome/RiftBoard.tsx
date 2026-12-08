"use client";

/**
 * The live chat home's board: the system's own numbers, read from the same
 * registries and release log the site and the chat read, never typed. Every
 * row asks the chat a real question about what it shows, and the Reports
 * tile asks for the charts make_chart draws in the conversation and a report
 * make_report opens in the artifact panel. The
 * GitHub tile draws the year of the public contributions feed as a
 * ContributionGraph, through the site's cached proxy.
 */

import { useEffect, useState } from "react";
import { COMPONENT_COUNT, componentCategoryMetadata, componentMetadata } from "rift-ds/components/registry";
import { TOKEN_COUNT } from "rift-ds/tokens/registry";
import { ComboChart } from "rift-ds/components/Chart/ComboChart";
import { ContributionGraph, type ContributionDay } from "rift-ds/components/ContributionGraph/ContributionGraph";
import { Widget, WidgetGrid, WidgetGroup, WidgetRow } from "rift-ds/components/Widget/Widget";
import { BLOCK_COUNT } from "@/data/blocks";
import { RELEASE_COUNT, releases } from "@/data/release-log";
import { SKILL_COUNT } from "@/data/skills-registry";
import { THEME_TILES } from "@/lib/theme/theme-tiles.generated";
import { releasesByMonth } from "@/lib/site-charts";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/* An ISO date as the board writes it: "Dec 6". */
const shortDate = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}`;

const RELEASE_MONTHS = releasesByMonth();

/* The categories with the most components, largest first. */
const TOP_CATEGORIES = componentCategoryMetadata
  .map((category) => ({
    ...category,
    count: componentMetadata.filter((component) => component.category === category.id).length,
  }))
  .filter((category) => category.count > 0)
  .sort((a, b) => b.count - a.count)
  .slice(0, 6);

interface Contributions {
  total: number;
  days: ContributionDay[];
}

/* The year of the contributions feed, as the site's proxy serves it. */
function useContributions(): { data: Contributions | null; failed: boolean } {
  const [state, setState] = useState<{ data: Contributions | null; failed: boolean }>({ data: null, failed: false });
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/github-contributions", { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((body: Contributions) => setState({ data: body, failed: false }))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setState({ data: null, failed: Boolean(error) });
      });
    return () => controller.abort();
  }, []);
  return state;
}

/* Releases and GitHub contributions by month, over the months the release
   log spans: releases as bars on the left axis, contributions as a line on
   its own right axis, since they run an order of magnitude larger. The
   line joins once the feed answers. */
function activityByMonth(days: ContributionDay[] | undefined) {
  const contributions = new Map<string, number>();
  for (const day of days ?? []) contributions.set(day.date.slice(0, 7), (contributions.get(day.date.slice(0, 7)) ?? 0) + day.count);
  return RELEASE_MONTHS.map((point) => ({
    label: point.label,
    releases: point.value,
    ...(days ? { contributions: contributions.get(point.month) ?? 0 } : {}),
  }));
}

export function RiftBoard({ onAsk }: { onAsk: (prompt: string) => void }) {
  const contributions = useContributions();
  const activity = activityByMonth(contributions.data?.days);
  /* Every row asks the chat something, so every row says so with a chevron. */
  const ask = (prompt: string) => ({ onClick: () => onAsk(prompt), chevron: true });
  return (
    /* The grid fills its columns top to bottom: the releases and the
       reports in the first, GitHub and the library in the second, the
       reports long enough that the two columns end level. */
    <WidgetGrid>
      <Widget title="Releases" count={RELEASE_COUNT}>
        <ComboChart
          data={activity}
          xKey="label"
          barKey="releases"
          barLabel="Releases"
          lineKey="contributions"
          lineLabel="Contributions"
          secondaryAxis
          height={180}
          bare
        />
        {releases.slice(0, 3).map((release) => (
          <WidgetRow
            key={release.version}
            title={release.version}
            description={release.title}
            meta={shortDate(release.date)}
            {...ask(`What changed in ${release.version}?`)}
          />
        ))}
      </Widget>

      <Widget title="Reports">
        <WidgetRow title="Releases over time" description="Every version, as a running total" meta="Chart" {...ask("Chart releases over time")} />
        <WidgetRow title="Components by category" description="Where the library runs deepest" meta="Chart" {...ask("Chart components by category")} />
        <WidgetRow title="Tokens by category" description="Which roles hold the most tokens" meta="Chart" {...ask("Chart tokens by category")} />
        <WidgetRow title="What Rift is" description="A short report, opened beside the chat" meta="Report" {...ask("Write a report on what Rift is")} />
        <WidgetRow title="The token system" description="How the three tiers fit together" meta="Report" {...ask("Write a report on the token system")} />
        <WidgetRow title="Themes" description="Every theme and what it changes" meta="Report" {...ask("Write a report on the themes")} />
        <WidgetRow title="Building with AI" description="The chat, the agent layer and MCP" meta="Report" {...ask("Write a report on building AI products with Rift")} />
        <WidgetRow title="Accessibility" description="What is tested, and how" meta="Report" {...ask("Write a report on accessibility in Rift")} />
        <WidgetRow title="Getting started" description="From install to a first screen" meta="Report" {...ask("Write a report on getting started with Rift")} />
      </Widget>

      <Widget
        title="On GitHub"
        description={contributions.data ? `${contributions.data.total} contributions in the last year` : undefined}
        loading={!contributions.data && !contributions.failed}
        loadingLabel="Loading contributions"
      >
        {contributions.data ? (
          <ContributionGraph bare fill days={contributions.data.days} />
        ) : contributions.failed ? (
          <WidgetRow title="Not available right now" description="The contributions feed did not answer" />
        ) : null}
        <WidgetRow title="How is it built?" description="The stack, the build and its checks" {...ask("How is the site built?")} />
      </Widget>

      <Widget title="The library">
        <WidgetRow title="Components" description="Each with its props, keys and look-alikes" meta={COMPONENT_COUNT} {...ask("How are the components grouped?")} />
        <WidgetRow title="Semantic tokens" description="Colour, type, space and motion roles" meta={TOKEN_COUNT} {...ask("How do the tokens work?")} />
        <WidgetRow title="Themes" description="Complete looks, switched by one attribute" meta={THEME_TILES.light.length} {...ask("Which themes can I use?")} />
        <WidgetRow title="Agent skills" description="What a coding agent can do with it" meta={SKILL_COUNT} {...ask("What do the agent skills do?")} />
        <WidgetRow title="Blocks" description="Starter pages a project owns" meta={BLOCK_COUNT} {...ask("What is a block?")} />
        <WidgetGroup label="By category">
          {TOP_CATEGORIES.map((category) => (
            <WidgetRow
              key={category.id}
              title={category.label}
              description={category.description}
              meta={category.count}
              {...ask(`What's in ${category.label}?`)}
            />
          ))}
        </WidgetGroup>
      </Widget>
    </WidgetGrid>
  );
}
