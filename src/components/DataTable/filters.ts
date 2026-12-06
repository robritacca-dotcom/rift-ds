/**
 * DataTable's filter vocabulary, for code outside the table that writes or
 * checks its filters: a server that turns a sentence into a view (the table
 * assistant's route), a tool schema that lists the operators a model may
 * use, a check that a filter is complete before it is applied, or a query
 * over the same rows the table shows. The table itself runs the same model,
 * so a filter built or checked here behaves there exactly as one the reader
 * set in its header or TableToolbar.
 *
 * No React and no DOM: it runs on a server. The filter, its operators and
 * its value are the `DataTableFilter` types DataTable already exports.
 */
import { TYPE_DEFAULTS, type ColumnType } from './columnTypes';
import type { CellValue } from './editorKinds';
import { OPERATORS, VALUELESS, VIEW_OPERATORS, matches, type Filter, type FilterKind, type FilterOperator } from './filterModel';

/** The kinds of filter, each with its own operators: a typed column's kind follows its type, an untyped one's is read from its values. */
export type DataTableFilterKind = FilterKind;

/** The filter kind a column of this `type` takes. */
export function dataTableFilterKind(type: ColumnType): DataTableFilterKind {
  return TYPE_DEFAULTS[type].filter;
}

/**
 * The operators a filter of this kind takes, in menu order (the first is
 * the one a new filter starts with). With `view`, also the ones a view may
 * set that the menu does not offer, such as a list of values on a text
 * column (`isAnyOf`), which is how a view shows a chosen set of rows.
 */
export function dataTableFilterOperators(kind: DataTableFilterKind, { view = false }: { view?: boolean } = {}): readonly FilterOperator[] {
  return view ? [...OPERATORS[kind], ...(VIEW_OPERATORS[kind] ?? [])] : OPERATORS[kind];
}

/** Whether an operator takes no value (`isEmpty`, `isNotEmpty`, `isChecked`, `isNotChecked`). */
export function isValuelessOperator(operator: FilterOperator): boolean {
  return VALUELESS.has(operator);
}

/**
 * Whether a cell's value passes a filter, as the table decides it. A
 * filter still missing its value matches everything, as it does in the
 * table, where a chip just added keeps every row until a value is picked.
 */
export function matchesDataTableFilter(filter: Pick<Filter, 'column' | 'operator' | 'value'>, value: CellValue): boolean {
  return matches({ id: '', ...filter }, value);
}
