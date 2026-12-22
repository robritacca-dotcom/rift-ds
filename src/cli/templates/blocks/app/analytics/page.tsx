'use client';

/**
 * The analytics block's page: a sample hour and week, and the app shell with
 * the map behind its header (components/blocks/AnalyticsBoard.tsx). Read
 * your own numbers in place of the lists; pass new ones as they arrive and
 * the map, the charts and the table follow.
 */

import { AppShell, PRODUCT_NAME } from '../../components/blocks/AppShell';
import {
  AnalyticsBoard,
  AnalyticsMap,
  type AnalyticsBoardProps,
  type AnalyticsCity,
  type AnalyticsFigure,
  type AnalyticsSource,
} from '../../components/blocks/AnalyticsBoard';

const SOURCES: AnalyticsSource[] = [
  { id: 'search', label: 'Search' },
  { id: 'direct', label: 'Direct' },
  { id: 'ads', label: 'Ads' },
  { id: 'social', label: 'Social' },
];

const CITIES: AnalyticsCity[] = [
  { id: 'lon', name: 'London', country: 'United Kingdom', lat: 51.5, lng: -0.1, people: 186, views: 642, source: 'direct' },
  { id: 'nyc', name: 'New York', country: 'United States', lat: 40.7, lng: -74, people: 168, views: 588, source: 'search' },
  { id: 'tyo', name: 'Tokyo', country: 'Japan', lat: 35.7, lng: 139.7, people: 127, views: 402, source: 'ads' },
  { id: 'sfo', name: 'San Francisco', country: 'United States', lat: 37.8, lng: -122.4, people: 124, views: 451, source: 'direct' },
  { id: 'bom', name: 'Mumbai', country: 'India', lat: 19.1, lng: 72.9, people: 109, views: 318, source: 'search' },
  { id: 'sin', name: 'Singapore', country: 'Singapore', lat: 1.4, lng: 103.8, people: 83, views: 264, source: 'direct' },
  { id: 'gru', name: 'São Paulo', country: 'Brazil', lat: -23.6, lng: -46.6, people: 71, views: 203, source: 'ads' },
  { id: 'mex', name: 'Mexico City', country: 'Mexico', lat: 19.4, lng: -99.1, people: 38, views: 104, source: 'social' },
  { id: 'syd', name: 'Sydney', country: 'Australia', lat: -33.9, lng: 151.2, people: 35, views: 109, source: 'search' },
  { id: 'los', name: 'Lagos', country: 'Nigeria', lat: 6.5, lng: 3.4, people: 34, views: 88, source: 'social' },
];

/** People here in each of the last thirty minutes, oldest first. */
const MINUTES = [31, 36, 34, 42, 39, 45, 41, 37, 44, 48, 52, 47, 43, 50, 56, 61, 54, 49, 46, 51, 58, 53, 47, 42, 45, 38, 44, 41, 46, 43];

const FIGURES: AnalyticsFigure[] = [
  { id: 'visits', label: 'Visits', value: '84.2K', delta: '+4.8%', trend: 'up' },
  { id: 'time', label: 'Average visit', value: '2m 51s', delta: '+3.4%', trend: 'up' },
  { id: 'bounce', label: 'Left after one page', value: '41.2%', delta: '-1.8%', trend: 'down', sentiment: 'positive' },
  { id: 'signups', label: 'Signed up', value: '1,204', delta: '+6.1%', trend: 'up' },
];

const DAYS: AnalyticsBoardProps['days'] = [
  { day: 'Mon', search: 4200, direct: 3600, ads: 1900, social: 700 },
  { day: 'Tue', search: 4800, direct: 3900, ads: 2100, social: 800 },
  { day: 'Wed', search: 5100, direct: 4100, ads: 2300, social: 900 },
  { day: 'Thu', search: 5000, direct: 4000, ads: 2200, social: 800 },
  { day: 'Fri', search: 4700, direct: 3800, ads: 2000, social: 900 },
  { day: 'Sat', search: 3100, direct: 2600, ads: 1200, social: 1100 },
  { day: 'Sun', search: 2900, direct: 2400, ads: 1100, social: 1000 },
];

export default function AnalyticsPage() {
  return (
    <AppShell
      activeKey="analytics"
      breadcrumb={[{ label: PRODUCT_NAME, href: '/' }, { label: 'Analytics' }]}
      title="Analytics"
      renderHeader={(header) => (
        <AnalyticsMap cities={CITIES} sources={SOURCES}>
          {header}
        </AnalyticsMap>
      )}
    >
      <AnalyticsBoard cities={CITIES} sources={SOURCES} minutes={MINUTES} figures={FIGURES} days={DAYS} />
    </AppShell>
  );
}
