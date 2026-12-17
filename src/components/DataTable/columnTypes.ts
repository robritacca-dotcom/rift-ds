/**
 * DataTable's column types: what a column's `type` sets when the column
 * does not say otherwise. Each type brings its alignment, its sort, its
 * filter kind, the editor an `editable` column of it opens, and how its
 * value reads as text (the cell's tooltip, and the cell itself for the
 * plain types). TypedCell draws the cell. Internal: the public names are
 * DataTableColumnType and DataTableColumnFormat, re-exported from DataTable.
 *
 * Formatting defaults to the table's locale (its `locale` prop, else the
 * nearest LocaleProvider's, else `en-US`), never the browser's, so the
 * server's HTML and the browser's first render agree; a column sets its own.
 */

import { compareDecimal, formatMoney } from '../../format/money';
import { formatRelative } from '../../format/relative';
import { formatDuration } from '../../format/duration';
import type { CellEditorKind, CellValue } from './editorKinds';
import type { FilterKind } from './filterModel';

/** The types a column can be. */
export type ColumnType =
  | 'text'
  | 'number'
  | 'currency'
  | 'duration'
  | 'date'
  | 'status'
  | 'person'
  | 'tags'
  | 'progress'
  | 'checkbox'
  | 'link';

/** How a typed column formats its values. */
export interface ColumnFormat {
  /** BCP 47 locale for numbers, money and dates. Defaults to the table's `locale` (else the nearest LocaleProvider's, else `en-US`), never the browser's, so the server and the browser agree. */
  locale?: string;
  /** ISO 4217 code for a `currency` column. Defaults to `USD`. */
  currency?: string;
  /** Digits after the point for `number`, `currency` and `progress`. Defaults to the currency's own minor units for money (two for USD, none for JPY), none for progress, and up to two for a number. */
  fractionDigits?: number;
  /** How a `date` column reads: `short` (11/04/26), `medium` (Nov 4, 2026), `long` (November 4, 2026) or `relative` (in 3 days). Defaults to `medium`; the full date shows on hover either way. */
  date?: 'short' | 'medium' | 'long' | 'relative';
}

/** A status option's role, the Badge variant its cells take. */
export type StatusRole = 'info' | 'positive' | 'warning' | 'error' | 'neutral';

interface TypeDefaults {
  align: 'start' | 'center' | 'end';
  filter: FilterKind;
  editor: CellEditorKind;
}

/** What each type sets, before the column's own fields. */
export const TYPE_DEFAULTS: Record<ColumnType, TypeDefaults> = {
  text: { align: 'start', filter: 'text', editor: 'text' },
  number: { align: 'end', filter: 'number', editor: 'number' },
  currency: { align: 'end', filter: 'number', editor: 'currency' },
  duration: { align: 'end', filter: 'number', editor: 'duration' },
  date: { align: 'start', filter: 'date', editor: 'date' },
  status: { align: 'start', filter: 'enum', editor: 'select' },
  person: { align: 'start', filter: 'enum', editor: 'combobox' },
  tags: { align: 'start', filter: 'tags', editor: 'tags' },
  progress: { align: 'end', filter: 'number', editor: 'number' },
  checkbox: { align: 'center', filter: 'boolean', editor: 'checkbox' },
  link: { align: 'start', filter: 'text', editor: 'text' },
};

const DEFAULT_LOCALE = 'en-US';

/** A list's first value, or the value itself. */
const first = (value: CellValue): CellValue => (Array.isArray(value) ? (value[0] ?? null) : value);

/** A `YYYY-MM-DD` (or full ISO) value as a date, read in UTC so it never shifts a day. */
export const parseDate = (value: CellValue): Date | null => {
  if (typeof value !== 'string' || value === '') return null;
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value);
  return Number.isNaN(date.getTime()) ? null : date;
};

/** A date the way a column with this format reads it, `relative` aside. */
export const absoluteDate = (date: Date, format: ColumnFormat | undefined, style?: 'short' | 'medium' | 'long') =>
  new Intl.DateTimeFormat(format?.locale ?? DEFAULT_LOCALE, {
    dateStyle: style ?? (format?.date && format.date !== 'relative' ? format.date : 'medium'),
    timeZone: 'UTC',
  }).format(date);

