'use client';

/**
 * Live analytics: a world map of who is here now, made to sit behind the
 * page header (AnalyticsMap), and the board under it: the last half hour by
 * the minute, the week, where people came from, and every city. It holds no
 * data; its page (app/analytics/page.tsx) shows it with a sample hour in the
 * app shell. The totals are added up from the rows, so the figures, the
 * charts and the table always agree.
 *
 * The charts need the `recharts` package. This file is yours.
 */

import type { ReactNode } from 'react';
import { AreaChart, BarChart, PieChart } from 'rift-ds/charts';
import { useLocale } from 'rift-ds/behaviors/LocaleProvider';
import { DataTable, type DataTableColumn } from 'rift-ds/components/DataTable/DataTable';
import { LegendTile } from 'rift-ds/components/LegendTile/LegendTile';
import { MapLegend } from 'rift-ds/components/MapLegend/MapLegend';
import { PageBackdrop } from 'rift-ds/components/PageBackdrop/PageBackdrop';
import { Panel } from 'rift-ds/components/Panel/Panel';
import { Stat, type StatProps } from 'rift-ds/components/Stat/Stat';
import { StatusDot } from 'rift-ds/components/StatusDot/StatusDot';
import { TableToolbar } from 'rift-ds/components/TableToolbar/TableToolbar';
import { WorldMap } from 'rift-ds/components/WorldMap/WorldMap';
import styles from './AnalyticsBoard.module.css';

export interface AnalyticsSource {
  id: string;
  label: string;
}

export interface AnalyticsCity {
  id: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
  /** People here now. */
  people: number;
  views: number;
  /** The id of the source that brought most of them. */
  source: string;
}

export interface AnalyticsFigure {
  id: string;
  label: string;
  value: string;
  delta?: string;
  trend?: StatProps['trend'];
  /** Whether the change is good news, where the arrow alone would say otherwise. */
  sentiment?: StatProps['sentiment'];
}

/** The chart colour of the source at this place in the list, the same on the map, the key and the charts. */
const colourOf = (index: number) => `var(--color-chart-series-${index + 1})`;

export interface AnalyticsMapProps {
  cities: AnalyticsCity[];
  /** Up to eight, in the order their colours follow. */
  sources: AnalyticsSource[];
  /** The page header, which sits over the map. */
  children: ReactNode;
}

/** The map behind the page header. Hand it to the app shell's `renderHeader`. */
export function AnalyticsMap({ cities, sources, children }: AnalyticsMapProps) {
  return (
    <PageBackdrop
      ratio={2}
      scene={
        <WorldMap
          fit="cover"
          showLabels
          label="People here now, by city"
          bounds={[-180, -50, 180, 80]}
          points={cities.map((city) => ({
            id: city.id,
            lat: city.lat,
            lng: city.lng,
            label: `${city.name} ${city.people}`,
            color: colourOf(sources.findIndex((source) => source.id === city.source)),
          }))}
        />
      }
    >
      {children}
      <MapLegend
        className={styles.key}
        title="Came from"
        items={sources.map((source, index) => ({
          glyph: <span className={styles.dot} style={{ background: colourOf(index) }} />,
          label: source.label,
        }))}
      />
    </PageBackdrop>
  );
}

export interface AnalyticsBoardProps {
  cities: AnalyticsCity[];
  sources: AnalyticsSource[];
  /** People here in each of the last minutes, oldest first. */
  minutes: number[];
  /** The week's figures. */
  figures: AnalyticsFigure[];
  /** People on each day, by source id. */
  days: ({ day: string } & Record<string, string | number>)[];
}

export function AnalyticsBoard({ cities, sources, minutes, figures, days }: AnalyticsBoardProps) {
  const locale = useLocale();
  const number = (value: number) => new Intl.NumberFormat(locale).format(value);
  const here = cities.reduce((sum, city) => sum + city.people, 0);
  const bySource = sources.map((source, index) => ({
    ...source,
    colour: colourOf(index),
    people: cities.reduce((sum, city) => sum + (city.source === source.id ? city.people : 0), 0),
  }));
  const columns: DataTableColumn[] = [
    { key: 'name', header: 'City', rowHeader: true, sortable: true },
    { key: 'country', header: 'Country', sortable: true, groupable: true },
    { key: 'source', header: 'Came from', sortable: true, groupable: true, options: sources.map(({ id, label }) => ({ value: id, label })) },
    { key: 'people', header: 'People', type: 'number', sortable: true },
    { key: 'views', header: 'Views', type: 'number', sortable: true },
  ];

  return (
    <div className={styles.board}>
      <div className={styles.grid}>
        <Panel bordered className={styles.panel}>
          <div className={styles.head}>
            <Stat value={number(here)} label="Here now" />
            <StatusDot variant="positive" pulse label="Live" />
          </div>
          <BarChart
            bare
            height={260}
            data={minutes.map((people, index) => ({ minute: index === minutes.length - 1 ? 'Now' : `-${minutes.length - 1 - index}m`, people }))}
            xKey="minute"
            yKey="people"
            dataLabel="People"
          />
        </Panel>

        <Panel bordered className={styles.panel}>
          <h2 className={styles.title}>This week</h2>
          <div className={styles.figures}>
            {figures.map(({ id, ...figure }) => (
              <Stat key={id} {...figure} deltaPlacement="inline" />
            ))}
          </div>
        </Panel>

        <Panel bordered className={styles.panel}>
          <h2 className={styles.title}>Where people came from</h2>
          <PieChart
            bare
            height={200}
            innerRadius={60}
            outerRadius={90}
            showLegend={false}
            data={bySource.map((source) => ({ name: source.label, value: source.people }))}
          />
          <div className={styles.legend}>
            {bySource.map((source) => (
              <LegendTile key={source.id} swatch={source.colour} label={source.label} value={source.people} />
            ))}
          </div>
        </Panel>

        <Panel bordered className={styles.panel}>
          <h2 className={styles.title}>People by day</h2>
          <AreaChart
            bare
            stacked
            height={260}
            data={days}
            xKey="day"
            series={sources.map((source) => ({ dataKey: source.id, label: source.label }))}
          />
        </Panel>
      </div>

      <DataTable
        columns={columns}
        rows={cities.map(({ id, name, country, source, people, views }) => ({ id, values: { name, country, source, people, views } }))}
        caption="Cities"
        defaultSort={{ key: 'people', direction: 'desc' }}
        phoneLayout="stack"
        toolbar={<TableToolbar labels={{ search: 'Search cities' }} />}
      />
    </div>
  );
}
