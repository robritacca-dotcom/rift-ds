/**
 * An app's records as something to chart: `entityChartSource` hands the chart
 * engine (chart.ts) one kind of record as a table, its columns read from the
 * fields the feature declared (money, a date, a number, minutes, a list of
 * options) and from the values the records hold. Nothing is written per app:
 * a new kind of record can be charted the day it is declared.
 *
 * Filters are the table family's own (DataTable's operators), checked here in
 * the same words a table's would be. No React.
 */

import type { DataTableColumnType, DataTableFilter, DataTableFilterOperator, DataTableRow } from '../components/DataTable/DataTable';
/* The table family's own filter model, read where DataTable reads it (the public helpers in DataTable/filters.ts wrap these). */
import { TYPE_DEFAULTS } from '../components/DataTable/columnTypes';
import { OPERATORS as KIND_OPERATORS, VALUELESS, VIEW_OPERATORS, matches, type FilterKind as DataTableFilterKind } from '../components/DataTable/filterModel';

const dataTableFilterKind = (type: DataTableColumnType): DataTableFilterKind => TYPE_DEFAULTS[type].filter;
const dataTableFilterOperators = (kind: DataTableFilterKind, { view = false }: { view?: boolean } = {}): readonly DataTableFilterOperator[] => (view ? [...KIND_OPERATORS[kind], ...(VIEW_OPERATORS[kind] ?? [])] : KIND_OPERATORS[kind]);
const isValuelessOperator = (operator: DataTableFilterOperator) => VALUELESS.has(operator);
const matchesDataTableFilter = (filter: Filter, value: Parameters<typeof matches>[1]) => matches({ id: '', ...filter }, value);
import { chartAskSchema, type ChartSource } from './chart';
import { nameOf, type ActionRecord, type AppEntity } from './define';

type Filter = Omit<DataTableFilter, 'id'>;
type Column = ChartSource['columns'][number] & { type?: DataTableColumnType };

/** What a chart of an app's records can measure. */
export const APP_CHART_METRICS = ['count', 'sum', 'avg', 'min', 'max', 'p50', 'p90'] as const;

const KINDS: DataTableFilterKind[] = ['text', 'number', 'date', 'enum', 'tags', 'boolean'];
const OPERATORS = [...new Set(KINDS.flatMap((kind) => dataTableFilterOperators(kind, { view: true })))];
const LISTS = ['isAnyOf', 'isNoneOf', 'hasAnyOf', 'hasAllOf', 'hasNoneOf'];
const DECIMAL = /^-?\d+(\.\d+)?$/;
const DATE = /^\d{4}-\d{2}-\d{2}/;
const titled = (key: string) => key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (first) => first.toUpperCase());

function calculate(metric: string, values: number[]): number | null {
  if (metric === 'count') return values.length;
  if (!values.length) return null;
  if (metric === 'sum') return values.reduce((a, b) => a + b, 0);
  if (metric === 'avg') return values.reduce((a, b) => a + b, 0) / values.length;
  const sorted = [...values].sort((a, b) => a - b);
  if (metric === 'min') return sorted[0];
  if (metric === 'max') return sorted[sorted.length - 1];
  return sorted[Math.min(sorted.length - 1, Math.floor((Number(metric.slice(1)) / 100) * sorted.length))];
}

/** The columns one kind of record has for a chart: its declared fields, then any plain value the records hold that no field named. */
export function entityChartColumns(entity: AppEntity, records: readonly ActionRecord[], locale?: string): Column[] {
  const sample = (key: string) => records.find((record) => record.values[key] !== null && record.values[key] !== undefined && record.values[key] !== '')?.values[key];
  const keys = [...new Set([...Object.keys(entity.fields), ...records.slice(0, 50).flatMap((record) => Object.keys(record.values))])];
  const columns: Column[] = [{ key: 'name', header: titled(entity.one) }];
  for (const key of keys) {
    const field = entity.fields[key];
    if (field?.hidden || key === 'name') continue;
    const seen = sample(key);
    if (seen !== undefined && typeof seen === 'object') continue;
    const header = field?.label ?? titled(key);
    if (field?.options) columns.push({ key, header, options: Object.entries(field.options).map(([value, label]) => ({ value, label })) });
    else if (field?.format === 'money') columns.push({ key, header, type: 'currency', format: { ...(field.currency ? { currency: field.currency } : {}), ...(locale ? { locale } : {}) } });
    else if (field?.format === 'date' || (typeof seen === 'string' && DATE.test(seen))) columns.push({ key, header, type: 'date' });
    else if (field?.format === 'minutes') columns.push({ key, header, type: 'duration' });
    else if (field?.format === 'number' || typeof seen === 'number') columns.push({ key, header, type: 'number' });
    else if (typeof seen === 'boolean') columns.push({ key, header, type: 'checkbox' });
    else columns.push({ key, header });
  }
  return columns;
}