/** A date against today, in the largest unit that keeps it whole: "today", "in 3 days", "2 months ago". */
export const relativeDate = (date: Date, format: ColumnFormat | undefined, now: Date) =>
  formatRelative(date, { now, locale: format?.locale ?? DEFAULT_LOCALE, minUnit: 'day' });

/** A decimal string a `currency` column holds ("1440.00"), as money keeps it. */
const DECIMAL_TEXT = /^-?\d+(\.\d+)?$/;

/** A number as its type reads it: grouped, as money, as a duration of minutes, or as a percent of 100. A `currency` column also reads a decimal string, the shape money travels in. */
export const formatNumber = (type: ColumnType, value: number | string, format: ColumnFormat | undefined) => {
  const locale = format?.locale ?? DEFAULT_LOCALE;
  const digits = format?.fractionDigits;
  if (typeof value === 'string') {
    return type === 'currency' && DECIMAL_TEXT.test(value)
      ? formatMoney(value, { currency: format?.currency ?? 'USD', locale, fractionDigits: digits })
      : value;
  }
  // A computed cell can divide by nothing; money refuses a number that is not finite, so say it as a number would.
  if (!Number.isFinite(value)) return String(value);
  if (type === 'duration') return formatDuration(value);
  if (type === 'currency')
    return formatMoney(value, { currency: format?.currency ?? 'USD', locale, fractionDigits: digits });
  if (type === 'progress')
    return new Intl.NumberFormat(locale, {
      style: 'percent',
      minimumFractionDigits: digits ?? 0,
      maximumFractionDigits: digits ?? 0,
    }).format(value / 100);
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: digits ?? 0,
    maximumFractionDigits: digits ?? 2,
  }).format(value);
};

/** A link's readable text: the address without its scheme, `www.` or a trailing slash. */
export const readableUrl = (url: string) =>
  url
    .replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/\/$/, '');

/** A typed value as plain text, for the cell's tooltip and its search: what the cell shows, in words. */
export const typedText = (
  type: ColumnType,
  value: CellValue,
  format: ColumnFormat | undefined,
  label: (value: string) => string,
  words: { checked: string; unchecked: string },
): string => {
  if (value == null || value === '' || (Array.isArray(value) && value.length === 0)) return '';
  switch (type) {
    case 'number':
    case 'currency':
    case 'duration':
    case 'progress':
      return typeof value === 'number' || typeof value === 'string'
        ? formatNumber(type, value, format)
        : String(value);
    case 'date': {
      const date = parseDate(value);
      return date ? absoluteDate(date, format, format?.date === 'relative' ? 'long' : undefined) : String(value);
    }
    case 'checkbox':
      return value === true ? words.checked : words.unchecked;
    case 'link':
      return readableUrl(String(value));
    default:
      return Array.isArray(value) ? value.map(label).join(', ') : label(String(value));
  }
};

/**
 * The sort a type brings, over the column's raw values. Status sorts by its
 * options' order (a workflow reads Todo, Doing, Done, not alphabetically);
 * people and tags by their first name or tag; a checkbox puts the checked
 * first ascending. Every other type keeps the table's own comparison.
 */
export const typedComparator = (
  type: ColumnType | undefined,
  options: { value: string }[] | undefined,
  base: (a: CellValue, b: CellValue) => number,
): ((a: CellValue, b: CellValue) => number) => {
  if (type === 'status' && options?.length) {
    const rank = new Map(options.map((option, index) => [option.value, index]));
    return (a, b) => {
      if (a == null || b == null) return base(a, b);
      return (rank.get(String(a)) ?? options.length) - (rank.get(String(b)) ?? options.length);
    };
  }
  if (type === 'person' || type === 'tags') return (a, b) => base(first(a), first(b));
  if (type === 'checkbox') return (a, b) => Number(b === true) - Number(a === true);
  // Money held as decimal strings sorts by amount, exactly, never as text.
  if (type === 'currency')
    return (a, b) =>
      (typeof a === 'string' && DECIMAL_TEXT.test(a)) || (typeof b === 'string' && DECIMAL_TEXT.test(b))
        ? a == null || b == null
          ? base(a, b)
          : compareDecimal(String(a), String(b))
        : base(a, b);
  return base;
};