/** One kind of record as the chart engine reads a table: money as numbers, and each record under its name. */
export function entityChartSource(entity: AppEntity, records: readonly ActionRecord[], { today, locale }: { today?: string; locale?: string } = {}): ChartSource {
  const columns = entityChartColumns(entity, records, locale);
  const byKey = new Map(columns.map((column) => [column.key, column]));
  const money = new Set(columns.filter((column) => column.type === 'currency').map((column) => column.key));
  const rows: DataTableRow[] = records.map((record) => ({
    id: record.id,
    values: {
      ...Object.fromEntries(columns.filter((column) => column.key !== 'name').map(({ key }) => {
        const value = record.values[key];
        return [key, money.has(key) && typeof value === 'string' && DECIMAL.test(value) ? Number(value) : (value ?? null)];
      })),
      name: nameOf(entity, record),
    } as DataTableRow['values'],
  }));
  const kindOf = (column: Column): DataTableFilterKind => (column.type ? dataTableFilterKind(column.type) : column.options ? 'enum' : 'text');
  const takes = (column: Column): readonly DataTableFilterOperator[] => dataTableFilterOperators(kindOf(column), { view: !column.options });
  const problems = (filters: Filter[]) => {
    const found: string[] = [];
    for (const filter of filters) {
      const column = byKey.get(filter.column);
      if (!column) found.push(`Unknown column ${filter.column}. The columns are ${columns.map(({ key }) => key).join(', ')}.`);
      else if (!takes(column).includes(filter.operator)) found.push(`${filter.column} does not take ${filter.operator}; it takes ${takes(column).join(', ')}.`);
      else if (filter.operator === 'between' && !(Array.isArray(filter.value) && filter.value.length === 2)) found.push(`${filter.column} between needs a [low, high] list.`);
      else if (LISTS.includes(filter.operator) && !Array.isArray(filter.value)) found.push(`${filter.column} ${filter.operator} needs a list.`);
      else if (!isValuelessOperator(filter.operator) && (filter.value == null || filter.value === '')) found.push(`${filter.column} ${filter.operator} needs a value.`);
    }
    return found;
  };
  return {
    table: entity.id,
    noun: entity.many,
    columns,
    metrics: APP_CHART_METRICS,
    ...(today ? { today } : {}),
    ...(entity.charts ? { rules: entity.charts } : {}),
    problems,
    match: (filters, search) => {
      const needle = search?.trim().toLowerCase();
      return rows.filter(
        (row) =>
          filters.every((filter) => matchesDataTableFilter(filter, row.values[filter.column] as Parameters<typeof matches>[1])) &&
          (!needle || Object.values(row.values).some((cell) => cell != null && String(cell).toLowerCase().includes(needle)))
      );
    },
    calculate: ({ metric, column }, list) => calculate(metric, metric === 'count' ? new Array<number>(list.length).fill(0) : list.map((row) => row.values[column!]).filter((value): value is number => typeof value === 'number')),
  };
}

/** draw_chart's input for an app: which records, then the engine's own ask. */
export const appChartSchema = (kinds: readonly string[]) => ({
  type: 'object',
  additionalProperties: false,
  required: ['records', 'measures'],
  properties: {
    records: { type: 'string', enum: [...kinds], description: 'Which kind of record to chart' },
    ...chartAskSchema(
      {
        type: 'array',
        description: "The records it covers, by conditions on their columns; leave out or empty for all. Dates are YYYY-MM-DD.",
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['column', 'operator'],
          properties: { column: { type: 'string' }, operator: { type: 'string', enum: OPERATORS }, value: { anyOf: [{ type: 'string' }, { type: 'number' }, { type: 'boolean' }, { type: 'array', items: { type: 'string' } }, { type: 'null' }] } },
        },
      },
      APP_CHART_METRICS
    ),
  },
});
