'use client';

import React, { useCallback, useContext, useDeferredValue, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  columnFilteringFeature,
  columnOrderingFeature,
  columnPinningFeature,
  columnVisibilityFeature,
  createFilteredRowModel,
  createSortedRowModel,
  globalFilteringFeature,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { DropdownMenu, type DropdownMenuEntry } from '../DropdownMenu/DropdownMenu';
import { Dropdown } from '../Dropdown/Dropdown';
import { IconButton } from '../IconButton/IconButton';
import { Button } from '../Button/Button';
import { Spinner } from '../Spinner/Spinner';
import { VirtualRows } from './VirtualRows';
import { ScrollRegion } from '../../behaviors/ScrollRegion';
import { useKeptNode } from '../../behaviors/useKeptNode';
import { startDrag } from '../../behaviors/dragGesture';
import '../Table/Table.css';
import { Pagination, type PaginationProps } from '../Pagination/Pagination';
import { Checkbox } from '../Checkbox/Checkbox';
import { Input } from '../Input/Input';
import { ToggleSwitch } from '../ToggleSwitch/ToggleSwitch';
import { CellEditor, EditorHost } from './CellEditor';
import { FilterEditor } from './FilterEditor';
import {
  DEFAULT_FILTER_LABELS,
  OPERATORS,
  kindOf as filterKindOf,
  isComplete,
  matches,
  newFilterId,
  type Filter,
  type FilterLabels,
  type FilterOperator,
} from './filterModel';
import { TableContext, type TableContextValue, type ToolbarColumn } from './tableContext';
import { Popover } from '../Popover/Popover';
import {
  TYPE_DEFAULTS,
  formatNumber,
  typedComparator,
  typedText,
  type ColumnFormat,
  type ColumnType,
  type StatusRole,
} from './columnTypes';
import { TypedCell } from './TypedCell';
import { reconcileView, slotStartingView, type TableView } from './views';
import { NUMERIC_TOTALS, TOTALS, calculate, type Aggregate, type Result, type Total } from './aggregates';
import { pressRowLink } from '../../behaviors/pressRowLink';
import { useLinkComponent, type LinkComponent } from '../../behaviors/LinkProvider';
import { useAppControl } from '../../behaviors/AppControls';
import { useTickedRows } from '../../behaviors/tickedRows';
import { listItems } from '../../behaviors/appControlValues';
import { headingSlug } from '../../behaviors/headingSlug';
import { parseDuration } from '../../format/duration';
import { EDITOR_MIN_WIDTH, LIVE_KINDS, TYPED_KINDS, type CellEditorKind, type CellValue } from './editorKinds';
import { EmptyState, type EmptyStateProps } from '../EmptyState/EmptyState';
import { Banner } from '../Banner/Banner';
import { Skeleton } from '../Skeleton/Skeleton';
import { MOTION_ANNOUNCE_DEBOUNCE_MS } from '../../tokens/motion';
import { BREAKPOINT_PHONE_PX } from '../../tokens/breakpoints';
import '../../behaviors/visually-hidden.css';
import './DataTable.css';
import '../../fonts/material-symbols.css';
import { useLocale } from '../../behaviors/LocaleProvider';
import { mirrorClass, isRtl, logicalArrowKey } from '../../behaviors/direction';
import { formatNumber as formatCount, formatPercent } from '../../behaviors/locale';
import { useFootRowHeight, usePageSticky } from '../../behaviors/pageSticky';

export interface DataTableColumn<R extends DataTableRow = DataTableRow> {
  /** Unique column identifier, used as the key into each row's values. */
  key: string;
  /** Header label displayed in the column header. */
  header: React.ReactNode;
  /** What the column means, in one short sentence: an info button beside its header, or beside its label on a stacked card, shows it in a tooltip on hover and focus. */
  help?: string;
  /** Whether clicking this header sorts by the column. */
  sortable?: boolean;
  /**
   * The column's width, as any CSS width: `'200px'`, `'12rem'`, `'30%'`,
   * `'auto'`. A table with a resizable or pinned column works in pixels: a
   * pixel or rem width is taken as written, and any other value is laid out
   * by the browser once and measured, so a percentage holds the share it had
   * on that first layout. Either way the column is never narrower than its
   * header's controls need (`minWidth` sets that floor yourself).
   */
  width?: string;
  /** Text alignment for cells in this column. `start` and `end` follow the reading direction (a typed column defaults to its type's: `end` for numbers, money and progress, `start` for text); `left` and `right` are screen sides. */
  align?: 'start' | 'center' | 'end' | 'left' | 'right';
  /** Render the cell for a row; defaults to the row's raw value for this key. */
  render?: (row: R) => React.ReactNode;
  /**
   * Derives the column's value from the row's other values, such as a line's
   * total from its quantity and unit price (`(values) => Number(values.quantity) * Number(values.price)`).
   * The table reads it wherever it reads a value, so it sorts, filters, totals
   * and groups, and it follows an edit to the cells it reads as the edit is
   * made. A computed column is never editable.
   */
  compute?: (values: R['values']) => DataTableValue;
  /** Whether this column names each row: its cells render as row headers, and its value names the row's checkbox ("Select Ada Lovelace"). One column per table. */
  rowHeader?: boolean;
  /** Narrowest width a resize can reach, in pixels. Defaults to what the header needs (its padding, two letters of label, and its sort glyph and menu button) or, for an editable column, its editor, whichever is wider. */
  minWidth?: number;
  /** Widest width a resize can reach, in pixels. */
  maxWidth?: number;
  /** Starts the column pinned to the start or end edge (logical, so right-to-left correct), where it stays while the rest scroll sideways. */
  pin?: 'start' | 'end';
  /** Whether this column can be resized. Defaults to the table's `resizableColumns`. */
  resizable?: boolean;
  /** Whether this column can be moved. Defaults to the table's `reorderableColumns`. */
  reorderable?: boolean;
  /** Whether this column can be hidden from its header menu. Defaults to true. */
  hideable?: boolean;
  /** Starts the column hidden, seeding `defaultHiddenColumns`. */
  defaultHidden?: boolean;
  /** Holds the column where it is: it cannot be resized, moved, hidden or unpinned, whatever the table allows. The row header is the usual one. */
  locked?: boolean;
  /** How this column's cell text fits. Defaults to the table's `cellText`. */
  cellText?: DataTableCellText;
  /**
   * Makes the column's cells editable, with one of the library's fields
   * (`text`, `textarea`, `number`, `currency`, `duration`, `select`,
   * `multiselect`, `combobox`, `tags`, `date`, `time`, `checkbox`, `switch`)
   * or a function that renders
   * your own editor. A cell reads as text until it is edited; `checkbox` and
   * `switch` are live controls in the cell, saved as they toggle.
   */
  editor?: DataTableEditorKind | ((context: DataTableEditorContext<R>) => React.ReactNode);
  /** The choices of a `select`, `multiselect` or `combobox` editor. A cell shows the chosen option's label. */
  options?: DataTableOption[];
  /** Checks a new value before it is saved: return the message to show, or nothing when it passes. An error keeps the editor open. */
  validate?: (value: DataTableValue, row: R) => string | null | undefined;
  /** Whether a row's cell in this column can be edited, given the row. Defaults to true when the column has an `editor`. */
  editable?: boolean | ((row: R) => boolean);
  /** Whether the column can be filtered, from its header menu or a TableToolbar. Defaults to true. */
  filterable?: boolean;
  /**
   * What the column holds, which sets everything the column does not set
   * itself: how a cell is drawn (`render` still wins), its alignment, its
   * sort, its filter's conditions, and the editor it opens when `editable`
   * is set. `text`, `number`, `currency` (a number or a decimal string,
   * edited in a CurrencyInput), `duration` (whole minutes, read and written
   * as `1:30`), `date` (a `YYYY-MM-DD` value),
   * `status` (a Badge in the option's `status` role, sorted in the options'
   * order), `person` (an Avatar and the name, or a stack for a list),
   * `tags` (a list, the first two shown), `progress` (0 to 100),
   * `checkbox` (a check, or a live checkbox when editable) and `link` (a
   * URL, shown without its scheme). An untyped column reads as text and
   * filters by what its values look like.
   */
  type?: DataTableColumnType;
  /** How a typed column formats its values: the locale, the currency, the digits after the point, the date style. */
  format?: DataTableColumnFormat;
  /** Whether the table can be grouped by this column, from its header menu or a TableToolbar. Defaults to false. */
  groupable?: boolean;
  /**
   * The order this column's groups take, as the values they gather by
   * (`['Revenue', 'Cost of sales', 'Expenses']`): the groups listed come
   * first, in this order whichever way the column sorts, and any others
   * follow in the column's own order. A `status` column already groups in
   * its options' order.
   */
  groupOrder?: string[];
  /**
   * The calculation a group row shows in this column, and the totals
   * footer's starting pick: `sum`, `avg`, `min`, `max`, `count`,
   * `countDistinct` or `range`, formatted through the column's type, or a
   * function of the column's values returning what to show.
   */
  aggregate?: DataTableAggregate | ((values: DataTableValue[], rows: R[]) => React.ReactNode);
}

/** The calculations a column's `aggregate` can name. */
export type DataTableAggregate = Aggregate;

/** One saved setup of a table: its sorts, filters, search, columns, pinning, widths, grouping, density and page size. Selection, the page and open details are the session, never part of a view. */
export type DataTableView = TableView;

/** Every calculation the totals footer offers, `none` included. */
export type DataTableTotal = Total;

/** The types a column can be; see `DataTableColumn.type`. */
export type DataTableColumnType = ColumnType;

/** How a typed column formats its values. */
export type DataTableColumnFormat = ColumnFormat;

/** One filter condition on one column, as the table and TableToolbar share it. */
export type DataTableFilter = Filter;

/** The operators a filter can use, across the filter kinds. */
export type DataTableFilterOperator = FilterOperator;

/** Every word a filter shows or announces, each defaulting to English. */
export type DataTableFilterLabels = FilterLabels;

/** The editor kinds a column's `editor` can name, each composed from the library's own field. */
export type DataTableEditorKind = CellEditorKind;

/** Any value a cell can hold. */
export type DataTableValue = CellValue;

/** One choice of a `select`, `multiselect` or `combobox` editor. */
export interface DataTableOption {
  /** The value stored in the row. */
  value: string;
  /** What the cell and the list show. */
  label: string;
  /** For a `status` column, the status role its Badge takes. Defaults to `neutral`. */
  status?: StatusRole;
  /** A mark beside the label: before it in the cell, its group's row and a select editor, after it in the filter's list, whose rows start with a checkbox. A Material Symbol by name, or a node such as a company's logo or an `Icon` at size `500`. Decorative: the label names it. */
  icon?: string | React.ReactNode;
}

/** What a custom editor is handed. */
export interface DataTableEditorContext<R extends DataTableRow = DataTableRow> {
  /** The draft value. */
  value: DataTableValue;
  /** Changes the draft. */
  setValue: (value: DataTableValue) => void;
  /** Saves the draft, or the value given. */
  commit: (value?: DataTableValue) => void;
  /** Ends the edit without saving. */
  cancel: () => void;
  /** The row being edited. */
  row: R;
  /** The size to draw the editor at: always `compact`, the size every built-in editor takes, whatever the table's density. */
  size: 'default' | 'compact';
  /** The editor's accessible name. */
  label: string;
  /** The validation message, when the draft does not pass. */
  error?: string;
}

/** One saved cell, as `onCellEdit` hears it. */
export interface DataTableCellEdit<R extends DataTableRow = DataTableRow> {
  /** The row, as it was before the edit. */
  row: R;
  /** The column's key. */
  key: string;
  /** The new value. */
  value: DataTableValue;
  /** The value before the edit. */
  previous: DataTableValue;
}

/** One saved row, as `onRowEdit` hears it. */
export interface DataTableRowEdit<R extends DataTableRow = DataTableRow> {
  /** The row, as it was before the edit. */
  row: R;
  /** The changed values, by column key. */
  values: Record<string, DataTableValue>;
  /** The changed columns' values before the edit. */
  previous: Record<string, DataTableValue>;
}

/**
 * How a cell's text fits its width: `wrap` breaks onto as many lines as it
 * needs; `nowrap` stays on one line and runs on; `truncate` stays on one
 * line and ends in an ellipsis, with the full text as the cell's tooltip;
 * `lines-2` wraps onto two lines at most, then ends in an ellipsis.
 */
export type DataTableCellText = 'wrap' | 'nowrap' | 'truncate' | 'lines-2';

export interface DataTableRow {
  /** Unique row identifier. */
  id: string;
  /** Raw values keyed by column key — used for sorting, searching, and default rendering. */
  values: Record<string, DataTableValue>;
}

export interface DataTableSort {
  /** The column being sorted. */
  key: string;
  /** Sort direction. */
  direction: 'asc' | 'desc';
}

/** One action a row offers in its actions column. */
export interface DataTableRowAction {
  /** Stable id for the action. */
  id: string;
  /** What the action does, as its accessible name and its tooltip or menu label. */
  label: string;
  /** Material Symbol name (string) or custom element. */
  icon?: React.ReactNode;
  /** Runs the action. */
  onSelect: () => void;
  /** Shows the action as its own button rather than in the More menu. Defaults to false. */
  inline?: boolean;
  /** Marks a dangerous or irreversible action, drawn in the destructive colour in the menu. */
  destructive?: boolean;
  /** Whether the action is unavailable for this row. */
  disabled?: boolean;
}

/** Columns pinned to either edge, by column key, in order from that edge. */
export interface DataTableColumnPinning {
  /** Keys pinned to the start edge, outermost first. */
  start?: string[];
  /** Keys pinned to the end edge, outermost first. */
  end?: string[];
}

/** Every word the column and row controls show or announce, each defaulting to English. */
/** Every word the table shows while rows load or fail to, each defaulting to English. */
export interface DataTableLoadLabels {
  /** The skeleton rows' name, and the refetch line's. */
  loading: string;
  /** The loading row that ends the rows while `hasMore` fetches the next batch. */
  loadingMore: string;
  /** The title of a failed load, in the error state and the Banner. */
  errorTitle: string;
  /** The button that calls `onRetry`. */
  retry: string;
}

export interface DataTableColumnLabels {
  /** Accessible name of a column's menu button, given the header text. */
  menu: (header: string) => string;
  /** Name of the info button a column with `help` shows. */
  help: (header: string) => string;
  /** Menu item: sort the column ascending. */
  sortAscending: string;
  /** Menu item: sort the column descending. */
  sortDescending: string;
  /** Menu item: clear the sort. */
  clearSort: string;
  /** Menu item, with `multiSort`: add the column after the current sorts. */
  addToSort: string;
  /** Menu item, with several sorts: take the column out of the sort and keep the others. */
  removeFromSort: string;
  /** Menu item: pin the column to the start edge. */
  pinStart: string;
  /** Menu item: pin the column to the end edge. */
  pinEnd: string;
  /** Menu item: unpin the column. */
  unpin: string;
  /** Menu item: move the column one place towards the start. */
  moveLeft: string;
  /** Menu item: move the column one place towards the end. */
  moveRight: string;
  /** Menu item: hide the column. */
  hide: string;
  /** Menu item: fit the column to its widest visible content. */
  fit: string;
  /** Menu item: put the column back to its starting width. */
  resetWidth: string;
  /** Accessible name of a row's move grip, given the row's name. */
  rowGrip: (rowName: string) => string;
  /** Accessible name of the move-grip column header. */
  rowGripColumn: string;
  /** The hidden header of the details column. */
  detailsColumn: string;
  /** A row's details toggle, given the row's name and whether its details are showing. */
  toggleDetails: (rowName: string, expanded: boolean) => string;
  /** Accessible name of the actions column header. */
  actionsColumn: string;
  /** Accessible name of a row's More menu button, given the row's name. */
  moreActions: (rowName: string) => string;
  /** Accessible name of a row's inline action button, given the action's label and the row's name, so each reads apart from the same action on other rows. Its tooltip stays the action's label. */
  rowAction: (actionLabel: string, rowName: string) => string;
  /** Announced after a column moves, given its header, its new position and the column count. */
  movedColumn: (header: string, position: number, count: number) => string;
  /** Announced after a row moves, given its name, its new position and the row count. */
  movedRow: (rowName: string, position: number, count: number) => string;
  /** Announced after a column is pinned, given its header and the edge. */
  pinnedColumn: (header: string, edge: 'start' | 'end') => string;
  /** Announced after a column is unpinned, given its header. */
  unpinnedColumn: (header: string) => string;
  /** Announced after a column is hidden, given its header. */
  hiddenColumn: (header: string) => string;
  /** Announced after a column is resized, given its header and the new width in pixels. */
  resizedColumn: (header: string, width: number) => string;
  /** Accessible name of a cell's editor, given the column's header and the row's name. */
  editField: (header: string, rowName: string) => string;
  /** Accessible name of a cell's hover edit button, in cell mode, given the column's header and the row's name. */
  editCell: (header: string, rowName: string) => string;
  /** How a `checkbox` column's checked cell is read. */
  checkedValue: string;
  /** How a `checkbox` column's unchecked cell is read. */
  uncheckedValue: string;
  /** The count a `tags` cell shows for the tags it folds away, given how many. */
  moreValues: (count: number) => string;
  /** Menu item: group the table by the column. */
  groupBy: string;
  /** Menu item: stop grouping, on the grouped column. */
  ungroup: string;
  /** A group row's toggle, given the group's value, its row count and whether it is open. */
  groupToggle: (value: string, count: number, expanded: boolean) => string;
  /** A group row's row count, given how many. */
  groupCount: (count: number) => string;
  /** The group of rows with no value in the grouped column. */
  emptyGroup: string;
  /** Selects every row in a group, given the group's value. */
  selectGroup: (value: string) => string;
  /** The totals footer's prompt on a column with no calculation picked. */
  calculate: string;
  /** The totals footer's menu button, given the column's header. */
  totalsMenu: (header: string) => string;
  /** A picked footer cell's name, given the column's header, the calculation and its result, so it says which column it totals. */
  totalsValue: (header: string, calculation: string, value: string) => string;
  /** Each calculation's name, as the footer's menu and its caption read it. */
  totals: Record<DataTableTotal, string>;
  /** The word that leads a totals row whose cells all use one calculation, at the row's start, when its first column totals nothing itself: "Total" for a sum, else the calculation's name. */
  totalsLead: (calculation: DataTableTotal, name: string) => string;
  /** Accessible name of a row's Edit button, with `editMode="row"`, given the row's name. */
  editRow: (rowName: string) => string;
  /** Accessible name of a row's Save button while it edits, given the row's name. */
  saveRow: (rowName: string) => string;
  /** Accessible name of a row's Cancel button while it edits, given the row's name. */
  cancelRow: (rowName: string) => string;
  /** Announced, assertively, when a save fails and the value rolls back, given the column's header and the row's name. */
  saveFailed: (header: string, rowName: string) => string;
  /** The message a `duration` editor shows when what was typed is not a duration, given the column's header. */
  invalidDuration: (header: string) => string;
}

const DEFAULT_COLUMN_LABELS: DataTableColumnLabels = {
  menu: (header) => `${header} column options`,
  help: (header) => `About ${header}`,
  sortAscending: 'Sort ascending',
  sortDescending: 'Sort descending',
  clearSort: 'Clear sort',
  addToSort: 'Add to sort',
  removeFromSort: 'Remove from sort',
  pinStart: 'Pin to start',
  pinEnd: 'Pin to end',
  unpin: 'Unpin',
  moveLeft: 'Move left',
  moveRight: 'Move right',
  hide: 'Hide column',
  fit: 'Fit to content',
  resetWidth: 'Reset width',
  rowGrip: (rowName) => `Move ${rowName}`,
  rowGripColumn: 'Reorder',
  detailsColumn: 'Details',
  toggleDetails: (rowName, expanded) => `${expanded ? 'Hide' : 'Show'} details for ${rowName}`,
  actionsColumn: 'Actions',
  moreActions: (rowName) => `More actions for ${rowName}`,
  rowAction: (actionLabel, rowName) => `${actionLabel}, ${rowName}`,
  movedColumn: (header, position, count) => `${header} moved to column ${position} of ${count}`,
  movedRow: (rowName, position, count) => `${rowName} moved to row ${position} of ${count}`,
  pinnedColumn: (header, edge) => `${header} pinned to the ${edge}`,
  unpinnedColumn: (header) => `${header} unpinned`,
  hiddenColumn: (header) => `${header} hidden`,
  resizedColumn: (header, width) => `${header}, ${width} pixels`,
  editField: (header, rowName) => `${header}, ${rowName}`,
  editCell: (header, rowName) => `Edit ${header}, ${rowName}`,
  checkedValue: 'Yes',
  uncheckedValue: 'No',
  moreValues: (count) => `+${count}`,
  groupBy: 'Group by this column',
  ungroup: 'Ungroup',
  groupToggle: (value, count, expanded) =>
    `${value}, ${count} row${count === 1 ? '' : 's'}, ${expanded ? 'expanded' : 'collapsed'}`,
  groupCount: (count) => String(count),
  emptyGroup: 'No value',
  selectGroup: (value) => `Select every row in ${value}`,
  calculate: 'Calculate',
  totalsMenu: (header) => `Calculate ${header}`,
  totalsValue: (header, calculation, value) => `${header}, ${calculation} ${value}`,
  totalsLead: (calculation, name) => (calculation === 'sum' ? 'Total' : name),
  totals: {
    none: 'None',
    count: 'Count',
    countDistinct: 'Unique',
    empty: 'Empty',
    filled: 'Filled',
    percentEmpty: 'Percent empty',
    sum: 'Sum',
    avg: 'Average',
    min: 'Min',
    max: 'Max',
    range: 'Range',
  },
  editRow: (rowName) => `Edit ${rowName}`,
  saveRow: (rowName) => `Save ${rowName}`,
  cancelRow: (rowName) => `Cancel editing ${rowName}`,
  saveFailed: (header, rowName) => `${header} for ${rowName} was not saved. The value is back to what it was.`,
  invalidDuration: (header) => `Enter ${header.toLowerCase()} as hours and minutes, such as 1:30 or 1.5`,
};

/** The key a row's filler cell is drawn under, among its columns' keys: never a column's own. */
const FILLER_KEY = '\u0000ds-data-table-filler';

/** The width of the selection and row-grip columns: the control height of a compact row plus its padding. */
const UTILITY_COLUMN_WIDTH = 40;
/** The width of the first utility column when it hangs as the outer control: a step narrower than the 40px of room a page gives it, so the row's tile always stops short of the page's edge. Table.css draws the same figure. */
const OUTER_CONTROL_WIDTH = 32;
/** How far one keyboard resize step moves a column edge. */
const RESIZE_STEP = 16;
/** The fewest pixels of label a column keeps when it sets no `minWidth`: two letters and an ellipsis. */
const LABEL_MIN_WIDTH = 40;
/** The header controls' widths, in the base theme: the sort glyph and the compact menu button, each with its gap. */
const SORT_GLYPH_WIDTH = 24;
/** Past this many rows, an unpaged table draws only the rows in view. */
const VIRTUAL_THRESHOLD = 200;
/** A virtualised table's frame height when `maxHeight` does not set one, and the height its first screen is drawn for on the server. */
const VIRTUAL_HEIGHT = 640;
/** A row's height before it is measured: a single line of body text at each density, with the cell padding. */
const ESTIMATED_ROW_HEIGHT = { default: 52, compact: 40 } as const;
/** Rows drawn past each edge of the view, so a quick scroll never shows a gap. */
const VIRTUAL_OVERSCAN = 8;

/** The rank a header shows beside its sort glyph while several columns sort. */
const SORT_RANK_WIDTH = 12;
const MENU_BUTTON_WIDTH = 36;
/** A filtered header's mark, the filter glyph with its gap. */
const FILTER_MARK_WIDTH = 24;
/** An editor's inset inside its cell (`--padding-100`). */
const EDITOR_INSET = 4;
/** A cell's inline padding at each density (`--padding-400`, `--padding-300`). */
const CELL_PADDING = { default: 16, compact: 12 } as const;
/** The widest a truncating column with no declared width starts: measured
    naturally it would be as wide as its longest text, which is what
    truncating exists to stop. */
const TRUNCATE_START_WIDTH = 320;

/** A column's declared width in pixels, when it states one (`200px` or a number). */
const declaredPixels = (width: string | number | undefined): number | undefined => {
  if (typeof width === 'number') return width;
  const match = width?.trim().match(/^(\d+(?:\.\d+)?)px$/);
  return match ? Number(match[1]) : undefined;
};

/* One collator per locale for every text comparison: `localeCompare` with
   options builds a new one per call, which a sort of thousands of rows feels.
   The table's locale decides the order (ä sorts with a in German, after z in
   Swedish), so the server and the browser sort alike. */
const textCollator = (locale: string) =>
  new Intl.Collator(locale, { numeric: true, sensitivity: 'base' });

/** Compare two raw values: numbers numerically, everything else as text in the collator's order. */
const valueComparator =
  (collator: Intl.Collator) =>
  (a: DataTableValue, b: DataTableValue): number => {
    if (a == null && b == null) return 0;
    if (a == null) return -1;
    if (b == null) return 1;
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
    return collator.compare(String(a), String(b));
  };

/*
 * The engine. TanStack Table runs the row model: the search, the sort and
 * the selection state, while rift draws every pixel through Table. Nothing
 * of TanStack's reaches the public API (every type here is rift's own), so
 * its major version is an implementation detail. The features object is
 * built once at module scope, as TanStack requires, and holds only what
 * this table uses. Paging slices the sorted rows here rather than through
 * the engine's paginated model: the page is clamped to the filtered count
 * within the same render (a filter that leaves fewer pages shows the last
 * one at once), which the engine's model cannot do from its state alone.
 */
/* Each row's searchable text, built the first time a search reaches it and
   kept for that array of rows: a keystroke then looks through text, not
   through every value of every row. */
const SEARCH_TEXT = new WeakMap<object, WeakMap<object, string>>();
const searchTextOf = (rows: readonly DataTableRow[], row: DataTableRow) => {
  let texts = SEARCH_TEXT.get(rows);
  if (!texts) SEARCH_TEXT.set(rows, (texts = new WeakMap()));
  let text = texts.get(row);
  if (text === undefined) {
    text = Object.values(row.values)
      .filter((cell) => cell != null)
      .map(String)
      .join('\u0000')
      .toLowerCase();
    texts.set(row, text);
  }
  return text;
};

const ENGINE_FEATURES = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  columnFilteringFeature,
  globalFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  rowSelectionFeature,
  columnOrderingFeature,
  columnPinningFeature,
  columnVisibilityFeature,
});

/**
 * One piece of state a consumer can own: the controlled value when given,
 * else internal state seeded from the default; the setter updates the
 * internal copy when uncontrolled and always reports the next value.
 */
function useControllable<T>(value: T | undefined, defaultValue: T, onChange?: (next: T) => void) {
  const [internal, setInternal] = useState<T>(defaultValue);
  const current = value !== undefined ? value : internal;
  const set = (next: T) => {
    if (value === undefined) setInternal(next);
    onChange?.(next);
  };
  return [current, set] as const;
}

/** The text a column is announced and named by: its header when that is a string, else its key. */
const headerText = (col: { key: string; header: React.ReactNode }) =>
  typeof col.header === 'string' ? col.header : col.key;

/** Props owned by DataTable itself — everything else falls through to the root element. */
type DataTableOwnProps<R extends DataTableRow = DataTableRow> = {
  /** Column definitions. */
  columns: DataTableColumn<R>[];
  /** Row data, as raw values the table can sort and search. */
  rows: R[];
  /** Rows per page, for controlled use (or as a fixed setting). Setting this or `defaultPageSize` turns on the built-in pagination. */
  pageSize?: number;
  /** Rows per page to start with, for uncontrolled use; `pageSizeOptions` then lets the reader change it. */
  defaultPageSize?: number;
  /** Fires with the new page size when the reader picks one from `pageSizeOptions`. */
  onPageSizeChange?: (pageSize: number) => void;
  /** The page sizes the footer offers in a Rows per page picker. Leave unset for no picker. */
  pageSizeOptions?: number[];
  /** The current page, counting from 1, for controlled use. Pair with `onPageChange`. A page past the last shows the last, and one below 1 shows the first. */
  page?: number;
  /** The page to start on, counting from 1, for uncontrolled use. */
  defaultPage?: number;
  /** Fires with the new page, counting from 1: from the pager, and back to 1 when a search, filter, sort or page size change starts over. */
  onPageChange?: (page: number) => void;
  /** The page size picker's label. Defaults to "Rows per page". */
  pageSizeLabel?: string;
  /**
   * How the table reads when it is narrower than a phone (its own width,
   * under `BREAKPOINT_PHONE_PX`, so a table in a narrow panel counts):
   * `scroll` keeps the rows and scrolls sideways with the row header
   * pinned; `stack` draws each row as a card, its row header as the title
   * and every other column as a label and value pair. Defaults to `scroll`.
   */
  phoneLayout?: 'scroll' | 'stack';
  /** Adds a checkbox column with a select-all header. */
  selectable?: boolean;
  /** Selected row ids for controlled use. Pair with `onSelectionChange`. */
  selectedIds?: string[];
  /** Initially selected row ids for uncontrolled use. */
  defaultSelectedIds?: string[];
  /** Fires with the full list of selected row ids after every change. */
  onSelectionChange?: (ids: string[]) => void;
  /** Sort state for controlled use. Pair with `onSortChange`; `null` means unsorted. */
  sort?: DataTableSort | null;
  /** Initial sort state for uncontrolled use. */
  defaultSort?: DataTableSort;
  /** Fires with the new sort state — `null` when a third click clears the sort. */
  onSortChange?: (sort: DataTableSort | null) => void;
  /** Every sort, first sort first, for controlled use: the several-column form of `sort`, and wins over it when both are given. Pair with `onSortsChange`. */
  sorts?: DataTableSort[];
  /** Initial sorts for uncontrolled use. */
  defaultSorts?: DataTableSort[];
  /** Fires with every sort after one changes, first sort first. `onSortChange` fires too, with the first or `null`. */
  onSortsChange?: (sorts: DataTableSort[]) => void;
  /** The link component a `link` column's cells and `rowHref` render through, so the app's router handles them. Defaults to the nearest `LinkProvider`'s, else a plain anchor. */
  linkComponent?: LinkComponent;
  /**
   * Makes each row a link to the address it returns. The row header's content
   * (the `rowHeader` column, else the first column shown) becomes the link,
   * so a keyboard and a screen reader reach it as one, and a click anywhere
   * else on the row follows it, except on the row's own controls or while
   * text is being selected. A row it returns `undefined` for stays plain. A
   * row header's `render` should not draw a link of its own alongside it.
   */
  rowHref?: (row: R) => string | undefined;
  /**
   * Makes each row open something in place (a drawer, a dialog) instead of
   * navigating: the row header's content becomes a button that calls it, and
   * a click anywhere else on the row presses that button, except on the
   * row's own controls. `rowHref` wins on a row both give an action.
   */
  onRowClick?: (row: R) => void;
  /**
   * Draws only the rows in view, so a table of thousands scrolls as
   * smoothly as one of ten. `auto` (the default) does it for an unpaged,
   * ungrouped table of more than 200 rows; `true` always; `false` never.
   * A virtualised table scrolls inside its frame (`maxHeight`, 640px when
   * unset), keeps its header in view, and still sends its first screen of
   * rows in the server's HTML.
   */
  virtualize?: boolean | 'auto';
  /** Called when the reader scrolls near the end of the rows while `hasMore` is set, to fetch the next batch. Called once per batch: append the rows and it can fire again. */
  onLoadMore?: () => void;
  /** Whether more rows can be fetched: shows a loading row at the end and calls `onLoadMore` as it comes into view. */
  hasMore?: boolean;
  /**
   * Hands sorting, filtering, search and paging to the host, for a table
   * whose rows live on a server. The table stops doing them itself and
   * reports every change through its pairs (`onSortsChange`,
   * `onFiltersChange`, `onSearchChange`, `onPageChange`,
   * `onPageSizeChange`); pass back `rows` already sorted, filtered and
   * paged. Totals, grouping and Select all work over the rows given, and
   * Select all N from a TableToolbar selects every match as a query.
   */
  manual?: boolean;
  /** Every row that matches on the server, in `manual` mode: drives the pager, the result count and Select all N. Defaults to the rows given. */
  rowCount?: number;
  /** Whether rows are being fetched. With no rows yet the body shows skeleton rows; with rows on screen they stay, dimmed and inert, under a thin progress line, so the table never blanks. */
  loading?: boolean;
  /** A failed load's message. With no rows it replaces the body with an error state and the footer's count and paging are left out; over rows already on screen it shows as a Banner above them. Pair with `onRetry`. */
  error?: string;
  /** Called by the error state's Try again button. Without it the error shows with no button. */
  onRetry?: () => void;
  /** The words of loading and failed loads, merged over their English defaults: the skeleton rows' name, the loading row, a failed load's title and its retry button. */
  loadLabels?: Partial<DataTableLoadLabels>;
  /** Renders a row's details: adds a chevron column, and an opened row shows this beneath it, across the table's width. Rendered only once opened. */
  renderDetail?: (row: R) => React.ReactNode;
  /** The ids of the rows whose details are open, for controlled use. Pair with `onExpandedIdsChange`. */
  expandedIds?: string[];
  /** The rows open to begin with, for uncontrolled use. */
  defaultExpandedIds?: string[];
  /** Fires with the open rows' ids after one opens or closes. */
  onExpandedIdsChange?: (ids: string[]) => void;
  /** Whether several rows' details can be open at once (`multiple`, the default) or opening one closes the rest (`single`). */
  expandMode?: 'multiple' | 'single';
  /** Fires with the table's setup as a view whenever any part of it changes, so a host can keep the reader's last view. */
  onViewChange?: (view: DataTableView) => void;
  /**
   * The whole setup in one value (sorts, filters, search, grouping, hidden and
   * ordered columns, pins, widths, density, page size), for controlled use:
   * whenever it changes the table shows it, so one piece of state outside the
   * table, a chat's card or a saved link, can set every part at once. A part it
   * leaves out falls back to the table's opening setup. Pair with
   * `onViewChange`, and hand back what it reports, so the reader's own changes
   * stay.
   */
  view?: DataTableView;
  /** The setup to start with, for uncontrolled use: the table's first render, the server's HTML too, is already this view. */
  defaultView?: DataTableView;
  /** The column keys the rows are grouped by, for controlled use; this milestone draws the first. Pair with `onGroupingChange`. */
  grouping?: string[];
  /** The grouping to start with, for uncontrolled use. */
  defaultGrouping?: string[];
  /** Fires with the new grouping, from a header menu or a TableToolbar. */
  onGroupingChange?: (grouping: string[]) => void;
  /** Adds a totals row to the table's foot, sticky at its bottom edge: each cell a menu picking its calculation over every matching row. */
  totalsRow?: boolean;
  /** The name the table's app controls register under inside an AppControlsProvider (`orders` gives `orders.page`, `orders.selection`), so an app's assistant can set its page, rows per page, groups, totals, end pins, widths and selection. Defaults to the caption, written as a slug, else `table`. */
  appControlsId?: string;
  /** Each column's footer calculation, by key, for controlled use. A column left out shows its `aggregate`, or nothing. Pair with `onTotalsChange`. */
  totals?: Record<string, DataTableTotal>;
  /** The footer calculations to start with, for uncontrolled use. */
  defaultTotals?: Record<string, DataTableTotal>;
  /** Fires with every footer calculation after one is picked. */
  onTotalsChange?: (totals: Record<string, DataTableTotal>) => void;
  /** Lets the table sort by several columns: Shift-click a header, or pick Add to sort from its menu, to add the column after the current sorts. Each sorted header shows its rank while more than one sorts. */
  multiSort?: boolean;
  /** Shows the built-in search field, matching against every column's raw value. */
  searchable?: boolean;
  /** Placeholder for the search field. */
  searchPlaceholder?: string;
  /**
   * The table's own control bar, drawn in the frame's head beside the
   * search field. Pass `<TableToolbar />` for the standard one (search,
   * filters as chips, the Columns panel, the density switch and the result
   * count, reading and setting this table's state with no props), so the
   * controls sit in the table rather than in a row above it; any other node
   * is a slot for controls of your own.
   */
  toolbar?: React.ReactNode;
  /**
   * The table's density, and the controls' with it: `default` rows with the
   * search field and pager at the default row-control height, `compact` rows
   * with both at the compact one. Controls inside the rows (checkboxes, grips,
   * menu and action buttons) stay compact at either density, so a row's
   * height is its text's. Defaults to `default`. Unlike a static size, it is
   * state the reader can change from a TableToolbar's density switch: passing
   * it controls that state, paired with `defaultSize` and `onSizeChange`.
   */
  size?: 'default' | 'compact';
  /** Alternating row backgrounds, passed through to the underlying Table. */
  striped?: boolean;
  /** Accessible caption for the underlying table (visually hidden). */
  caption?: string;
  /** What to render when no rows match — defaults to a built-in empty state. */
  emptyState?: React.ReactNode;
  /**
   * Another view of the same rows, drawn in place of the table, its pager and its empty state while the toolbar stays: a timeline, a board or a calendar that the search, the filters and the command still narrow. Render a component that reads the matching rows with `useDataTable()` (`matchingIds`), so both views always show the same rows. Unset, the table draws its rows.
   */
  body?: React.ReactNode;
  /** Accessible name of the select-all checkbox in the header, shown with `selectable`. */
  selectAllLabel?: string;
  /**
   * Accessible name of a row's checkbox, given the row. Defaults to "Select"
   * followed by the value of the `rowHeader` column (else the first column),
   * and to "Select row" with the id only when that value is empty.
   */
  selectRowLabel?: (row: R) => string;
  /**
   * Accessible name of a sortable header's button, given the column's header
   * text (its `key` when the header is not a string) and its current sort
   * direction, `null` when unsorted. Defaults to the header text alone: the
   * sort state is the header's `aria-sort`, so naming it here too would read
   * it twice.
   */
  sortLabel?: (header: string, direction: DataTableSort['direction'] | null) => string;
  /** Announced when the sort changes, given the header text and the new direction, `null` when cleared. Defaults to "Sorted by Name, ascending" or "Sort cleared". */
  sortAnnouncement?: (header: string, direction: DataTableSort['direction'] | null) => string;
  /** With several sorts, names a header's sort button after the first: given the `sortLabel` name, its rank and its direction. Defaults to "Owner, sort 2, ascending". The first sort's header carries `aria-sort` instead. */
  sortRankLabel?: (name: string, rank: number, direction: DataTableSort['direction']) => string;
  /** Announced when the page changes, given the page, the page count, the first and last row shown and the total. Defaults to "Page 2 of 7, rows 21 to 40 of 140". */
  pageAnnouncement?: (page: number, pageCount: number, first: number, last: number, total: number) => string;
  /** Footer count of the rows that match, given the count. Defaults to "1 result" or "N results". */
  resultsLabel?: (count: number) => string;
  /** Footer count shown instead of the results while rows are selected, given the count. Defaults to "N selected". */
  selectedLabel?: (count: number) => string;
  /**
   * The built-in pager's words, merged over its English defaults: the arrows'
   * names ("Previous page", "Next page"), the readout ("Page 2 of 4") and the
   * landmark's name ("Pagination"). The pager follows the table's `size`:
   * numbered pages at the default size (named by `pageLabel`), a "Page X of Y"
   * readout when compact (`readoutLabel`).
   */
  paginationLabels?: Pick<PaginationProps, 'previousLabel' | 'nextLabel' | 'pageLabel' | 'readoutLabel' | 'aria-label'>;
  /**
   * The built-in empty state's words, merged over its English defaults
   * ("No matching rows", "Adjust the search or filters and try again.").
   * Ignored when `emptyState` replaces the whole node.
   */
  emptyStateLabels?: Partial<Pick<EmptyStateProps, 'title' | 'description'>>;
  /** Lets every column be resized by dragging its header's edge, double-clicking it to fit, or Alt+Left and Alt+Right on a focused header. A column's own `resizable` wins. */
  resizableColumns?: boolean;
  /** Shares the width a wide frame leaves over evenly among the columns, in place of one gap before the columns pinned to the end edge. A column pinned to the end, or with a `maxWidth`, keeps its own width. Once the reader resizes a column, every width holds as it stood. Read when a column is resizable or pinned; a table the browser lays out already fills its frame. */
  spreadColumns?: boolean;
  /** Lets every column be moved by dragging its header, from its menu, or Ctrl+Shift+Left and Ctrl+Shift+Right on a focused header. A column's own `reorderable` wins. */
  reorderableColumns?: boolean;
  /** Adds a menu to every header: sort, pin, move, hide, fit and reset, as each column allows. Opened from the header's options button, Alt+Down, Shift+F10 or a right-click. */
  columnMenu?: boolean;
  /** Adds a grip at each row's start to drag it up or down, or move it with Alt+Up and Alt+Down. Off while a sort is active, since the sort owns the order. */
  reorderableRows?: boolean;
  /**
   * Keeps the header in view while the rows scroll past it. In a table with a
   * frame of its own (`maxHeight`, or a virtualised table) it holds at the
   * frame's top; otherwise it holds against the page's scroll, under whatever
   * the host pins over the page (AppLayout's app bar, through
   * `--ds-sticky-top`), and never further than the table's last row. On by
   * default; stacked phone cards have no header to hold.
   */
  stickyHeader?: boolean;
  /**
   * Keeps the table's foot (the totals row) in view at the bottom of the
   * screen while the table runs past it, against the page's scroll, and never
   * above the table's first row. A table with a frame of its own already holds
   * its totals at the frame's foot. Takes effect with `totalsRow`.
   */
  stickyFooter?: boolean;
  /** The table's tallest height before its body scrolls inside its frame (any CSS length, or pixels). */
  maxHeight?: number | string;
  /**
   * How the keyboard moves through the table. `table` keeps every control in
   * the Tab order, as a reading table does; `grid` makes the table one Tab
   * stop with arrow-key focus across its cells. Defaults to `grid` when any
   * column or row control is on, else `table`.
   */
  navigation?: 'table' | 'grid';
  /** Column widths in pixels, by key, for controlled use. Fires `onColumnWidthsChange` once per resize, on release. */
  columnWidths?: Record<string, number>;
  /** Starting column widths in pixels, by key, for uncontrolled use. Columns not listed take their natural width. */
  defaultColumnWidths?: Record<string, number>;
  /** Fires with every column's width after a resize, a fit or a reset. */
  onColumnWidthsChange?: (widths: Record<string, number>) => void;
  /** Column keys in display order, for controlled use. Keys left out keep their declared order after the listed ones. */
  columnOrder?: string[];
  /** Starting column order, for uncontrolled use. */
  defaultColumnOrder?: string[];
  /** Fires with the full column order after a move. */
  onColumnOrderChange?: (order: string[]) => void;
  /** Columns pinned to each edge, for controlled use. */
  columnPinning?: DataTableColumnPinning;
  /** Starting pins, for uncontrolled use; merged with each column's own `pin`. */
  defaultColumnPinning?: DataTableColumnPinning;
  /** Fires with the pins after a column is pinned or unpinned. */
  onColumnPinningChange?: (pinning: DataTableColumnPinning) => void;
  /** Hidden column keys, for controlled use. */
  hiddenColumns?: string[];
  /** Starting hidden keys, for uncontrolled use; merged with each column's `defaultHidden`. */
  defaultHiddenColumns?: string[];
  /** Fires with every hidden key after a column is hidden or shown. */
  onHiddenColumnsChange?: (hidden: string[]) => void;
  /** Row ids in display order, for controlled use, applied while no sort is active. Rows left out keep their given order after the listed ones. */
  rowOrder?: string[];
  /** Starting row order, for uncontrolled use. */
  defaultRowOrder?: string[];
  /** Fires with the full row order after a row moves. */
  onRowOrderChange?: (order: string[]) => void;
  /**
   * Lets a row of a grouped table be dragged, or moved with Alt+Up and Alt+Down, with `reorderableRows`: within its group it takes its new place (`onRowOrderChange`), and moved in among another group's rows it fires this with that group's value and the order it would have. The host owns the move: change the row's value in the grouped column to make it, or leave it to refuse. Without this, a grouped table's rows hold their place, since the grouping owns the order.
   */
  onRowGroupChange?: (move: { rowId: string; group: string; order: string[] }) => void;
  /** The column and row controls' words, merged over their English defaults. */
  columnLabels?: Partial<DataTableColumnLabels>;
  /** Draws a vertical line between columns, as well as the lines between rows. A frameless table draws none. */
  columnDividers?: boolean;
  /**
   * Draws the table with no frame, as Table's `frameless` does: no outline,
   * no header band and no column dividers, the first and last columns'
   * content flush with the page, and a hovered row lifted into a raised
   * tile that reaches past the columns. The page needs room for that reach
   * on both sides (`--padding-400`). Narrower than a phone (the table's own
   * width, under `BREAKPOINT_PHONE_PX`) it keeps its usual look.
   */
  frameless?: boolean;
  /**
   * Draws every mark in the table (an Avatar, an AvatarGroup, an Icon tile,
   * a PixelAvatar tile, a logo) as a true circle whatever the theme's radius,
   * through the shared mark hook, `--ds-mark-radius`, as Table's `roundMarks`
   * does. A wide picture is not a mark and keeps its corners.
   */
  roundMarks?: boolean;
  /**
   * With `frameless`, hangs the first utility column (the row grip of
   * `reorderableRows`, else the checkbox of `selectable`) as the row's outer
   * control: inside the tile's start, showing on hover, on keyboard focus,
   * when checked, or while any row is selected. The page needs 40px of room
   * on the table's start side for it: the control takes 32px, so the tile
   * stops short of the page's edge.
   */
  outerControl?: boolean;
  /** How every cell's text fits unless its column says otherwise: `wrap` (the default), `nowrap`, `truncate` or `lines-2`. */
  cellText?: DataTableCellText;
  /** The actions a row offers, in an actions column that sticks to the end edge: inline ones as icon buttons, the rest in a More menu. */
  rowActions?: (row: R) => DataTableRowAction[];
  /**
   * How editable cells edit: `cell` (the default) edits one cell at a time,
   * started with Enter, F2, a typed character or a double click; `row` adds an
   * Edit button to each row that opens every editable cell of the row at
   * once, with Save and Cancel.
   */
  editMode?: 'cell' | 'row';
  /**
   * Saves one edited cell. Rows stay the record: update them from here. Return
   * a promise to have the cell show the new value as pending until it
   * settles; a rejection rolls the cell back and announces the failure.
   */
  onCellEdit?: (edit: DataTableCellEdit<R>) => void | Promise<unknown>;
  /** Saves one edited row with `editMode="row"`, its changed values together. Without it, each changed cell goes to `onCellEdit`. */
  onRowEdit?: (edit: DataTableRowEdit<R>) => void | Promise<unknown>;
  /**
   * Adds a row: shows an Add row button under the table, which calls this.
   * Rows stay the record, so add the new row to `rows` from here, and return
   * its id (or a promise of it) to move focus to the new row's first editable
   * cell (its Edit button with `editMode="row"`), on the page it lands on.
   */
  onRowAdd?: () => string | void | Promise<string | void>;
  /** The Add row button's words. Defaults to "Add row". */
  addRowLabel?: string;
  /** The filters, for controlled use: conditions on columns, joined with AND. Set from the header menus (with `columnMenu`) or a TableToolbar. */
  filters?: DataTableFilter[];
  /** Starting filters, for uncontrolled use. */
  defaultFilters?: DataTableFilter[];
  /** Fires with every filter after one is added, changed or removed. */
  onFiltersChange?: (filters: DataTableFilter[]) => void;
  /** The search text, for controlled use; the built-in search field and a TableToolbar's both set it. */
  search?: string;
  /** Starting search text, for uncontrolled use. */
  defaultSearch?: string;
  /** Fires with the search text as it changes. */
  onSearchChange?: (search: string) => void;
  /** Starting density, for uncontrolled use when a TableToolbar's density switch sets it; `size` controls it. */
  defaultSize?: 'default' | 'compact';
  /** Fires when a TableToolbar's density switch changes the density. */
  onSizeChange?: (size: 'default' | 'compact') => void;
  /** The filters' words, merged over their English defaults. */
  filterLabels?: Partial<DataTableFilterLabels>;
  /** When the inline actions show: on row hover and focus (the default, and always on a touch screen), or always. The More button shows at rest either way, and a row with only inline actions shows them at rest, so the column never reads as empty. */
  rowActionsVisibility?: 'hover' | 'always';
  /**
   * The BCP 47 locale the table formats and sorts in, such as `de-DE`: every
   * typed column without a `format.locale` of its own, and the order text
   * sorts in. Defaults to the nearest LocaleProvider's, else `en-US`.
   */
  locale?: string;
  /** Additional CSS classes */
  className?: string;
};

export interface DataTableProps<R extends DataTableRow = DataTableRow>
  extends DataTableOwnProps<R>, Omit<React.ComponentPropsWithRef<'div'>, keyof DataTableOwnProps<R>> {}

/**
 * DataTable is the wired version of Table: sorting on header click, a search
 * field, row selection with a select-all header, client-side pagination, and
 * an empty state — assembled from Table, Pagination, Checkbox, Input and
 * EmptyState so a working data view is one component, not an afternoon of
 * plumbing.
 *
 * Rows carry raw values rather than rendered nodes; a column's `render`
 * turns them into cells when text isn't enough. For server-driven data,
 * control `sort` and slot your own filters into `toolbar`.
 *
 * Generic over the row type, so a row may carry more than its `values` and
 * `render` reads it typed; the default is today's `DataTableRow`. The ref and
 * any unrecognised props reach the root element.
 */
/** A column with what its type sets filled in: its alignment, the editor it opens when editable, and the table's locale. */
function withType<R extends DataTableRow>(col: DataTableColumn<R>, locale: string): DataTableColumn<R> {
  if (!col.type) return col;
  const defaults = TYPE_DEFAULTS[col.type];
  const editable = col.editable !== undefined && col.editable !== false;
  return {
    ...col,
    align: col.align ?? defaults.align,
    editor: col.editor ?? (editable ? defaults.editor : undefined),
    format: { ...col.format, locale: col.format?.locale ?? locale },
  };
}

export function DataTable<R extends DataTableRow = DataTableRow>({
  columns: columnsProp,
  rows: rowsProp,
  pageSize: pageSizeProp,
  defaultPageSize,
  onPageSizeChange,
  pageSizeOptions,
  page: pageProp,
  defaultPage,
  onPageChange,
  pageSizeLabel = 'Rows per page',
  phoneLayout = 'scroll',
  selectable = false,
  selectedIds,
  defaultSelectedIds,
  onSelectionChange,
  sort,
  defaultSort,
  onSortChange,
  sorts: sortsProp,
  defaultSorts,
  onSortsChange,
  multiSort = false,
  onViewChange,
  view: viewProp,
  defaultView,
  virtualize = 'auto',
  onLoadMore,
  hasMore = false,
  renderDetail,
  expandedIds: expandedProp,
  defaultExpandedIds,
  onExpandedIdsChange,
  expandMode = 'multiple',
  grouping: groupingProp,
  defaultGrouping,
  onGroupingChange,
  totalsRow = false,
  appControlsId: appControlsIdProp,
  totals: totalsProp,
  defaultTotals,
  onTotalsChange,
  linkComponent,
  rowHref,
  onRowClick,
  searchable = false,
  searchPlaceholder = 'Search',
  toolbar,
  size: sizeProp,
  defaultSize,
  onSizeChange,
  filters: filtersProp,
  defaultFilters,
  onFiltersChange,
  search: searchProp,
  defaultSearch,
  onSearchChange,
  filterLabels: filterLabelsProp,
  striped = false,
  caption,
  emptyState,
  body,
  selectAllLabel = 'Select all rows on this page',
  selectRowLabel = (row: R) => {
    const nameKey = (columnsProp.find((col) => col.rowHeader) ?? columnsProp[0])?.key;
    const name = nameKey === undefined ? undefined : row.values[nameKey];
    return name == null || name === '' ? `Select row ${row.id}` : `Select ${name}`;
  },
  sortLabel = (header: string) => header,
  sortRankLabel = (name: string, rank: number, direction: DataTableSort['direction']) =>
    `${name}, sort ${rank}, ${direction === 'asc' ? 'ascending' : 'descending'}`,
  sortAnnouncement = (header: string, direction: DataTableSort['direction'] | null) =>
    direction === null ? 'Sort cleared' : `Sorted by ${header}, ${direction === 'asc' ? 'ascending' : 'descending'}`,
  pageAnnouncement: pageAnnouncementProp,
  resultsLabel: resultsLabelProp,
  selectedLabel: selectedLabelProp,
  paginationLabels,
  emptyStateLabels,
  resizableColumns = false,
  spreadColumns = false,
  reorderableColumns = false,
  columnMenu = false,
  reorderableRows = false,
  stickyHeader = true,
  stickyFooter = false,
  maxHeight,
  navigation,
  columnWidths,
  defaultColumnWidths,
  onColumnWidthsChange,
  columnOrder,
  defaultColumnOrder,
  onColumnOrderChange,
  columnPinning,
  defaultColumnPinning,
  onColumnPinningChange,
  hiddenColumns,
  defaultHiddenColumns,
  onHiddenColumnsChange,
  rowOrder,
  defaultRowOrder,
  onRowOrderChange,
  onRowGroupChange,
  columnLabels,
  columnDividers = false,
  frameless: framelessProp = false,
  roundMarks = false,
  outerControl = false,
  cellText = 'wrap',
  rowActions,
  rowActionsVisibility = 'hover',
  editMode = 'cell',
  onCellEdit,
  onRowEdit,
  onRowAdd,
  addRowLabel = 'Add row',
  manual = false,
  rowCount: rowCountProp,
  loading = false,
  error,
  onRetry,
  loadLabels,
  locale: localeProp,
  className = '',
  ref,
  ...rest
}: DataTableProps<R>) {
  /* Computed columns join each row's values once per rows array, so every
     read below (sort, search, filters, totals, groups) sees them. */
  const rows = useMemo(() => {
    const computed = columnsProp.filter((col) => col.compute);
    if (computed.length === 0) return rowsProp;
    return rowsProp.map((row) => {
      const values = { ...row.values };
      for (const col of computed) values[col.key] = col.compute!(values);
      return { ...row, values } as R;
    });
  }, [rowsProp, columnsProp]);
  const baseClass = 'ds-data-table';
  const locale = useLocale(localeProp);
  /* The counts' English defaults, their numbers grouped as the table's locale writes them. */
  const pageAnnouncement =
    pageAnnouncementProp ??
    ((page: number, pageCount: number, first: number, last: number, total: number) =>
      `Page ${formatCount(page, locale)} of ${formatCount(pageCount, locale)}, rows ${formatCount(first, locale)} to ${formatCount(last, locale)} of ${formatCount(total, locale)}`);
  const resultsLabel = resultsLabelProp ?? ((count: number) => `${formatCount(count, locale)} result${count === 1 ? '' : 's'}`);
  const selectedLabel = selectedLabelProp ?? ((count: number) => `${formatCount(count, locale)} selected`);
  const collator = useMemo(() => textCollator(locale), [locale]);
  const compareValues = useMemo(() => valueComparator(collator), [collator]);

  /* A TableToolbar with saved views in the toolbar slot names the view the
     table opens on, so its first render (the server's HTML too) is already
     that view. Its parts lay over the table's own defaults; the defaults
     stay the base a view that leaves a part out falls back to. */
  const [startingView] = useState(() => viewProp ?? defaultView ?? slotStartingView(toolbar));
  const startsWith = <K extends keyof DataTableView>(key: K, controlled: unknown) =>
    controlled === undefined && startingView?.[key] !== undefined;
  const [size, setSize] = useControllable<'default' | 'compact'>(
    sizeProp,
    (startsWith('size', sizeProp) ? startingView!.size : undefined) ?? defaultSize ?? 'default',
    onSizeChange,
  );
  const [search, setSearchState] = useControllable<string>(
    searchProp,
    (startsWith('search', searchProp) ? startingView!.search : undefined) ?? defaultSearch ?? '',
    onSearchChange,
  );
  const [filters, setFiltersState] = useControllable<DataTableFilter[]>(
    filtersProp,
    (startsWith('filters', filtersProp) ? startingView!.filters : undefined) ?? defaultFilters ?? [],
    onFiltersChange,
  );
  const filterLabels: FilterLabels = {
    ...DEFAULT_FILTER_LABELS,
    filteredAnnouncement: (count) => `${formatCount(count, locale)} result${count === 1 ? '' : 's'}`,
    ...filterLabelsProp,
    operators: { ...DEFAULT_FILTER_LABELS.operators, ...filterLabelsProp?.operators },
  };
  const [pageSize, setPageSize] = useControllable<number | undefined>(
    pageSizeProp,
    (startsWith('pageSize', pageSizeProp) ? startingView!.pageSize : undefined) ?? defaultPageSize,
    onPageSizeChange as ((next: number | undefined) => void) | undefined,
  );
  const [page, setPageState] = useControllable<number>(pageProp, defaultPage ?? 1, onPageChange);
  /* Starting over reports only a real change, so typing in the search does not fire onPageChange per key. */
  const setPage = (next: number) => {
    if (next !== page) setPageState(next);
  };
  /* A new search or filter starts from the first page. */
  const setSearch = (next: string) => {
    setSearchState(next);
    setPage(1);
    endAllMatching();
  };
  const setFilters = (next: DataTableFilter[]) => {
    setFiltersState(next);
    setPage(1);
    endAllMatching();
  };

  /* A new search or filter changes what "every match" means. Declared as
     a function so the setters above can call it before the state below. */
  function endAllMatching() {
    setAllMatchingState(false);
    setExceptIds([]);
  }

  /* One polite channel for what changes without moving focus: a sort, the
       result count while searching (debounced, so typing speaks once), a
       page change, select-all. It is mounted empty and stays mounted, since
       a region that arrives already holding text is often not read. */
  const [announcement, setAnnouncement] = useState('');
  /* An announcement is requested as state and spoken by the effect, which
       owns the debounce timer: so an action can announce from anywhere,
       a menu item included, without reaching a ref. */
  const [announceRequest, setAnnounceRequest] = useState<{ message: string; debounced: boolean; id: number } | null>(
    null,
  );
  const announce = (message: string, debounced = false) =>
    setAnnounceRequest((previous) => ({ message, debounced, id: (previous?.id ?? 0) + 1 }));
  useEffect(() => {
    if (!announceRequest) return;
    const timer = setTimeout(
      () => setAnnouncement(announceRequest.message),
      announceRequest.debounced ? MOTION_ANNOUNCE_DEBOUNCE_MS : 0,
    );
    return () => clearTimeout(timer);
  }, [announceRequest]);

  /* One list of sorts, first sort first; `sort` is its one-column form. */
  const isSortControlled = sortsProp !== undefined || sort !== undefined;
  const openingSorts = defaultSorts ?? (defaultSort ? [defaultSort] : []);
  const [uncontrolledSorts, setUncontrolledSorts] = useState<DataTableSort[]>(
    (startsWith('sorts', sortsProp ?? sort) ? startingView!.sorts : undefined) ?? openingSorts,
  );
  const currentSorts: DataTableSort[] = sortsProp ?? (sort !== undefined ? (sort ? [sort] : []) : uncontrolledSorts);
  const sortOf = (key: string) => currentSorts.find((entry) => entry.key === key);
  const [groupingState, setGroupingState] = useControllable<string[]>(
    groupingProp,
    (startsWith('grouping', groupingProp) ? startingView!.grouping : undefined) ?? defaultGrouping ?? [],
    onGroupingChange,
  );
  const [expandedState, setExpanded] = useControllable<string[]>(
    expandedProp,
    defaultExpandedIds ?? [],
    onExpandedIdsChange,
  );
  const toggleDetail = (id: string) => {
    const open = expandedState.includes(id);
    setExpanded(
      open ? expandedState.filter((other) => other !== id) : expandMode === 'single' ? [id] : [...expandedState, id],
    );
  };
  const [totalsState, setTotals] = useControllable<Record<string, DataTableTotal>>(
    totalsProp,
    defaultTotals ?? {},
    onTotalsChange,
  );
  const setSorts = (next: DataTableSort[]) => {
    if (!isSortControlled) setUncontrolledSorts(next);
    setPage(1);
    onSortsChange?.(next);
    onSortChange?.(next[0] ?? null);
  };

  const isSelectionControlled = selectedIds !== undefined;
  const [uncontrolledSelection, setUncontrolledSelection] = useState<string[]>(defaultSelectedIds ?? []);
  /* In manual mode the table never holds every matching row, so Select
     all N selects every match as a query: every row on screen shows
     selected, a page fetched later included, and a row unticked since
     joins the exceptions. Clearing the selection, or a new search or
     filter, ends it. */
  const [allMatching, setAllMatchingState] = useState(false);
  const [exceptIds, setExceptIds] = useState<string[]>([]);
  const currentSelection = allMatching
    ? rows.map((row) => row.id).filter((id) => !exceptIds.includes(id))
    : isSelectionControlled
      ? selectedIds
      : uncontrolledSelection;
  const setSelectionIds = (ids: string[]) => {
    if (!isSelectionControlled) setUncontrolledSelection(ids);
    onSelectionChange?.(ids);
  };
  const setSelection = (ids: string[]) => {
    if (allMatching) {
      if (ids.length === 0) {
        setAllMatchingState(false);
        setExceptIds([]);
      } else {
        const loaded = rows.map((row) => row.id);
        setExceptIds([
          ...exceptIds.filter((id) => !loaded.includes(id)),
          ...loaded.filter((id) => !ids.includes(id)),
        ]);
      }
    }
    setSelectionIds(ids);
  };
  const setAllMatching = (on: boolean) => {
    setAllMatchingState(on);
    setExceptIds([]);
    setSelectionIds(on ? rows.map((row) => row.id) : []);
  };

  const labels: DataTableColumnLabels = { ...DEFAULT_COLUMN_LABELS, ...columnLabels };
  const columns = useMemo(() => columnsProp.map((col) => withType(col, locale)), [columnsProp, locale]);
  const byKey = useMemo(() => new Map(columns.map((col) => [col.key, col])), [columns]);
  const indexOfKey = new Map(columns.map((col, index) => [col.key, index]));
  const canResize = (col: DataTableColumn<R>) => !col.locked && (col.resizable ?? resizableColumns);
  const canMove = (col: DataTableColumn<R>) => !col.locked && (col.reorderable ?? reorderableColumns);
  const canHide = (col: DataTableColumn<R>) => !col.locked && (col.hideable ?? true);

  /* The column and row state pairs. Each is normalised against the
       columns and rows actually given, so a stale or partial value (a
       saved view from before a column was added) never hides a column or
       drops a row. */
  const [widthsState, setWidths] = useControllable<Record<string, number>>(
    columnWidths,
    (startsWith('columnWidths', columnWidths) ? startingView!.columnWidths : undefined) ?? defaultColumnWidths ?? {},
    onColumnWidthsChange,
  );
  const [orderState, setOrder] = useControllable<string[]>(columnOrder, defaultColumnOrder ?? [], onColumnOrderChange);
  const seededPins: DataTableColumnPinning = {
    start: [...(defaultColumnPinning?.start ?? []), ...columns.filter((c) => c.pin === 'start').map((c) => c.key)],
    end: [...(defaultColumnPinning?.end ?? []), ...columns.filter((c) => c.pin === 'end').map((c) => c.key)],
  };
  const [pinState, setPins] = useControllable<DataTableColumnPinning>(columnPinning, seededPins, onColumnPinningChange);
  const [hiddenState, setHidden] = useControllable<string[]>(
    hiddenColumns,
    [...(defaultHiddenColumns ?? []), ...columns.filter((c) => c.defaultHidden).map((c) => c.key)],
    onHiddenColumnsChange,
  );
  const [rowOrderState, setRowOrder] = useControllable<string[]>(rowOrder, defaultRowOrder ?? [], onRowOrderChange);

  const knownOrder = [
    ...orderState.filter((key) => byKey.has(key)),
    ...columns.map((col) => col.key).filter((key) => !orderState.includes(key)),
  ].filter((key, index, all) => all.indexOf(key) === index);
  /* Narrower than a phone, measured on the table itself. */
  const rootRef = useRef<HTMLDivElement | null>(null);
  /* Whether the table is narrower than a phone. Only the crossing is
     state: the pinned row header's cap follows the width in the stylesheet
     (see widthCss), so a resize either side of the line never renders. */
  const tableId = useId();
  const [narrow, setNarrow] = useState(false);
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    /* Set only on a change: React does not promise to skip a render for an
       unchanged value, and a render here rebuilds every row. */
    let last = false;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      const next = width > 0 && width < BREAKPOINT_PHONE_PX;
      if (next === last) return;
      last = next;
      setNarrow(next);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const stacked = narrow && phoneLayout === 'stack';
  const setRootRef = (node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
  };
  const pinnedStart = [...new Set((pinState.start ?? []).filter((key) => byKey.has(key)))];
  const pinnedEnd = [...new Set((pinState.end ?? []).filter((key) => byKey.has(key) && !pinnedStart.includes(key)))];
  /* Scrolling sideways on a phone, the row header stays in view: it is
     pinned to the start for as long as the table is that narrow, without
     touching the pinning the reader set. Stacked, nothing pins. */
  const rowHeaderKey = columns.find((col) => col.rowHeader)?.key;
  const enginePinnedStart = stacked
    ? []
    : narrow && rowHeaderKey && !pinnedStart.includes(rowHeaderKey) && !pinnedEnd.includes(rowHeaderKey)
      ? [rowHeaderKey, ...pinnedStart]
      : pinnedStart;
  const hidden = new Set(hiddenState.filter((key) => byKey.has(key)));

  /* Rows in the order the grips set, while no sort owns the order. */
  const orderedRows = useMemo(() => {
    if (!reorderableRows || rowOrderState.length === 0) return rows;
    const position = new Map(rowOrderState.map((id, index) => [id, index]));
    return [...rows].sort(
      (a, b) => (position.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (position.get(b.id) ?? Number.MAX_SAFE_INTEGER),
    );
  }, [rows, rowOrderState, reorderableRows]);

  /* A click cycles the column through ascending, descending and off, as
       the only sort; with `multiSort`, a Shift-click cycles it in place
       among the others, or adds it last. */
  const cycleSort = (key: string, additive = false) => {
    const existing = sortOf(key);
    const direction: DataTableSort['direction'] | null = !existing
      ? 'asc'
      : existing.direction === 'asc'
        ? 'desc'
        : null;
    let next: DataTableSort[];
    if (additive && multiSort) {
      if (!existing) next = [...currentSorts, { key, direction: 'asc' }];
      else if (direction) next = currentSorts.map((entry) => (entry.key === key ? { key, direction } : entry));
      else next = currentSorts.filter((entry) => entry.key !== key);
    } else {
      next = direction ? [{ key, direction }] : [];
    }
    setSorts(next);
    const column = columns.find((col) => col.key === key);
    announce(sortAnnouncement(typeof column?.header === 'string' ? column.header : key, direction));
  };

  /* The engine's columns: one per rift column, reading the raw value, with
       rift's own comparator (numbers numerically, text naturally, empty
       values first ascending) so the order is exactly what it was. Built from
       the column keys alone, so an inline `columns` array does not rebuild the
       row model on every render. */
  /* Each column's key, type and (for a status column, whose sort is its
     options' order) option values, as one string: the engine's columns
     rebuild when that changes and not on every inline `columns` array. */
  const columnKeys = columns
    .map((col) =>
      [
        col.key,
        col.type ?? '',
        col.type === 'status' ? (col.options ?? []).map((o) => o.value).join('\u0002') : '',
      ].join('\u0001'),
    )
    .join('\u0000');
  const engineColumns = useMemo(
    () =>
      columnKeys.split('\u0000').map((spec) => {
        const [key, type, optionValues] = spec.split('\u0001');
        const compare = typedComparator(
          (type || undefined) as ColumnType | undefined,
          optionValues ? optionValues.split('\u0002').map((value) => ({ value })) : undefined,
          compareValues,
        );
        return {
          id: key,
          accessorFn: (row: R) => row.values[key],
          sortFn: (a: { original: R }, b: { original: R }) => compare(a.original.values[key], b.original.values[key]),
          // A column's filters, every one of which a row must pass.
          filterFn: (row: { original: R }, _id: string, value: unknown) =>
            (value as Filter[]).every((filter) => matches(filter, row.original.values[key])),
          sortUndefined: false as const,
        };
      }),
    [columnKeys, compareValues],
  );

  /* Deferred, so the field takes each key at once and the rows follow when
     the thread is free: a fast typist never waits on a filter they have
     already typed past. */
  const needle = useDeferredValue(search.trim().toLowerCase());
  /* The engine memoises its row models on its state's identity, so each
     piece is rebuilt only when what it says changes: rebuilt every render,
     a table of thousands would re-sort and re-filter on every hover. Each
     memo reads only its own key, which says everything the piece holds. */
  const sortingKey = JSON.stringify(
    currentSorts
      .filter((entry) => byKey.has(entry.key))
      .map((entry) => ({ id: entry.key, desc: entry.direction === 'desc' })),
  );
  const engineSorting = useMemo(() => JSON.parse(sortingKey) as { id: string; desc: boolean }[], [sortingKey]);
  const engineFiltersKey = JSON.stringify(
    Object.entries(
      filters.reduce<Record<string, Filter[]>>((byColumn, filter) => {
        if (byKey.has(filter.column)) (byColumn[filter.column] ??= []).push(filter);
        return byColumn;
      }, {}),
    ).map(([id, value]) => ({ id, value })),
  );
  const engineFilters = useMemo(
    () => JSON.parse(engineFiltersKey) as { id: string; value: Filter[] }[],
    [engineFiltersKey],
  );
  const selectionKey = currentSelection.join('\u0000');
  const engineSelection = useMemo(
    () =>
      Object.fromEntries((selectionKey ? selectionKey.split('\u0000') : []).map((id) => [id, true as const])) as Record<
        string,
        true
      >,
    [selectionKey],
  );
  const table = useTable({
    features: ENGINE_FEATURES,
    columns: engineColumns,
    data: orderedRows,
    getRowId: (row: R) => row.id,
    state: {
      columnOrder: knownOrder,
      columnPinning: { start: enginePinnedStart, end: pinnedEnd },
      columnVisibility: Object.fromEntries([...hidden].map((key) => [key, false])),
      sorting: engineSorting,
      globalFilter: needle || undefined,
      columnFilters: engineFilters,
      rowSelection: engineSelection,
    },
    /* The search matches any raw value on the row, displayed or not, case
         insensitively, as it always has: the test reads the whole row, so it
         runs once, from one column. The engine asks once per eligible column
         until one passes, so with every column eligible a row that does not
         match reads all its values once per column. */
    getColumnCanGlobalFilter: (column: { id: string }) => column.id === columns[0]?.key,
    globalFilterFn: (row: { original: R; columnFilters?: Record<string, boolean> }, _columnId: string, value: unknown) => {
      // The engine runs the column filters first: a row one of them has ruled out needs no reading.
      if (row.columnFilters && Object.values(row.columnFilters).includes(false)) return false;
      return searchTextOf(rows, row.original).includes(String(value ?? ''));
    },
  });

  /* In manual mode the rows arrive sorted, filtered and paged. */
  const engineRows = table.getSortedRowModel().rows;
  const sortedRows = useMemo(
    () => (manual ? orderedRows : engineRows.map((row) => row.original)),
    [manual, orderedRows, engineRows],
  );
  /* Every row that matches: the server's count in manual mode. */
  const matchCount = manual ? Math.max(rowCountProp ?? rows.length, rows.length) : sortedRows.length;

  /* Grouping: the matching rows gathered by the grouped column's value, the
     groups in that column's own order (its sort direction when it sorts, a
     status by its options), the rows keeping the sort within each group.
     Paging then runs over the gathered rows, so a page shows whole runs of
     its groups, each led by its group row. */
  const groupKey = groupingState.find((key) => byKey.get(key)?.groupable);
  const groupCol = groupKey ? byKey.get(groupKey) : undefined;
  const groupOf = (row: R) => {
    const value = groupKey ? row.values[groupKey] : null;
    return value == null || value === '' || (Array.isArray(value) && value.length === 0)
      ? ''
      : Array.isArray(value)
        ? value.join(', ')
        : String(value);
  };
  const groups = useMemo(() => {
    if (!groupKey || !groupCol) return null;
    const byValue = new Map<string, R[]>();
    for (const row of sortedRows) {
      const key = groupOf(row);
      const list = byValue.get(key);
      if (list) list.push(row);
      else byValue.set(key, [row]);
    }
    const compare = typedComparator(groupCol.type, groupCol.options, compareValues);
    const desc = sortOf(groupKey)?.direction === 'desc';
    const first = (key: string) => byValue.get(key)![0].values[groupKey];
    const listed = groupCol.groupOrder ?? [];
    const keys = [...byValue.keys()].sort((a, b) => {
      // The groups the column lists come first, in its order, whichever way it sorts.
      const ia = listed.indexOf(a);
      const ib = listed.indexOf(b);
      if (ia !== -1 || ib !== -1) return ia === -1 ? 1 : ib === -1 ? -1 : ia - ib;
      // The rows with no value come last, whichever way the column sorts.
      if (a === '' || b === '') return a === '' ? (b === '' ? 0 : 1) : -1;
      const order = compare(first(a), first(b));
      return desc ? -order : order;
    });
    return keys.map((key) => ({ key, rows: byValue.get(key)! }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recomputed from the sorted rows and the grouping, which is all it reads
  }, [sortedRows, groupKey, groupCol, currentSorts, compareValues]);
  const rowsInOrder = groups ? groups.flatMap((group) => group.rows) : sortedRows;
  const groupByRow = useMemo(() => {
    const map = new Map<string, { key: string; rows: R[] }>();
    groups?.forEach((group) => group.rows.forEach((row) => map.set(row.id, group)));
    return map;
  }, [groups]);

  /* A collapsed group keeps its group row and hides its rows; groups start
     open. The reader's choice for the session, not a prop. */
  const [collapsedGroups, setCollapsedGroups] = useState<string[]>([]);
  const toggleGroup = (key: string) =>
    setCollapsedGroups((current) => (current.includes(key) ? current.filter((k) => k !== key) : [...current, key]));

  const pageCount = pageSize ? Math.max(1, Math.ceil((manual ? matchCount : rowsInOrder.length) / pageSize)) : 1;
  const clampedPage = Math.min(Math.max(page, 1), pageCount);
  const pageRows =
    pageSize && !manual ? rowsInOrder.slice((clampedPage - 1) * pageSize, clampedPage * pageSize) : rowsInOrder;
  const visibleRows = groups
    ? pageRows.filter((row) => !collapsedGroups.includes(groupByRow.get(row.id)?.key ?? ''))
    : pageRows;

  /* The result count after a search settles. Skipped on the first render,
       which has nothing to report. */
  const searched = useRef(needle);
  useEffect(() => {
    if (searched.current === needle) return;
    searched.current = needle;
    announce(resultsLabel(matchCount), true);
    // Announce on a new search term only, once the rows have caught up with it; the count is read at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needle]);

  /* The match count after the filters change. Skipped on the first render. */
  const filtersKey = JSON.stringify(filters);
  const filtered = useRef(filtersKey);
  useEffect(() => {
    if (filtered.current === filtersKey) return;
    filtered.current = filtersKey;
    announce(filterLabels.filteredAnnouncement(matchCount), true);
    // Announce on a change of filters only; the count is read at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersKey]);

  const goToPage = (next: number) => {
    setPage(next);
    if (!pageSize) return;
    const first = (next - 1) * pageSize + 1;
    const last = Math.min(next * pageSize, matchCount);
    announce(pageAnnouncement(next, pageCount, first, last, matchCount));
  };

  const visibleIds = visibleRows.map((row) => row.id);
  const selectedSet = new Set(currentSelection);
  const selectedVisible = visibleIds.filter((id) => selectedSet.has(id));
  const allVisibleSelected = visibleIds.length > 0 && selectedVisible.length === visibleIds.length;
  const someVisibleSelected = selectedVisible.length > 0 && !allVisibleSelected;

  const toggleAllVisible = (checked: boolean) => {
    const next = checked
      ? [...new Set([...currentSelection, ...visibleIds])]
      : currentSelection.filter((id) => !visibleIds.includes(id));
    setSelection(next);
    // A single row's checkbox speaks its own state; select-all changes many.
    announce(selectedLabel(next.length));
  };

  const toggleRow = (id: string, checked: boolean) => {
    if (checked) setSelection([...currentSelection, id]);
    else setSelection(currentSelection.filter((selected) => selected !== id));
  };

  const sortIcon = (key: string): string => {
    const entry = sortOf(key);
    if (!entry) return 'swap_vert';
    return entry.direction === 'asc' ? 'arrow_upward' : 'arrow_downward';
  };

  const sortDirection = (key: string): DataTableSort['direction'] | null => sortOf(key)?.direction ?? null;

  /* The header menu's sort items. A direction on a column already in the
       sort changes it in place; on any other column it becomes the only
       sort, unless `add` puts it last. `null` takes the column out. */
  const setSortTo = (key: string, direction: DataTableSort['direction'] | null, add = false) => {
    let next: DataTableSort[];
    if (direction === null) next = currentSorts.filter((entry) => entry.key !== key);
    else if (sortOf(key)) next = currentSorts.map((entry) => (entry.key === key ? { key, direction } : entry));
    else next = add ? [...currentSorts, { key, direction }] : [{ key, direction }];
    setSorts(next);
    const column = byKey.get(key);
    announce(sortAnnouncement(column ? headerText(column) : key, direction));
  };

  /* ---- The visible columns, in the engine's order ------------------- */
  const startKeys = table.getStartVisibleLeafColumns().map((c) => c.id);
  const centerKeys = table.getCenterVisibleLeafColumns().map((c) => c.id);
  const endKeys = table.getEndVisibleLeafColumns().map((c) => c.id);
  const visibleKeys = [...startKeys, ...centerKeys, ...endKeys];
  const regionOf = (key: string): 'start' | 'center' | 'end' =>
    startKeys.includes(key) ? 'start' : endKeys.includes(key) ? 'end' : 'center';

  const rowGrips = reorderableRows;
  // A sort or a grouping owns the order, so the row grips step aside.
  /* A sort owns the order, and so does a grouping, unless the host takes a move between groups (`onRowGroupChange`). */
  const sortOwnsOrder = currentSorts.length > 0 || (Boolean(groupKey) && !onRowGroupChange);
  const utilityKeys = [
    ...(rowGrips ? ['ds-data-table-grip'] : []),
    ...(selectable ? ['ds-data-table-select'] : []),
    ...(renderDetail ? ['ds-data-table-expand'] : []),
  ];
  const anyPinned = startKeys.length > 0 || endKeys.length > 0;
  /* The actions column is as wide as the most actions any row on the page
       shows: its inline buttons plus the More button, at the compact row
       control height, with the gap between them and the cell's padding. */
  const actionsFor = (row: R) => rowActions?.(row) ?? [];
  /* Row edit mode needs the column for its Edit button, and for Save and
       Cancel while a row edits. */
  const showActions = Boolean(rowActions) || editMode === 'row';
  const consumerActions = rowActions
    ? Math.max(
        1,
        ...visibleRows.map((row) => {
          const list = actionsFor(row);
          const inline = list.filter((a) => a.inline).length;
          return inline + (list.some((a) => !a.inline) ? 1 : 0);
        }),
      )
    : 0;
  const actionsCount = editMode === 'row' ? Math.max(consumerActions + 1, 2) : consumerActions;
  /* The width itself is CSS (`--ds-dt-w-actions` in DataTable.css), from
       the live control height, gap and cell padding, so a theme's density
       moves it with everything else; JS only says how many buttons. */
  const actionsWidth = 'var(--ds-dt-w-actions)';
  /* With no column pinned to the end, the actions column is the end edge,
       and carries its hairline and its scrolling-edge shadow. */
  const actionsEdge = endKeys.length === 0 ? ` ${baseClass}__cell--pinned-edge` : '';
  const anyResizable = columns.some(canResize);
  const anyColumnFeature =
    columnMenu ||
    anyResizable ||
    columns.some(canMove) ||
    anyPinned ||
    reorderableRows ||
    columns.some((col) => col.editor);
  const gridMode = (navigation ?? (anyColumnFeature ? 'grid' : 'table')) === 'grid';

  /* ---- Widths ---------------------------------------------------------
       Resizing and pinning need every column in pixels: pinning to compute
       the sticky offsets, resizing so a column grows by exactly the drag.
       A column that declares a pixel width starts at it and is never
       measured, so a table whose columns all declare one is fixed from its
       first frame. The rest are laid out naturally on the first render,
       their header cells measured once, and the table switches to fixed
       widths at those sizes. */
  const fixedLayout = anyResizable || anyPinned;
  /* The table element, held as state through a callback ref, so actions a
       menu item runs can measure it without reaching a ref. */
  const [tableEl, setTableEl] = useKeptNode<HTMLTableElement>();
  const guideRef = useRef<HTMLDivElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState<Record<string, number>>({});
  const declaredOf = (key: string) => declaredPixels(byKey.get(key)?.width);
  const needsMeasure =
    fixedLayout &&
    visibleKeys.some(
      (key) => widthsState[key] === undefined && declaredOf(key) === undefined && measured[key] === undefined,
    );
  useLayoutEffect(() => {
    if (!needsMeasure || !tableEl) return;
    const next: Record<string, number> = { ...measured };
    tableEl.querySelectorAll<HTMLElement>('thead th[data-col]').forEach((th) => {
      const key = th.dataset.col!;
      if (next[key] !== undefined || declaredPixels(byKey.get(key)?.width) !== undefined) return;
      // A rem width is as exact as a pixel one once the root size is known,
      // which it is here and not during render (the server has no document).
      const rems = byKey.get(key)?.width?.trim().match(/^(\d+(?:\.\d+)?)rem$/);
      if (rems) {
        next[key] = Math.round(Number(rems[1]) * parseFloat(getComputedStyle(document.documentElement).fontSize));
        return;
      }
      const natural = Math.round(th.getBoundingClientRect().width);
      const truncates = (byKey.get(key)?.cellText ?? cellText) === 'truncate';
      next[key] = truncates ? Math.min(natural, TRUNCATE_START_WIDTH) : natural;
    });
    // Measuring the laid-out header cells is this effect's whole job, and
    // runs once per new column; the widths it reads exist only after layout.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMeasured(next);
  }, [needsMeasure, measured, tableEl, byKey, cellText]);
  const layoutReady = fixedLayout && !needsMeasure;
  // Narrower than a phone, the table keeps its usual bordered look (and its
  // utility columns their usual place), as Table.css does below the phone step.
  const frameless = framelessProp && !narrow;
  const outer = frameless && outerControl && utilityKeys.length > 0;
  /* The utility columns' widths: the one that hangs as the outer control is narrower, and each sticks where the ones before it end. */
  const utilityWidthOf = (key: string) => (outer && key === utilityKeys[0] ? OUTER_CONTROL_WIDTH : UTILITY_COLUMN_WIDTH);
  const utilityOffsetOf = (key: string) => utilityKeys.slice(0, utilityKeys.indexOf(key)).reduce((sum, before) => sum + utilityWidthOf(before), 0);
  /* The filler column takes the width the columns leave over. The fixed
     grid always draws it; a browser-laid-out table draws it too when it has
     an outer control, because when every column has a width the browser
     would otherwise stretch them all, the control column with them,
     and the content would leave the page's edge. Empty, it takes nothing
     when some column has no width. */
  const withFiller = layoutReady || outer;
  /* The columns in the order a row draws them, with the filler that takes the
     space a narrower table leaves placed before the columns pinned to the end
     edge, so those sit at the edge and the space opens between the columns
     that flow, never between an end column and the row's actions. */
  const firstEnd = visibleKeys.findIndex((key) => regionOf(key) === 'end');
  /* With nothing pinned to the end, the columns that close the row and align to the end (figures, as a rule) sit at
     the edge the same way: the space opens before them, so a column of numbers ends where the table does and never
     hangs in the middle with a gap after it. A table of nothing but such columns keeps the space at its end. */
  let trailing = visibleKeys.length;
  while (trailing > 0 && ['end', 'right'].includes(String(byKey.get(visibleKeys[trailing - 1])?.align))) trailing -= 1;
  const fillerAt = firstEnd >= 0 ? firstEnd : trailing > 0 ? trailing : visibleKeys.length;
  const cellKeys = !withFiller ? visibleKeys : [...visibleKeys.slice(0, fillerAt), FILLER_KEY, ...visibleKeys.slice(fillerAt)];

  /* A column never gets narrower than its header needs: its padding, a
       little of its label, and the controls it carries, so a resize can
       never push a header's controls into its neighbour. */
  const minWidthOf = (col: DataTableColumn<R>) => {
    if (col.minWidth !== undefined) return col.minWidth;
    const header =
      2 * CELL_PADDING[size] +
      LABEL_MIN_WIDTH +
      (col.sortable ? SORT_GLYPH_WIDTH + (multiSort ? SORT_RANK_WIDTH : 0) : 0) +
      (columnMenu ? MENU_BUTTON_WIDTH : 0) +
      (col.help ? MENU_BUTTON_WIDTH : 0) +
      // A filterable column keeps room for its filter mark, so a filter never squeezes the label.
      (columnMenu && (col.filterable ?? true) ? FILTER_MARK_WIDTH : 0);
    // An editable column also fits its editor: the field's floor and the editor's inset either side.
    const kind = typeof col.editor === 'string' && !LIVE_KINDS.has(col.editor) ? col.editor : undefined;
    return kind ? Math.max(header, EDITOR_MIN_WIDTH[kind as keyof typeof EDITOR_MIN_WIDTH] + 2 * EDITOR_INSET) : header;
  };
  const clampWidth = (col: DataTableColumn<R>, width: number) =>
    Math.round(Math.min(col.maxWidth ?? Number.MAX_SAFE_INTEGER, Math.max(minWidthOf(col), width)));
  /* On a phone the pinned row header takes at most this share of the table,
     so the columns scrolling past it keep room to be read. */
  const PHONE_PINNED_SHARE = 0.4;
  const cappedKey =
    narrow && !stacked && rowHeaderKey && regionOf(rowHeaderKey) === 'start' ? rowHeaderKey : undefined;
  const plainWidthOf = (key: string, widths: Record<string, number>) => {
    const col = byKey.get(key)!;
    return clampWidth(col, widths[key] ?? declaredOf(key) ?? measured[key] ?? minWidthOf(col));
  };
  /* A column's width as CSS. The capped row header is a share of the
     frame, the inline-size container its cells sit in, so the cap follows
     a resize without a render. */
  const widthCss = (key: string, widths: Record<string, number>) => {
    const width = plainWidthOf(key, widths);
    if (key !== cappedKey) return `${width}px`;
    const floor = Math.min(width, minWidthOf(byKey.get(key)!));
    return `min(${width}px, max(${floor}px, ${PHONE_PINNED_SHARE * 100}cqi))`;
  };
  /* A column's width in pixels, for a gesture or an announcement: the
     capped row header is resolved against the frame as it is now. */
  const widthOf = (key: string, widths: Record<string, number> = widthsState) => {
    const width = plainWidthOf(key, widths);
    if (key !== cappedKey) return width;
    const frame = tableEl?.parentElement?.clientWidth ?? 0;
    return Math.min(width, Math.max(minWidthOf(byKey.get(key)!), Math.round(frame * PHONE_PINNED_SHARE)));
  };

  /* The columns that share the spare width (`spreadColumns`), until the reader sets a width. */
  const spreadKeys = spreadColumns && !stacked ? visibleKeys.filter((key) => regionOf(key) !== 'end' && byKey.get(key)?.maxWidth === undefined && key !== cappedKey) : [];
  const spreads = (widths: Record<string, number>) => spreadKeys.length > 0 && Object.keys(widths).length === 0;
  /* The widths a resize starts from: the reader's, or, while the spare width
     is shared out, every column as it is drawn, so one changes and the rest hold. */
  const widthsNow = (): Record<string, number> => {
    if (!tableEl || !spreads(widthsState)) return widthsState;
    const drawn: Record<string, number> = {};
    tableEl.querySelectorAll<HTMLElement>('thead th[data-col]').forEach((th) => {
      const key = th.dataset.col!;
      if (spreadKeys.includes(key)) drawn[key] = Math.floor(th.getBoundingClientRect().width);
    });
    return drawn;
  };

  /** Every width and pinned offset as custom properties on the table, from one width map. */
  const layoutVars = (widths: Record<string, number>): Record<string, string> => {
    const vars: Record<string, string> = {};
    /* A sum of widths: whole pixels, plus the capped header's expression
       when it is one of them. */
    const sumOf = (keys: string[], start: number, extra?: string) => {
      let px = start;
      const terms: string[] = [];
      keys.forEach((key) => {
        if (key === cappedKey) terms.push(widthCss(key, widths));
        else px += plainWidthOf(key, widths);
      });
      if (extra) terms.push(extra);
      return terms.length ? `calc(${[`${px}px`, ...terms].join(' + ')})` : `${px}px`;
    };
    const actions = showActions ? 'var(--ds-dt-w-actions)' : undefined;
    const utility = utilityKeys.reduce((sum, key) => sum + utilityWidthOf(key), 0);
    visibleKeys.forEach((key) => {
      vars[`--ds-dt-w-${indexOfKey.get(key)}`] = widthCss(key, widths);
    });
    /* The share is CSS against the frame, so it follows a resized frame with no render. The offsets below stay the
       plain widths: they only hold a column once the table overflows, and then there is nothing to share. */
    if (spreads(widths))
      spreadKeys.forEach((key) => {
        vars[`--ds-dt-w-${indexOfKey.get(key)}`] = `calc(${widthCss(key, widths)} + max(0px, 100cqi - var(--ds-dt-total)) / ${spreadKeys.length})`;
      });
    startKeys.forEach((key, index) => {
      vars[`--ds-dt-off-${indexOfKey.get(key)}`] = sumOf(startKeys.slice(0, index), utility);
    });
    const fromEnd = [...endKeys].reverse();
    fromEnd.forEach((key, index) => {
      vars[`--ds-dt-off-${indexOfKey.get(key)}`] = sumOf(fromEnd.slice(0, index), 0, actions);
    });
    vars['--ds-dt-total'] = sumOf(visibleKeys, utility, actions);
    /* How far the pinned columns reach in from each edge, so focus moving
       to a cell scrolled under them stops short of them (scroll-margin in
       DataTable.css) instead of landing behind them. */
    vars['--ds-dt-pin-start'] = startKeys.length ? sumOf(startKeys, utility) : '0px';
    vars['--ds-dt-pin-end'] = endKeys.length || actions ? sumOf(endKeys, 0, actions) : '0px';
    return vars;
  };
  const writeVars = (vars: Record<string, string>) => {
    const node = tableEl;
    if (!node) return;
    for (const [name, value] of Object.entries(vars)) node.style.setProperty(name, value);
  };

  /* The pinned edges' shadows show only while content has scrolled under
       them: the wrapper's scroll position is written as data attributes,
       never as state. */
  useEffect(() => {
    const wrapper = tableEl?.parentElement;
    if (!wrapper || (!anyPinned && !showActions)) return;
    const update = () => {
      const max = wrapper.scrollWidth - wrapper.clientWidth;
      const left = Math.abs(wrapper.scrollLeft);
      wrapper.toggleAttribute('data-scrolled-start', left > 0);
      wrapper.toggleAttribute('data-scrolled-end', left < max - 1);
    };
    update();
    wrapper.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(wrapper);
    return () => {
      wrapper.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, [anyPinned, showActions, layoutReady, tableEl]);

  /* A cell to focus once the change that moved it has rendered (a column
       moved, pinned or hidden, a row moved). */
  type Cell = { row: string; col: string };
  const [pendingFocus, setFocusRequest] = useState<(Cell & { id: number }) | null>(null);
  const setPendingFocus = (cell: Cell) => setFocusRequest((previous) => ({ ...cell, id: (previous?.id ?? 0) + 1 }));

  /* ---- Column actions ------------------------------------------------ */
  const commitWidths = (next: Record<string, number>, key: string) => {
    setWidths(next);
    const col = byKey.get(key);
    if (col) announce(labels.resizedColumn(headerText(col), widthOf(key, next)));
  };
  const resizeBy = (key: string, delta: number) => {
    const col = byKey.get(key);
    if (!col || !canResize(col)) return;
    const widths = widthsNow();
    commitWidths({ ...widths, [key]: clampWidth(col, widthOf(key, widths) + delta) }, key);
  };
  const fitColumn = (key: string) => {
    const col = byKey.get(key);
    const node = tableEl;
    if (!col || !node || !canResize(col)) return;
    let widest = 0;
    node.querySelectorAll<HTMLElement>(`[data-col="${CSS.escape(key)}"]`).forEach((cell) => {
      const content = cell.firstElementChild as HTMLElement | null;
      if (!content) return;
      const style = getComputedStyle(cell);
      const previous = content.style.width;
      content.style.width = 'max-content';
      const natural = content.getBoundingClientRect().width;
      content.style.width = previous;
      widest = Math.max(widest, natural + parseFloat(style.paddingLeft) + parseFloat(style.paddingRight));
    });
    commitWidths({ ...widthsNow(), [key]: clampWidth(col, Math.ceil(widest)) }, key);
  };
  const resetWidth = (key: string) => {
    const next = { ...widthsState };
    delete next[key];
    if (defaultColumnWidths?.[key] !== undefined) next[key] = defaultColumnWidths[key];
    commitWidths(next, key);
  };

  const moveColumn = (key: string, toIndexInRegion: number) => {
    const region = regionOf(key);
    const regionKeys = region === 'start' ? startKeys : region === 'end' ? endKeys : centerKeys;
    const from = regionKeys.indexOf(key);
    const to = Math.max(0, Math.min(regionKeys.length - 1, toIndexInRegion));
    if (from === -1 || from === to) return;
    const nextRegion = [...regionKeys];
    nextRegion.splice(from, 1);
    nextRegion.splice(to, 0, key);
    if (region === 'center') {
      // The engine orders the centre by columnOrder; pins carry their own order.
      const rest = knownOrder.filter((k) => !nextRegion.includes(k));
      setOrder([...nextRegion, ...rest]);
    } else {
      setPins(region === 'start' ? { start: nextRegion, end: pinnedEnd } : { start: pinnedStart, end: nextRegion });
    }
    const position = visibleKeys.filter((k) => !nextRegion.includes(k) || k === key).length;
    const finalOrder =
      region === 'start'
        ? [...nextRegion, ...centerKeys, ...endKeys]
        : region === 'end'
          ? [...startKeys, ...centerKeys, ...nextRegion]
          : [...startKeys, ...nextRegion, ...endKeys];
    void position;
    announce(labels.movedColumn(headerText(byKey.get(key)!), finalOrder.indexOf(key) + 1, finalOrder.length));
    setPendingFocus({ row: 'header', col: key });
  };
  const pinColumn = (key: string, edge: 'start' | 'end' | null) => {
    const start = pinnedStart.filter((k) => k !== key);
    const end = pinnedEnd.filter((k) => k !== key);
    if (edge === 'start') start.push(key);
    if (edge === 'end') end.unshift(key);
    setPins({ start, end });
    const col = byKey.get(key)!;
    announce(edge ? labels.pinnedColumn(headerText(col), edge) : labels.unpinnedColumn(headerText(col)));
    setPendingFocus({ row: 'header', col: key });
  };
  const hideColumn = (key: string) => {
    const index = visibleKeys.indexOf(key);
    setHidden([...hidden, key]);
    announce(labels.hiddenColumn(headerText(byKey.get(key)!)));
    const neighbour = visibleKeys[index + 1] ?? visibleKeys[index - 1];
    if (neighbour) setPendingFocus({ row: 'header', col: neighbour });
  };

  const rowName = (row: R) => {
    const nameKey = (columns.find((col) => col.rowHeader) ?? columns[0])?.key;
    const name = nameKey === undefined ? undefined : row.values[nameKey];
    return name == null || name === '' ? row.id : String(name);
  };
  const moveRow = (id: string, toIndexOnPage: number) => {
    const pageIds = visibleRows.map((row) => row.id);
    const from = pageIds.indexOf(id);
    const to = Math.max(0, Math.min(pageIds.length - 1, toIndexOnPage));
    if (from === -1 || from === to) return;
    const fullIds = sortedRows.map((row) => row.id);
    const targetId = pageIds[to];
    const without = fullIds.filter((rowId) => rowId !== id);
    const targetAt = without.indexOf(targetId);
    without.splice(to > from ? targetAt + 1 : targetAt, 0, id);
    const row = visibleRows[from];
    /* In among another group's rows: the move is the host's to make, by the value that group stands for. */
    if (groupKey && onRowGroupChange && groupOf(visibleRows[to]) !== groupOf(row)) {
      onRowGroupChange({ rowId: id, group: groupOf(visibleRows[to]), order: without });
      setPendingFocus({ row: id, col: 'ds-data-table-grip' });
      return;
    }
    setRowOrder(without);
    announce(labels.movedRow(rowName(row), without.indexOf(id) + 1, without.length));
    setPendingFocus({ row: id, col: 'ds-data-table-grip' });
  };

  /* ---- Gestures ------------------------------------------------------ */
  const startResize = (event: React.PointerEvent<HTMLElement>, key: string) => {
    const col = byKey.get(key);
    if (!col || !canResize(col)) return;
    event.stopPropagation();
    const widths = widthsNow();
    const startWidth = widthOf(key, widths);
    const wrapper = tableEl?.parentElement;
    const th = event.currentTarget.closest('th');
    const rtl = tableEl ? getComputedStyle(tableEl).direction === 'rtl' : false;
    let latest = startWidth;
    startDrag(event, {
      threshold: 1,
      onStart: () => {
        tableEl?.setAttribute('data-resizing', '');
        if (guideRef.current) guideRef.current.hidden = false;
      },
      onFrame: (dx) => {
        latest = clampWidth(col, startWidth + (rtl ? -dx : dx));
        writeVars(layoutVars({ ...widths, [key]: latest }));
        if (guideRef.current && wrapper && th) {
          const edge =
            th.getBoundingClientRect()[rtl ? 'left' : 'right'] -
            wrapper.getBoundingClientRect().left +
            wrapper.scrollLeft;
          guideRef.current.style.transform = `translateX(${edge}px)`;
        }
      },
      onEnd: () => {
        tableEl?.removeAttribute('data-resizing');
        if (guideRef.current) guideRef.current.hidden = true;
        commitWidths({ ...widths, [key]: latest }, key);
      },
      onCancel: () => {
        tableEl?.removeAttribute('data-resizing');
        if (guideRef.current) guideRef.current.hidden = true;
        writeVars(layoutVars(widthsState));
      },
    });
  };

  /**
   * Where a drag along one axis drops, from the pointer and the items'
   * boxes as they stood when the drag began: the dragged item follows the
   * pointer, so its live box would always contain it. In a right-to-left
   * table the columns run leftward, so an item is before the pointer when
   * its middle is to the pointer's right.
   */
  const dropIndex = (boxes: DOMRect[], from: number, pointer: number, axis: 'x' | 'y', rtl = false) =>
    boxes.filter((box, i) => {
      if (i === from) return false;
      const mid = axis === 'x' ? box.left + box.width / 2 : box.top + box.height / 2;
      return rtl && axis === 'x' ? mid > pointer : mid < pointer;
    }).length;

  const startColumnDrag = (event: React.PointerEvent<HTMLTableCellElement>, key: string) => {
    const col = byKey.get(key);
    const target = event.target as HTMLElement;
    if (!col || !canMove(col) || target.closest('[data-no-drag]')) return;
    const th = event.currentTarget;
    const rtl = isRtl(tableEl);
    const region = regionOf(key);
    const regionKeys = region === 'start' ? startKeys : region === 'end' ? endKeys : centerKeys;
    const headers = () =>
      regionKeys
        .map((k) => tableEl?.querySelector<HTMLElement>(`thead th[data-col="${CSS.escape(k)}"]`))
        .filter((el): el is HTMLElement => Boolean(el));
    let to = regionKeys.indexOf(key);
    let boxes: DOMRect[] = [];
    let scroll0 = 0;
    startDrag(event, {
      onStart: () => {
        th.setAttribute('data-dragging', '');
        boxes = headers().map((el) => el.getBoundingClientRect());
        scroll0 = tableEl?.parentElement?.scrollLeft ?? 0;
      },
      onFrame: (dx, _dy, move) => {
        th.style.transform = `translateX(${dx}px)`;
        const wrapper = tableEl?.parentElement;
        const shift = (wrapper?.scrollLeft ?? 0) - scroll0;
        to = dropIndex(boxes, regionKeys.indexOf(key), move.clientX + shift, 'x', rtl);
        const anchor = boxes[to];
        if (anchor && dropRef.current && wrapper) {
          const box = anchor;
          const from = regionKeys.indexOf(key);
          const x = ((to > from) !== rtl ? box.right : box.left) - wrapper.getBoundingClientRect().left + scroll0;
          dropRef.current.hidden = false;
          dropRef.current.dataset.axis = 'x';
          dropRef.current.style.transform = `translateX(${x}px)`;
        }
      },
      onEnd: () => {
        th.removeAttribute('data-dragging');
        th.style.transform = '';
        if (dropRef.current) dropRef.current.hidden = true;
        moveColumn(key, to);
      },
      onCancel: () => {
        th.removeAttribute('data-dragging');
        th.style.transform = '';
        if (dropRef.current) dropRef.current.hidden = true;
      },
    });
  };

  const startRowDrag = (event: React.PointerEvent<HTMLElement>, id: string) => {
    if (sortOwnsOrder) return;
    const tr = event.currentTarget.closest('tr');
    if (!tr) return;
    const bodyRows = () => [...(tableEl?.querySelectorAll<HTMLElement>('tbody tr[data-row]') ?? [])];
    let to = visibleRows.findIndex((row) => row.id === id);
    let boxes: DOMRect[] = [];
    let scroll0 = 0;
    startDrag(event, {
      onStart: () => {
        tr.setAttribute('data-dragging', '');
        boxes = bodyRows().map((el) => el.getBoundingClientRect());
        scroll0 = tableEl?.parentElement?.scrollTop ?? 0;
      },
      onFrame: (_dx, dy, move) => {
        tr.style.transform = `translateY(${dy}px)`;
        const wrapper = tableEl?.parentElement;
        const shift = (wrapper?.scrollTop ?? 0) - scroll0;
        to = dropIndex(
          boxes,
          visibleRows.findIndex((row) => row.id === id),
          move.clientY + shift,
          'y',
        );
        const anchor = boxes[to];
        if (anchor && dropRef.current && wrapper) {
          const box = anchor;
          const from = visibleRows.findIndex((row) => row.id === id);
          const y = (to > from ? box.bottom : box.top) - wrapper.getBoundingClientRect().top + scroll0;
          dropRef.current.hidden = false;
          dropRef.current.dataset.axis = 'y';
          dropRef.current.style.transform = `translateY(${y}px)`;
        }
      },
      onEnd: () => {
        tr.removeAttribute('data-dragging');
        tr.style.transform = '';
        if (dropRef.current) dropRef.current.hidden = true;
        moveRow(id, to);
      },
      onCancel: () => {
        tr.removeAttribute('data-dragging');
        tr.style.transform = '';
        if (dropRef.current) dropRef.current.hidden = true;
      },
    });
  };

  /* ---- The header menu ----------------------------------------------- */
  /* ---- Filters --------------------------------------------------------
       The columns as a control bar sees them, and the header filters. A
       header's Filter… opens its filter in place (adding one when the column
       has none); a filter left without a value when its editor closes is
       dropped, so an abandoned filter never lingers as a chip. Reading a
       column's kind and choices walks every row, so it waits for new rows or
       a column whose reading changes, and an inline `columns` array does not
       walk them on every render. */
  const columnScanKey = columns
    .map((col) => [col.key, col.type ?? '', col.options ? '1' : ''].join('\u0001'))
    .join('\u0000');
  const columnScans = useMemo(() => {
    const scans = new Map<string, { kind: ToolbarColumn['kind']; choices: { value: string; label: string }[] }>();
    for (const spec of columnScanKey.split('\u0000')) {
      const [key, type, hasOptions] = spec.split('\u0001');
      const typedKind = type ? TYPE_DEFAULTS[type as ColumnType].filter : undefined;
      if (typedKind && (hasOptions || (typedKind !== 'enum' && typedKind !== 'tags'))) {
        scans.set(key, { kind: typedKind, choices: [] });
        continue;
      }
      const values = rows.map((row) => row.values[key]);
      const kind = typedKind ?? filterKindOf(values, Boolean(hasOptions));
      const choices =
        !hasOptions && (kind === 'enum' || kind === 'tags')
          ? [
              ...new Set(
                values
                  .flat()
                  .filter((value) => value != null && value !== '')
                  .map(String),
              ),
            ]
              .sort((a, b) => collator.compare(a, b))
              .map((value) => ({ value, label: value }))
          : [];
      scans.set(key, { kind, choices });
    }
    return scans;
  }, [columnScanKey, rows, collator]);
  const toolbarColumns: ToolbarColumn[] = columns.map((col) => {
    const { kind, choices } = columnScans.get(col.key)!;
    return {
      key: col.key,
      label: headerText(col),
      hideable: canHide(col),
      // The panel moves any column that is not locked or held still, whether or not its header drags.
      movable: !col.locked && col.reorderable !== false,
      filterable: col.filterable ?? true,
      sortable: Boolean(col.sortable),
      groupable: Boolean(col.groupable),
      kind,
      options: col.options ?? choices,
    };
  });
  const [headerFilter, setHeaderFilter] = useState<string | null>(null);
  /* A TableToolbar showing the count claims it, so the footer does not
       say it twice; the footer keeps the selection count. */
  const [countClaimed, setCountClaimed] = useState(false);
  const [selectionClaimed, setSelectionClaimed] = useState(false);
  const [commandLanding, setCommandLanding] = useState(false);
  const openHeaderFilter = (key: string) => {
    const existing = filters.find((filter) => filter.column === key);
    if (existing) {
      setHeaderFilter(existing.id);
      return;
    }
    const column = toolbarColumns.find((c) => c.key === key);
    if (!column) return;
    const filter: DataTableFilter = { id: newFilterId(key, filters), column: key, operator: OPERATORS[column.kind][0] };
    setFilters([...filters, filter]);
    setHeaderFilter(filter.id);
  };
  const closeHeaderFilter = () => {
    const open = filters.find((filter) => filter.id === headerFilter);
    if (open && !isComplete(open)) setFilters(filters.filter((filter) => filter.id !== open.id));
    setHeaderFilter(null);
  };
  /* ---- The view -------------------------------------------------------- */
  const currentView: DataTableView = {
    version: 1,
    sorts: currentSorts,
    filters,
    search,
    hiddenColumns: [...hidden],
    columnOrder: knownOrder,
    columnPinning: { start: pinnedStart, end: pinnedEnd },
    columnWidths: widthsState,
    grouping: groupingState,
    size,
    ...(pageSize !== undefined ? { pageSize } : {}),
  };
  /* The setup the table opened with: a view that leaves a part out gets
     this part back, so switching views never carries one view's filters
     into the next. */
  const [baseView] = useState<DataTableView>(() => ({
    ...currentView,
    ...(startsWith('sorts', sortsProp ?? sort) ? { sorts: openingSorts } : {}),
    ...(startsWith('filters', filtersProp) ? { filters: defaultFilters ?? [] } : {}),
    ...(startsWith('search', searchProp) ? { search: defaultSearch ?? '' } : {}),
    ...(startsWith('columnWidths', columnWidths) ? { columnWidths: defaultColumnWidths ?? {} } : {}),
    ...(startsWith('grouping', groupingProp) ? { grouping: defaultGrouping ?? [] } : {}),
    ...(startsWith('size', sizeProp) ? { size: defaultSize ?? 'default' } : {}),
    ...(startsWith('pageSize', pageSizeProp) ? { pageSize: defaultPageSize } : {}),
  }));
  const viewColumns = columns.map((col) => ({
    key: col.key,
    filterKind: col.type ? TYPE_DEFAULTS[col.type].filter : undefined,
    minWidth: col.minWidth,
    maxWidth: col.maxWidth,
    groupable: col.groupable,
    sortable: col.sortable,
  }));
  /** A view in full, every part present, so two views compare part by part. */
  const fullView = (view: DataTableView): DataTableView => ({ ...baseView, ...reconcileView(view, viewColumns) });
  const viewKey = (view: DataTableView) =>
    JSON.stringify([
      view.sorts ?? [],
      view.filters ?? [],
      view.search ?? '',
      [...(view.hiddenColumns ?? [])].sort(),
      view.columnOrder ?? [],
      view.columnPinning ?? {},
      Object.entries(view.columnWidths ?? {}).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
      view.grouping ?? [],
      view.size ?? 'default',
      view.pageSize ?? null,
    ]);
  const currentKey = viewKey(currentView);
  const applyView = (view: DataTableView) => {
    const next = fullView(view);
    setSorts(next.sorts ?? []);
    setFilters(next.filters ?? []);
    setSearch(next.search ?? '');
    setHidden(next.hiddenColumns ?? []);
    setOrder(next.columnOrder ?? []);
    setPins(next.columnPinning ?? {});
    setWidths(next.columnWidths ?? {});
    setGroupingState(next.grouping ?? []);
    setSize(next.size ?? 'default');
    if (next.pageSize !== undefined) setPageSize(next.pageSize);
    setPage(1);
  };
  /* A controlled view: whenever the value handed in changes, the table
     shows it. Compared by content, so a host handing back what onViewChange
     reported (the same view, a new object) changes nothing, and a view the
     table already shows is never applied again. */
  const viewPropKey = viewProp ? viewKey(fullView(viewProp)) : null;
  const appliedViewKey = useRef(viewPropKey);
  useEffect(() => {
    if (!viewProp || viewPropKey === appliedViewKey.current) return;
    appliedViewKey.current = viewPropKey;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the table follows a view handed in from outside, once per new value
    if (viewPropKey !== currentKey) applyView(viewProp);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the key stands for the view
  }, [viewPropKey]);
  /* A host listening for the view hears it once per change of setup. */
  const viewCallback = useRef(onViewChange);
  useEffect(() => {
    viewCallback.current = onViewChange;
  });
  const reportedKey = useRef(currentKey);
  useEffect(() => {
    if (reportedKey.current === currentKey) return;
    reportedKey.current = currentKey;
    viewCallback.current?.(JSON.parse(JSON.stringify(currentView)) as DataTableView);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the key stands for the view
  }, [currentKey]);

  const matchingIds = useMemo(() => sortedRows.map((row) => row.id), [sortedRows]);
  const tableContext: TableContextValue = {
    columns: toolbarColumns,
    filters,
    setFilters,
    search,
    setSearch,
    hiddenColumns: [...hidden],
    setHiddenColumns: setHidden,
    columnOrder: knownOrder,
    setColumnOrder: setOrder,
    selectable,
    selectedIds: currentSelection,
    setSelectedIds: setSelection,
    matchingIds,
    size,
    setSize,
    shown: matchCount,
    total: manual ? matchCount : rows.length,
    matchingCount: matchCount,
    allMatching: manual ? allMatching : undefined,
    exceptIds,
    setAllMatching: manual ? setAllMatching : undefined,
    filterLabels,
    claimCount: setCountClaimed,
    sorts: currentSorts,
    setSorts,
    multiSort,
    claimSelection: setSelectionClaimed,
    grouping: groupingState,
    setGrouping: setGroupingState,
    setAllGroupsOpen: (open: boolean) => setCollapsedGroups(open ? [] : (groups ?? []).map((group) => group.key)),
    allGroupsOpen: collapsedGroups.length === 0,
    page: Math.min(page, pageCount),
    pageCount,
    setPage: (next: number) => setPage(Math.max(1, Math.min(pageCount, Math.floor(next)))),
    totals: totalsState,
    setTotals,
    view: currentView,
    applyView,
    viewMatches: (view: DataTableView) => viewKey(fullView(view)) === currentKey,
    setCommandLanding,
  };

  /* Every control the table draws, registered for an app's assistant (AppControls.tsx): the same setters its pager, menus and checkboxes call. */
  const controlId = appControlsIdProp ?? ((typeof caption === 'string' && headingSlug(caption)) || 'table');
  const tableName = typeof caption === 'string' && caption.trim() ? caption.trim() : 'Table';
  /* What its controls are parts of: set together, they are one view of this table, with one receipt. */
  const tableGroup = `${tableName} table`;
  const allColumnKeys = toolbarColumns.map((col) => col.key);
  const totalChoices = allColumnKeys.flatMap((key) => TOTALS.map((total) => `${key}:${total}`));
  useAppControl(
    pageSize !== undefined
      ? { group: tableGroup, id: `${controlId}.page`, label: `${tableName} table: page`, does: 'Shows a page of the matching rows.', values: { kind: 'number', min: 1, max: pageCount }, value: String(Math.min(page, pageCount)), set: (value) => tableContext.setPage(Number(value)) }
      : null,
  );
  useAppControl(
    pageSize !== undefined && pageSizeOptions?.length
      ? { group: tableGroup, id: `${controlId}.rows-per-page`, label: `${tableName} table: rows per page`, does: 'Sets how many rows a page shows.', values: pageSizeOptions.map(String), value: String(pageSize), set: (value) => applyView({ ...currentView, pageSize: Number(value) }) }
      : null,
  );
  useAppControl(
    groupingState.length
      ? { group: tableGroup, id: `${controlId}.groups`, label: `${tableName} table: groups`, does: 'Opens or closes every group of rows.', values: ['open', 'closed'], value: collapsedGroups.length ? 'closed' : 'open', set: (value) => tableContext.setAllGroupsOpen(value === 'open') }
      : null,
  );
  useAppControl(
    totalsRow
      ? {
          group: tableGroup, id: `${controlId}.totals`,
          label: `${tableName} table: totals row`,
          does: "Sets the totals row's calculation per column, as column:calculation (none clears one).",
          values: { kind: 'list', max: allColumnKeys.length, of: totalChoices },
          value: Object.entries(totalsState).map(([key, total]) => `${key}:${total}`).join(','),
          set: (value) => setTotals({ ...totalsState, ...Object.fromEntries(listItems(value).map((item) => item.split(':') as [string, Total])) }),
        }
      : null,
  );
  /* What narrows and orders the rows: the same search, sorts, filters and hidden columns the toolbar, the headers and the column menu set. */
  const sortableKeys = toolbarColumns.filter((col) => col.sortable).map((col) => col.key);
  const filterableColumns = toolbarColumns.filter((col) => col.filterable);
  useAppControl(
    searchable || toolbar
      ? {
          group: tableGroup, id: `${controlId}.search`,
          label: `${tableName} table: search`,
          does: 'Shows only the rows that hold these words; none clears the search.',
          values: { kind: 'text', maxLength: 200 },
          value: search,
          set: (value) => setSearch(value.trim().toLowerCase() === 'none' ? '' : value),
        }
      : null,
  );
  useAppControl(
    sortableKeys.length
      ? {
          group: tableGroup, id: `${controlId}.sort`,
          label: `${tableName} table: sort`,
          does: 'Orders the rows by these columns, first one first, as column:asc or column:desc; an empty value puts them back.',
          values: { kind: 'list', max: sortableKeys.length, of: sortableKeys.flatMap((key) => [`${key}:asc`, `${key}:desc`]) },
          value: currentSorts.map((entry) => `${entry.key}:${entry.direction}`).join(','),
          /* As a person reads it: each column by its heading, with the way it runs. */
          valueLabel: (value) => listItems(value).map((item) => `${toolbarColumns.find((col) => col.key === item.slice(0, item.lastIndexOf(':')))?.label ?? item} ${item.endsWith(':desc') ? '↓' : '↑'}`).join(', '),
          set: (value) => setSorts(listItems(value).map((item) => ({ key: item.slice(0, item.lastIndexOf(':')), direction: item.endsWith(':desc') ? ('desc' as const) : ('asc' as const) }))),
        }
      : null,
  );
  useAppControl(
    toolbarColumns.some((col) => col.hideable)
      ? {
          group: tableGroup, id: `${controlId}.hidden-columns`,
          label: `${tableName} table: hidden columns`,
          does: 'Hides these columns and shows every other; an empty value shows them all.',
          values: { kind: 'list', max: allColumnKeys.length, of: toolbarColumns.filter((col) => col.hideable).map((col) => col.key) },
          value: [...hidden].join(','),
          set: (value) => setHidden(listItems(value)),
        }
      : null,
  );
  useAppControl(
    filterableColumns.length
      ? {
          group: tableGroup, id: `${controlId}.filters`,
          label: `${tableName} table: filters`,
          does: `Shows only the rows that meet every condition, as a JSON list of {"column","operator","value"}; none clears them. Columns: ${filterableColumns.map((col) => `${col.key} (${col.kind}${col.options?.length ? `: ${col.options.slice(0, 10).map((option) => option.value).join(' | ')}` : ''})`).join(', ')}. Operators: ${[...new Set(filterableColumns.map((col) => col.kind))].map((kind) => `${kind} ${OPERATORS[kind].join(' | ')}`).join('; ')}. A list operator takes a list of values, between a pair, and the isEmpty and isChecked ones none.`.slice(0, 900),
          values: { kind: 'text', maxLength: 1500 },
          value: filters.length ? JSON.stringify(filters.map(({ column, operator, value }) => ({ column, operator, ...(value === undefined ? {} : { value }) }))) : '',
          /* As a person reads it: each condition by its column's heading. */
          valueLabel: (value) => {
            try {
              const asked = JSON.parse(value) as { column: string; operator: string; value?: unknown }[];
              return asked.map((entry) => [toolbarColumns.find((col) => col.key === entry.column)?.label ?? entry.column, entry.operator, ...(entry.value === undefined ? [] : [Array.isArray(entry.value) ? entry.value.join(', ') : String(entry.value)])].join(' ')).join(', ');
            } catch {
              return value;
            }
          },
          set: (value) => {
            if (value.trim().toLowerCase() === 'none') return setFilters([]);
            let asked: unknown;
            try {
              asked = JSON.parse(value);
            } catch {
              return 'Give the conditions as a JSON list, or none.';
            }
            if (!Array.isArray(asked)) return 'Give the conditions as a JSON list, or none.';
            const next: DataTableFilter[] = [];
            for (const entry of asked as { column?: unknown; operator?: unknown; value?: unknown }[]) {
              const col = filterableColumns.find((one) => one.key === entry?.column);
              if (!col) return `There is no column ${JSON.stringify(entry?.column)} to filter. The columns: ${filterableColumns.map((one) => one.key).join(', ')}.`;
              if (!OPERATORS[col.kind].includes(entry.operator as DataTableFilterOperator)) return `${col.key} takes one of: ${OPERATORS[col.kind].join(', ')}.`;
              next.push({ id: newFilterId(col.key, next), column: col.key, operator: entry.operator as DataTableFilterOperator, ...(entry.value === undefined ? {} : { value: entry.value as DataTableFilter['value'] }) });
            }
            setFilters(next);
          },
        }
      : null,
  );
  useAppControl({
    group: tableGroup, id: `${controlId}.pin-end`,
    label: `${tableName} table: columns pinned to the end`,
    does: 'Pins these columns to the end edge, in order; an empty value unpins them.',
    values: { kind: 'list', max: allColumnKeys.length, of: allColumnKeys },
    value: (currentView.columnPinning?.end ?? []).join(','),
    set: (value) => applyView({ ...currentView, columnPinning: { start: currentView.columnPinning?.start ?? [], end: listItems(value) } }),
  });
  useAppControl({
    group: tableGroup, id: `${controlId}.pin-start`,
    label: `${tableName} table: columns pinned to the start`,
    does: 'Pins these columns to the start edge, in order; an empty value unpins them.',
    values: { kind: 'list', max: allColumnKeys.length, of: allColumnKeys },
    value: (currentView.columnPinning?.start ?? []).join(','),
    set: (value) => applyView({ ...currentView, columnPinning: { start: listItems(value), end: currentView.columnPinning?.end ?? [] } }),
  });
  useAppControl({
    group: tableGroup, id: `${controlId}.column-order`,
    label: `${tableName} table: column order`,
    does: 'Puts the columns in this order, the ones left out after them as they were; an empty value puts them back as the table sets them.',
    values: { kind: 'list', max: allColumnKeys.length, of: allColumnKeys },
    value: (currentView.columnOrder ?? []).join(','),
    set: (value) => applyView({ ...currentView, columnOrder: listItems(value) }),
  });
  const groupableKeys = columns.filter((col) => col.groupable).map((col) => col.key);
  useAppControl(
    groupableKeys.length
      ? {
          group: tableGroup, id: `${controlId}.grouping`,
          label: `${tableName} table: grouped by`,
          does: 'Groups the rows under each value of this column, with a count; none ungroups them.',
          values: ['none', ...groupableKeys],
          value: groupingState.find((key) => groupableKeys.includes(key)) ?? 'none',
          set: (value) => setGroupingState(value === 'none' || !groupableKeys.includes(value) ? [] : [value]),
        }
      : null,
  );
  useAppControl({
    group: tableGroup, id: `${controlId}.density`,
    label: `${tableName} table: row density`,
    does: "Draws the table's rows at the default height or compact.",
    values: ['default', 'compact'],
    value: size,
    set: (value) => setSize(value === 'compact' ? 'compact' : 'default'),
  });
  useAppControl({
    group: tableGroup, id: `${controlId}.column-widths`,
    label: `${tableName} table: column widths`,
    does: 'Sets columns to a width in pixels, as column:pixels.',
    values: { kind: 'list', max: allColumnKeys.length },
    value: Object.entries(currentView.columnWidths ?? {}).map(([key, width]) => `${key}:${width}`).join(','),
    set: (value) =>
      applyView({
        ...currentView,
        columnWidths: {
          ...currentView.columnWidths,
          ...Object.fromEntries(
            listItems(value).flatMap((item) => {
              const [key, width] = item.split(':');
              const col = byKey.get(key);
              const px = Number(width);
              /* Held to the same limits the resize grip is. */
              return col && Number.isFinite(px) ? [[key, clampWidth(col, px)]] : [];
            }),
          ),
        },
      }),
  });
  /* The same ticks, told to a chat that follows the reader (tickedRows.ts). Every match is ticked when a manual table holds them as a query, or when each matching row is. */
  const everyMatch = manual ? allMatching && exceptIds.length === 0 : matchingIds.length > 1 && currentSelection.length === matchingIds.length && matchingIds.every((id) => selectedSet.has(id));
  useTickedRows(
    selectable
      ? { table: controlId, label: tableName, ids: currentSelection, count: allMatching ? Math.max(0, matchCount - exceptIds.length) : currentSelection.length, all: everyMatch }
      : null,
  );
  useAppControl(
    selectable
      ? {
          group: tableGroup, id: `${controlId}.selection`,
          label: `${tableName} table: ticked rows`,
          does: manual ? 'Ticks these rows by id, all-matching for every match, or none.' : 'Ticks these rows by id, or none.',
          values: { kind: 'list', max: Math.max(1, rows.length) },
          /* The whole selection, so an Undo that sets it back restores every tick; every match selected as a query reads all-matching. */
          value: manual && allMatching ? 'all-matching' : currentSelection.join(','),
          set: (value) => {
            if (value === 'all-matching' && manual && setAllMatching) return setAllMatching(true);
            setSelection(value === 'none' ? [] : listItems(value).filter((id) => matchingIds.includes(id)));
          },
        }
      : null,
  );

  const [menuKey, setMenuKey] = useState<string | null>(null);
  const menuItems = (key: string): DropdownMenuEntry[] => {
    const col = byKey.get(key)!;
    const entries: DropdownMenuEntry[] = [];
    const direction = sortDirection(key);
    if (col.sortable) {
      entries.push(
        {
          label: labels.sortAscending,
          icon: 'arrow_upward',
          selected: direction === 'asc',
          onClick: () => setSortTo(key, 'asc'),
        },
        {
          label: labels.sortDescending,
          icon: 'arrow_downward',
          selected: direction === 'desc',
          onClick: () => setSortTo(key, 'desc'),
        },
      );
      if (multiSort && direction === null && currentSorts.length > 0)
        entries.push({ label: labels.addToSort, icon: 'add', onClick: () => setSortTo(key, 'asc', true) });
      if (direction !== null)
        entries.push({
          label: currentSorts.length > 1 ? labels.removeFromSort : labels.clearSort,
          icon: 'close',
          onClick: () => setSortTo(key, null),
        });
    }
    if (col.groupable) {
      if (entries.length) entries.push({ type: 'separator' });
      entries.push(
        groupKey === key
          ? { label: labels.ungroup, icon: 'format_list_bulleted', onClick: () => setGroupingState([]) }
          : { label: labels.groupBy, icon: 'view_agenda', onClick: () => setGroupingState([key]) },
      );
    }
    const region = regionOf(key);
    const block: DropdownMenuEntry[] = [];
    if (!col.locked) {
      if (region !== 'start')
        block.push({ label: labels.pinStart, icon: 'push_pin', onClick: () => pinColumn(key, 'start') });
      if (region !== 'end')
        block.push({ label: labels.pinEnd, icon: 'push_pin', onClick: () => pinColumn(key, 'end') });
      if (region !== 'center')
        block.push({ label: labels.unpin, icon: 'keep_off', onClick: () => pinColumn(key, null) });
    }
    if (canMove(col)) {
      const regionKeys = region === 'start' ? startKeys : region === 'end' ? endKeys : centerKeys;
      const at = regionKeys.indexOf(key);
      block.push(
        { label: labels.moveLeft, icon: 'arrow_back', disabled: at <= 0, onClick: () => moveColumn(key, at - 1) },
        {
          label: labels.moveRight,
          icon: 'arrow_forward',
          disabled: at >= regionKeys.length - 1,
          onClick: () => moveColumn(key, at + 1),
        },
      );
    }
    if (block.length) {
      if (entries.length) entries.push({ type: 'separator' });
      entries.push(...block);
    }
    const sizing: DropdownMenuEntry[] = [];
    if (canResize(col)) {
      sizing.push(
        { label: labels.fit, icon: 'fit_width', onClick: () => fitColumn(key) },
        { label: labels.resetWidth, icon: 'restart_alt', onClick: () => resetWidth(key) },
      );
    }
    if (canHide(col) && visibleKeys.length > 1) {
      sizing.push({ label: labels.hide, icon: 'visibility_off', onClick: () => hideColumn(key) });
    }
    if (sizing.length) {
      if (entries.length) entries.push({ type: 'separator' });
      entries.push(...sizing);
    }
    if (col.filterable ?? true) {
      if (entries.length) entries.push({ type: 'separator' });
      entries.push({ label: filterLabels.filterColumn, icon: 'filter_list', onClick: () => openHeaderFilter(key) });
    }
    return entries;
  };

  /* ---- Grid navigation ------------------------------------------------
       One Tab stop: the active cell, tracked by row id and column key so it
       survives a sort, a filter, a page change or a move. */
  const columnKeysInView = [...utilityKeys, ...visibleKeys, ...(showActions ? ['ds-data-table-actions'] : [])];
  const rowKeysInView = ['header', ...visibleRows.map((row) => row.id)];
  const [active, setActive] = useState<Cell | null>(null);
  const activeCell: Cell = (() => {
    const fallbackRow = visibleRows[0]?.id ?? 'header';
    const fallbackCol = visibleKeys[0] ?? columnKeysInView[0];
    if (!active) return { row: fallbackRow, col: fallbackCol };
    return {
      row: rowKeysInView.includes(active.row) ? active.row : fallbackRow,
      col: columnKeysInView.includes(active.col) ? active.col : fallbackCol,
    };
  })();
  const cellSelector = (cell: Cell) =>
    cell.row === 'header'
      ? `thead [data-col="${CSS.escape(cell.col)}"]`
      : `tbody tr[data-row="${CSS.escape(cell.row)}"] [data-col="${CSS.escape(cell.col)}"]`;
  useEffect(() => {
    if (!pendingFocus) return;
    if (gridMode) tableEl?.querySelector<HTMLElement>(cellSelector(pendingFocus))?.focus();
    // cellSelector is a pure function of the cell; the cell is the dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingFocus?.id]);
  const focusCell = (cell: Cell) => {
    setActive(cell);
    const node = tableEl?.querySelector<HTMLElement>(cellSelector(cell));
    if (node) {
      node.focus();
      return;
    }
    // Virtualised, the row may not be drawn yet: bring it in, then focus it once it is.
    scrollRowIntoView(cell.row);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => tableEl?.querySelector<HTMLElement>(cellSelector(cell))?.focus()),
    );
  };

  /* ---- Editing --------------------------------------------------------
       The table never copies the rows: an open edit holds only its draft.
       A save that returns a promise shows its value as pending until it
       settles; a rejection rolls the cell back, marks it, and is announced
       on the assertive channel. */
  type Editing = {
    row: string;
    /** The cell edited, or in row mode the cell the edit began from. */
    key?: string;
    draft: Record<string, DataTableValue>;
    errors: Record<string, string>;
    /** The edit began with a typed character. */
    replaced?: boolean;
  };
  const [editing, setEditing] = useState<Editing | null>(null);
  const [pending, setPending] = useState<Record<string, Record<string, DataTableValue>>>({});
  const [failed, setFailed] = useState<Record<string, string>>({});
  const [alertMessage, setAlertMessage] = useState('');
  const cellId = (rowId: string, key: string) => `${rowId}\u0000${key}`;
  const rowById = (id: string) => rows.find((row) => row.id === id);
  const kindOf = (col?: DataTableColumn<R>): CellEditorKind | undefined =>
    typeof col?.editor === 'string' ? col.editor : undefined;
  const isLive = (col?: DataTableColumn<R>) => {
    const kind = kindOf(col);
    return kind !== undefined && LIVE_KINDS.has(kind);
  };
  const canEdit = (col: DataTableColumn<R> | undefined, row: R) =>
    !col?.compute &&
    Boolean(col?.editor) &&
    (typeof col?.editable === 'function' ? col.editable(row) : (col?.editable ?? true));
  const valueOf = (row: R, key: string): DataTableValue => {
    const compute = byKey.get(key)?.compute;
    // A computed cell follows the edits pending on the cells it reads.
    if (compute && pending[row.id]) return compute({ ...row.values, ...pending[row.id] });
    return pending[row.id] && key in pending[row.id] ? pending[row.id][key] : row.values[key];
  };
  const rowView = (row: R): R => (pending[row.id] ? { ...row, values: { ...row.values, ...pending[row.id] } } : row);
  const sameValue = (a: DataTableValue, b: DataTableValue) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  const isThenable = (value: unknown): value is Promise<unknown> =>
    typeof (value as Promise<unknown> | undefined)?.then === 'function';

  const save = (row: R, values: Record<string, DataTableValue>) => {
    const keys = Object.keys(values);
    if (keys.length === 0) return;
    const previous = Object.fromEntries(keys.map((key) => [key, row.values[key]]));
    let result: unknown;
    if (editMode === 'row' && onRowEdit) result = onRowEdit({ row, values, previous });
    else {
      const results = keys.map((key) => onCellEdit?.({ row, key, value: values[key], previous: previous[key] }));
      result = results.some(isThenable) ? Promise.all(results) : undefined;
    }
    setFailed((current) => {
      const next = { ...current };
      keys.forEach((key) => delete next[cellId(row.id, key)]);
      return next;
    });
    if (!isThenable(result)) return;
    setPending((current) => ({ ...current, [row.id]: { ...current[row.id], ...values } }));
    const settle = () =>
      setPending((current) => {
        const mine = { ...current[row.id] };
        keys.forEach((key) => delete mine[key]);
        const next = { ...current };
        if (Object.keys(mine).length > 0) next[row.id] = mine;
        else delete next[row.id];
        return next;
      });
    result.then(settle, () => {
      settle();
      const name = rowName(row);
      const message = (key: string) => labels.saveFailed(headerText(byKey.get(key) ?? { key, header: key }), name);
      setFailed((current) => ({
        ...current,
        ...Object.fromEntries(keys.map((key) => [cellId(row.id, key), message(key)])),
      }));
      setAlertMessage(message(keys[0]));
    });
  };

  /** The editable cells of the page in reading order, for Tab. */
  const editableCells = () =>
    visibleRows.flatMap((row) =>
      visibleKeys.filter((key) => canEdit(byKey.get(key), row)).map((key) => ({ row: row.id, col: key })),
    );

  const startEdit = (rowId: string, key?: string, replace?: string) => {
    const row = rowById(rowId);
    if (!row) return;
    if (editMode === 'row') {
      const draft = Object.fromEntries(
        visibleKeys.filter((k) => canEdit(byKey.get(k), row) && !isLive(byKey.get(k))).map((k) => [k, valueOf(row, k)]),
      );
      if (Object.keys(draft).length > 0) setEditing({ row: rowId, key, draft, errors: {} });
      return;
    }
    const col = key === undefined ? undefined : byKey.get(key);
    if (!col || !canEdit(col, row)) return;
    if (isLive(col)) {
      save(row, { [col.key]: !valueOf(row, col.key) });
      return;
    }
    const typed =
      replace === undefined
        ? undefined
        : kindOf(col) === 'number'
          ? Number.isNaN(Number(replace))
            ? null
            : Number(replace)
          : replace;
    setEditing({
      row: rowId,
      key: col.key,
      draft: { [col.key]: replace === undefined ? valueOf(row, col.key) : typed },
      errors: {},
      replaced: replace !== undefined,
    });
  };

  /* Add row: the host adds the row to `rows` and returns its id, and focus
     moves to the new row's first editable cell, where Enter, F2 or a typed
     character edits it. The focus request waits for the row to render. */
  const addRow = () => {
    const result = onRowAdd?.();
    const key = visibleKeys.find((k) => {
      const col = byKey.get(k);
      return Boolean(col?.editor) && !col?.compute && col?.editable !== false && !isLive(col);
    });
    const take = (id: unknown) => {
      if (typeof id === 'string') setPendingFocus({ row: id, col: editMode === 'row' ? 'ds-data-table-actions' : (key ?? visibleKeys[0]) });
    };
    if (isThenable(result)) void result.then(take);
    else take(result);
  };

  const setDraft = (key: string, value: DataTableValue) =>
    setEditing((current) => {
      if (!current) return current;
      const errors = { ...current.errors };
      delete errors[key];
      return { ...current, draft: { ...current.draft, [key]: value }, errors };
    });

  const cancelEdit = () => {
    if (!editing) return;
    setEditing(null);
    setPendingFocus({ row: editing.row, col: editMode === 'row' ? 'ds-data-table-actions' : editing.key! });
  };

  /** Saves the open edit, unless a value fails its check, then moves focus as the key asked. */
  const commitEdit = (
    move: 'stay' | 'down' | 'next' | 'previous' | 'none',
    override?: { key: string; value: DataTableValue },
  ) => {
    if (!editing) return;
    const row = rowById(editing.row);
    if (!row) {
      setEditing(null);
      return;
    }
    const typed = override ? { ...editing.draft, [override.key]: override.value } : editing.draft;
    const errors: Record<string, string> = {};
    /* What an editor holds while it edits becomes the column's value: the
       text of a duration its minutes, and the decimal string of a currency
       field a number again where the column holds numbers. */
    const draft = Object.fromEntries(
      Object.entries(typed).map(([key, value]) => {
        const col = byKey.get(key);
        const kind = kindOf(col);
        if (kind === 'duration' && typeof value === 'string') {
          if (value.trim() === '') return [key, null];
          const minutes = parseDuration(value);
          if (minutes === null) errors[key] = labels.invalidDuration(headerText(col ?? { key, header: key }));
          return [key, minutes ?? value];
        }
        if (kind === 'currency' && typeof value === 'string' && typeof row.values[key] === 'number')
          return [key, value === '' ? null : Number(value)];
        return [key, value];
      }),
    );
    for (const [key, value] of Object.entries(draft)) {
      if (errors[key]) continue;
      const message = byKey.get(key)?.validate?.(value, row);
      if (message) errors[key] = message;
    }
    if (Object.keys(errors).length > 0) {
      setEditing({ ...editing, draft: typed, errors });
      return;
    }
    save(row, Object.fromEntries(Object.entries(draft).filter(([key, value]) => !sameValue(value, valueOf(row, key)))));
    setEditing(null);
    if (move === 'none') return;
    const here = { row: editing.row, col: editMode === 'row' ? 'ds-data-table-actions' : editing.key! };
    if (move === 'down') {
      const at = visibleRows.findIndex((r) => r.id === editing.row);
      const below = visibleRows[at + 1];
      setPendingFocus(below ? { row: below.id, col: here.col } : here);
    } else if (move === 'next' || move === 'previous') {
      const cells = editableCells();
      const at = cells.findIndex((cell) => cell.row === here.row && cell.col === here.col);
      setPendingFocus(cells[at + (move === 'next' ? 1 : -1)] ?? here);
    } else setPendingFocus(here);
  };

  const onEditorKeyDown = (event: React.KeyboardEvent<HTMLDivElement>, kind?: CellEditorKind) => {
    if (event.defaultPrevented) return;
    // An open list inside the editor takes its own Escape and Enter first.
    if (event.currentTarget.querySelector('[aria-expanded="true"]')) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      cancelEdit();
      return;
    }
    if (event.key === 'Enter' && (kind !== 'textarea' || event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      commitEdit(editMode === 'row' || event.shiftKey ? 'stay' : 'down');
      return;
    }
    if (event.key === 'Tab' && editMode === 'cell') {
      event.preventDefault();
      commitEdit(event.shiftKey ? 'previous' : 'next');
    }
  };
  /* A press or a focus move outside the cell's editor saves it, as a
       spreadsheet does. Row mode waits for Save. */
  const onEditorBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    if (editMode === 'row') return;
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    commitEdit('none');
  };

  const linkEl = useLinkComponent(linkComponent);
  const RowLink = linkEl;
  /* The column whose content carries a row's link or button: the row header, else the first column shown. */
  const actionKey = rowHeaderKey ?? visibleKeys[0];
  /* A click on a row's empty space or plain text follows its link or presses
     its button (pressRowLink), so the whole row reads as one target; an open
     editor keeps its clicks. */
  const followRowAction = (event: React.MouseEvent<HTMLTableRowElement>) => {
    if (!editing) pressRowLink(event, `.${baseClass}__row-link`);
  };
  /** An option's label behind its own mark, when it has one. */
  const marked = (option: DataTableOption | undefined, text: string): React.ReactNode =>
    option?.icon ? (
      <span className={`${baseClass}__option`}>
        <span className={`${baseClass}__option-icon`} aria-hidden="true">
          {typeof option.icon === 'string' ? <span className={`material-symbols-rounded ${mirrorClass(option.icon)}`}>{option.icon}</span> : option.icon}
        </span>
        <span className={`${baseClass}__option-label`}>{text}</span>
      </span>
    ) : (
      text
    );
  const typedWords = { checked: labels.checkedValue, unchecked: labels.uncheckedValue, more: labels.moreValues };
  const optionLabel = (col: DataTableColumn<R>) => (v: string) =>
    col.options?.find((option) => option.value === v)?.label ?? v;

  /* ---- Group rows and totals ----------------------------------------- */
  /** Whether a column's calculations read numbers: its type says so, or every value it holds is one. */
  const numericColumn = (col: DataTableColumn<R>) =>
    col.type === 'number' ||
    col.type === 'currency' ||
    col.type === 'duration' ||
    col.type === 'progress' ||
    (!col.type &&
      rows.some((row) => typeof row.values[col.key] === 'number') &&
      rows.every((row) => row.values[col.key] == null || typeof row.values[col.key] === 'number'));
  /** A calculation's result in the column's own terms: an amount through its type, a count plain. */
  const resultText = (col: DataTableColumn<R>, result: Result): string => {
    if (!result) return '';
    const amount = (value: number) =>
      formatNumber(
        col.type === 'currency' || col.type === 'duration' || col.type === 'progress' ? col.type : 'number',
        value,
        col.format,
      );
    if (result.kind === 'amount') return amount(result.value);
    if (result.kind === 'pair') return `${amount(result.value[0])}–${amount(result.value[1])}`;
    if (result.kind === 'percent') return formatPercent(result.value, col.format?.locale ?? locale);
    return String(result.value);
  };
  /** What a group row shows in a column: its `aggregate` over the group's rows. */
  /* A group's subtotal: the calculation the reader picked in the totals
     row, over the group's rows alone, else the column's own aggregate. */
  const groupTotal = (col: DataTableColumn<R>, groupRows: R[]): React.ReactNode => {
    const values = groupRows.map((row) => row.values[col.key]);
    const picked = totalsState[col.key];
    if (picked && picked !== 'none') return resultText(col, calculate(picked, values));
    if (!col.aggregate) return null;
    if (typeof col.aggregate === 'function') return col.aggregate(values, groupRows);
    return resultText(col, calculate(col.aggregate, values));
  };
  const totalPick = (col: DataTableColumn<R>): DataTableTotal =>
    totalsState[col.key] ?? (typeof col.aggregate === 'string' ? col.aggregate : 'none');

  /** A cell's value as text: an option's label, a list joined. */
  const displayOf = (col: DataTableColumn<R>, value: DataTableValue): React.ReactNode => {
    const label = (v: string) => col.options?.find((option) => option.value === v)?.label ?? v;
    if (Array.isArray(value)) return value.map(label).join(', ');
    if (value == null) return value;
    return col.options ? label(String(value)) : typeof value === 'boolean' ? String(value) : value;
  };

  /** A cell's value as it is drawn: its text, behind the option's mark when it is one option. */
  const drawnOf = (col: DataTableColumn<R>, value: DataTableValue): React.ReactNode => {
    const option = typeof value === 'string' ? col.options?.find((one) => one.value === value) : undefined;
    return option ? marked(option, option.label) : displayOf(col, value);
  };

  const onGridKeyDown = (event: React.KeyboardEvent<HTMLTableElement>) => {
    if (!gridMode) return;
    const cellEl = (event.target as HTMLElement).closest<HTMLElement>('[data-col]');
    if (!cellEl || cellEl !== event.target) return;
    const tr = cellEl.closest('tr') as HTMLElement | null;
    const cell: Cell = { row: tr?.dataset.row ?? 'header', col: cellEl.dataset.col! };
    const r = rowKeysInView.indexOf(cell.row);
    const c = columnKeysInView.indexOf(cell.col);
    const isHeader = cell.row === 'header';
    const col = byKey.get(cell.col);
    const go = (row: number, column: number) => {
      event.preventDefault();
      focusCell({
        row: rowKeysInView[Math.max(0, Math.min(rowKeysInView.length - 1, row))],
        col: columnKeysInView[Math.max(0, Math.min(columnKeysInView.length - 1, column))],
      });
    };
    const ctrl = event.ctrlKey || event.metaKey;
    if (isHeader && col && event.altKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault();
      const rtl = getComputedStyle(cellEl).direction === 'rtl';
      resizeBy(cell.col, (event.key === 'ArrowRight') !== rtl ? RESIZE_STEP : -RESIZE_STEP);
      return;
    }
    if (isHeader && col && ctrl && event.shiftKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault();
      if (!canMove(col)) return;
      const region = regionOf(cell.col);
      const regionKeys = region === 'start' ? startKeys : region === 'end' ? endKeys : centerKeys;
      moveColumn(cell.col, regionKeys.indexOf(cell.col) + (logicalArrowKey(event.key, event.currentTarget) === 'ArrowRight' ? 1 : -1));
      return;
    }
    if (!isHeader && rowGrips && event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      event.preventDefault();
      if (sortOwnsOrder) return;
      const at = visibleRows.findIndex((row) => row.id === cell.row);
      moveRow(cell.row, at + (event.key === 'ArrowDown' ? 1 : -1));
      return;
    }
    if (
      isHeader &&
      col &&
      columnMenu &&
      ((event.altKey && event.key === 'ArrowDown') ||
        (event.shiftKey && event.key === 'F10') ||
        event.key === 'ContextMenu')
    ) {
      event.preventDefault();
      setMenuKey(cell.col);
      return;
    }
    /* On a row header, the arrows open and close the row's details, as a
       tree row does: right opens a closed row, left closes an open one, and
       otherwise they move as usual. */
    if (!isHeader && col?.rowHeader && renderDetail && !event.altKey && !ctrl) {
      const open = expandedState.includes(cell.row);
      const forward = (event.key === 'ArrowRight') !== (getComputedStyle(cellEl).direction === 'rtl');
      if ((event.key === 'ArrowRight' || event.key === 'ArrowLeft') && forward !== open) {
        event.preventDefault();
        toggleDetail(cell.row);
        return;
      }
    }
    const editRow = isHeader ? undefined : rowById(cell.row);
    if (col && editRow && canEdit(col, editRow) && !isLive(col) && !editing) {
      if (event.key === 'Enter' || event.key === 'F2') {
        event.preventDefault();
        startEdit(cell.row, cell.col);
        return;
      }
      const kind = kindOf(col);
      const printable = event.key.length === 1 && event.key !== ' ' && !ctrl && !event.altKey;
      if (editMode === 'cell' && printable && kind && TYPED_KINDS.has(kind)) {
        event.preventDefault();
        startEdit(cell.row, cell.col, event.key);
        return;
      }
    }
    // Columns run in the reading direction, so the column to the right is
    // the previous one in a right-to-left table.
    switch (logicalArrowKey(event.key, event.currentTarget)) {
      case 'ArrowRight':
        return go(r, c + 1);
      case 'ArrowLeft':
        return go(r, c - 1);
      case 'ArrowDown':
        return go(r + 1, c);
      case 'ArrowUp':
        return go(r - 1, c);
      case 'Home':
        return ctrl ? go(1, 0) : go(r, 0);
      case 'End':
        return ctrl ? go(rowKeysInView.length - 1, columnKeysInView.length - 1) : go(r, columnKeysInView.length - 1);
      case 'PageDown':
        return go(r + 10, c);
      case 'PageUp':
        return go(Math.max(1, r - 10), c);
      case 'Enter':
      case ' ': {
        // The cell's control: the sort button, the checkbox, a link or button the cell renders.
        const control = cellEl.querySelector<HTMLElement>('[data-cell-control], button, a[href], input');
        if (control) {
          event.preventDefault();
          control.click();
        }
        return;
      }
      default:
    }
  };

  /* ---- Cells --------------------------------------------------------- */
  const pinClass = (key: string) => {
    const region = regionOf(key);
    if (region === 'center') return '';
    const keys = region === 'start' ? startKeys : endKeys;
    const edge = region === 'start' ? keys[keys.length - 1] === key : keys[0] === key;
    return ` ${baseClass}__cell--pinned ${baseClass}__cell--pinned-${region}${edge ? ` ${baseClass}__cell--pinned-edge` : ''}`;
  };
  const utilityPinned = anyPinned && startKeys.length > 0;
  const cellStyle = (key: string, align?: string): React.CSSProperties => {
    const index = indexOfKey.get(key);
    const style: React.CSSProperties = {};
    // A card takes no column widths or pinned offsets.
    if (stacked) return style;
    if (layoutReady) style.width = `var(--ds-dt-w-${index})`;
    else {
      const col = byKey.get(key);
      if (col?.width) style.width = col.width;
    }
    if (regionOf(key) === 'start') style.insetInlineStart = `var(--ds-dt-off-${index})`;
    if (regionOf(key) === 'end') style.insetInlineEnd = `var(--ds-dt-off-${index})`;
    if (align) style.textAlign = align as React.CSSProperties['textAlign'];
    return style;
  };
  const tabProps = (row: string, col: string) =>
    gridMode
      ? {
          tabIndex: activeCell.row === row && activeCell.col === col ? 0 : -1,
          onFocus: () => setActive({ row, col }),
        }
      : {};
  const innerTab = gridMode ? -1 : undefined;
  /* Stacked on a phone the header is kept for a screen reader but not drawn, so its controls leave the tab order:
     a stop nobody can see is a press of Tab that shows nothing. */
  const headerTab = stacked ? -1 : innerTab;
  /* flex-start and flex-end follow the reading direction; left and right
     stay on their screen side. */
  const justify = (align?: string) =>
    (align === 'center' ? 'center' : align === 'end' ? 'flex-end' : align === 'right' ? 'right' : align === 'left' ? 'left' : 'flex-start');
  /** Whether a column sits at the inline end, for what follows its text (the sort glyph, the edit hint). */
  const alignsEnd = (align?: string) => align === 'end' || align === 'right';

  const utilityHeader = (key: string) => {
    const style: React.CSSProperties = { width: utilityWidthOf(key) };
    if (utilityPinned) style.insetInlineStart = `${utilityOffsetOf(key)}px`;
    const pinnedCls = utilityPinned ? ` ${baseClass}__cell--pinned ${baseClass}__cell--pinned-start` : '';
    if (key === 'ds-data-table-grip' || key === 'ds-data-table-expand') {
      return (
        <th
          key={key}
          data-col={key}
          scope="col"
          className={`ds-table__header-cell ${baseClass}__utility${pinnedCls}`}
          style={style}
          {...tabProps('header', key)}
        >
          <span className="ds-visually-hidden">
            {key === 'ds-data-table-grip' ? labels.rowGripColumn : labels.detailsColumn}
          </span>
        </th>
      );
    }
    return (
      <th
        key={key}
        data-col={key}
        scope="col"
        className={`ds-table__header-cell ${baseClass}__utility${pinnedCls}`}
        style={style}
        {...tabProps('header', key)}
      >
        <div className="ds-table__cell-content">
          <Checkbox
            size="compact"
            checked={allVisibleSelected}
            indeterminate={someVisibleSelected}
            onCheckedChange={toggleAllVisible}
            aria-label={selectAllLabel}
            tabIndex={headerTab}
            data-cell-control=""
          />
        </div>
      </th>
    );
  };

  /* The column's own explanation, wherever its name is drawn. */
  const helpOf = (col: DataTableColumn<R>, tabIndex?: number) =>
    col.help ? (
      <span className={`${baseClass}__help`} data-no-drag="">
        <IconButton icon="info" variant="tertiary" size="compact" label={labels.help(headerText(col))} tooltip={col.help} tabIndex={tabIndex} />
      </span>
    ) : null;

  const header = (key: string) => {
    const col = byKey.get(key)!;
    const text = headerText(col);
    /* aria-sort marks one header, the first sort's: the others read their
         rank from the sort button's name. */
    const sortEntry = sortOf(key);
    const sortRank = sortEntry ? currentSorts.indexOf(sortEntry) : -1;
    const sortValue = sortRank === 0 ? (sortEntry!.direction === 'asc' ? 'ascending' : 'descending') : undefined;
    const ranked = sortRank !== -1 && currentSorts.length > 1;
    const movable = canMove(col);
    return (
      <th
        key={key}
        data-col={key}
        scope="col"
        aria-sort={sortValue}
        className={`ds-table__header-cell${pinClass(key)}${movable ? ` ${baseClass}__header--movable` : ''}`}
        style={cellStyle(key, col.align || 'start')}
        onPointerDown={movable ? (event) => startColumnDrag(event, key) : undefined}
        onContextMenu={
          columnMenu
            ? (event) => {
                event.preventDefault();
                setMenuKey(key);
              }
            : undefined
        }
        {...tabProps('header', key)}
      >
        <div
          className={`${baseClass}__header-inner`}
          data-align={alignsEnd(col.align) ? 'end' : col.align === 'center' ? 'center' : undefined}
          style={{
            justifyContent: justify(col.align),
            // In auto layout a declared width is only a hint the browser squeezes when the table runs wide,
            // so a pixel width also holds as the column's floor, set on content the layout cannot shrink.
            minWidth:
              !layoutReady && !stacked && declaredOf(key) ? declaredOf(key)! - 2 * CELL_PADDING[size] : undefined,
          }}
        >
          {col.sortable ? (
            <button
              type="button"
              className={`${baseClass}__sort`}
              aria-label={
                ranked && sortRank > 0
                  ? sortRankLabel(sortLabel(text, sortDirection(key)), sortRank + 1, sortDirection(key)!)
                  : sortLabel(text, sortDirection(key))
              }
              onClick={(event) => cycleSort(key, event.shiftKey)}
              // A Shift-click adds to the sort, so it must not also select the header's text.
              onMouseDown={multiSort ? (event) => event.shiftKey && event.preventDefault() : undefined}
              tabIndex={headerTab}
              data-cell-control=""
            >
              <span className={`${baseClass}__label`}>{col.header}</span>
              <span
                className={[
                  `${baseClass}__sort-icon`,
                  sortEntry ? `${baseClass}__sort-icon--active` : '',
                  'material-symbols-rounded',
                ]
                  .filter(Boolean)
                  .join(' ')}
                aria-hidden="true"
              >
                {sortIcon(key)}
              </span>
              {ranked && (
                <span className={`${baseClass}__sort-rank`} aria-hidden="true">
                  {sortRank + 1}
                </span>
              )}
            </button>
          ) : col.header ? (
            <span className={`${baseClass}__label`}>{col.header}</span>
          ) : (
            <span className="ds-visually-hidden">{col.key}</span>
          )}
          {stacked ? null : helpOf(col, headerTab)}
          {(() => {
            const own = filters.filter((filter) => filter.column === key);
            const editing = own.find((filter) => filter.id === headerFilter);
            const shown = editing ?? own.find(isComplete);
            const column = toolbarColumns.find((c) => c.key === key);
            if (!shown || !column) return null;
            return (
              /* The trigger is a real button, so the header's tab rule reaches it: stacked, the header is not drawn. */
              <span className={`${baseClass}__filter-mark`} data-no-drag="">
                <Popover
                  size="compact"
                  open={headerFilter === shown.id}
                  onOpenChange={(open) => (open ? setHeaderFilter(shown.id) : closeHeaderFilter())}
                  aria-label={filterLabels.filtered(text)}
                  // A menu among the header's menus: DropdownMenu's surface, the editor in a menu row.
                  surface="menu"
                  content={
                    <div className={`${baseClass}__menu-row`}>
                      <FilterEditor
                        column={column}
                        filter={shown}
                        labels={filterLabels}
                        onChange={(next) =>
                          setFilters(filters.map((filter) => (filter.id === next.id ? next : filter)))
                        }
                      />
                    </div>
                  }
                >
                  <button type="button" tabIndex={headerTab} data-cell-control="">
                    <span className="material-symbols-rounded" aria-hidden="true">
                      filter_alt
                    </span>
                  </button>
                </Popover>
              </span>
            );
          })()}
          {columnMenu && (
            <span className={`${baseClass}__menu`} data-no-drag="">
              <DropdownMenu
                size="compact"
                align="end"
                open={menuKey === key}
                onOpenChange={(open) => setMenuKey(open ? key : null)}
                items={menuItems(key)}
                trigger={
                  <IconButton
                    icon="more_horiz"
                    variant="tertiary"
                    size="compact"
                    tooltip={false}
                    label={labels.menu(text)}
                    tabIndex={headerTab}
                  />
                }
              />
            </span>
          )}
        </div>
        {canResize(col) && (
          <span
            className={`${baseClass}__resize`}
            aria-hidden="true"
            data-no-drag=""
            onPointerDown={(event) => startResize(event, key)}
            onDoubleClick={() => fitColumn(key)}
          />
        )}
      </th>
    );
  };

  /* ---- Virtualisation ----------------------------------------------------
     Past VIRTUAL_THRESHOLD rows (or when asked), only the rows in view and
     a few either side are in the DOM, between two spacer rows that hold
     the scroll height. A row and its open details are separate items, each
     measured as it draws. The rows' order, filtering and selection are the
     engine's as ever; only the drawing is windowed. */
  const virtual =
    !stacked &&
    !groups &&
    (virtualize === true ||
      (virtualize === 'auto' && pageSize === undefined && visibleRows.length > VIRTUAL_THRESHOLD));
  const [frameEl, setFrameEl] = useState<HTMLDivElement | null>(null);
  const virtualItems = virtual
    ? visibleRows.flatMap((row) =>
        renderDetail && expandedState.includes(row.id)
          ? [
              { row, part: 'record' as const },
              { row, part: 'detail' as const },
            ]
          : [{ row, part: 'record' as const }],
      )
    : [];
  const frameHeight = typeof maxHeight === 'number' ? maxHeight : VIRTUAL_HEIGHT;
  /* VirtualRows hands back how to scroll an item into view; a cell the
     keyboard moves to may not be drawn yet. */
  const scrollTo = useRef<((index: number) => void) | null>(null);
  const setScroller = useCallback((fn: (index: number) => void) => {
    scrollTo.current = fn;
  }, []);
  const scrollRowIntoView = (rowId: string) => {
    if (!virtual) return;
    const index = virtualItems.findIndex((item) => item.row.id === rowId && item.part === 'record');
    if (index >= 0) scrollTo.current?.(index);
  };

  /* Infinite scroll: a loading row after the rows asks for the next batch
     as it comes into view, once per batch. */
  const loadingRef = useRef<HTMLTableRowElement | null>(null);
  const requestedAt = useRef(-1);
  const loadMore = useRef(onLoadMore);
  useEffect(() => {
    loadMore.current = onLoadMore;
  });
  const rowCount = visibleRows.length;
  const pageRowSet = new Set(pageRows);
  const scrollsInFrame = virtual || maxHeight !== undefined;
  /* With no frame to scroll in, the header and the foot hold against the page's scroll (pageSticky.ts). */
  usePageSticky(stacked || scrollsInFrame ? null : tableEl, { head: stickyHeader, foot: stickyFooter && totalsRow });
  useFootRowHeight(stacked ? null : tableEl, totalsRow);
  useEffect(() => {
    const node = loadingRef.current;
    if (!node || !hasMore) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || requestedAt.current === rowCount) return;
        requestedAt.current = rowCount;
        loadMore.current?.();
      },
      // The rows scroll inside the frame whenever it has a height (always, virtualised), else with the page.
      { root: scrollsInFrame ? frameEl : null, rootMargin: '200px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, rowCount, scrollsInFrame, frameEl]);

  const groupLabel = (key: string) =>
    key === '' ? labels.emptyGroup : (groupCol?.options?.find((option) => option.value === key)?.label ?? key);

  /* A group's lead row: the toggle, the value drawn through its column's
     type and the count in the first column, then each column's group total
     in its own cell. The cells mirror a body row's, so the pinned edges and
     the widths line up. */
  /* The group rows' and the footer's controls sit outside the grid's cell
     navigation (the arrows move through the records), so they keep their
     own Tab stops in every mode: a grid's roving focus would otherwise
     leave them unreachable from the keyboard. */
  const groupRow = (group: { key: string; rows: R[] }) => {
    const expanded = !collapsedGroups.includes(group.key);
    const label = groupLabel(group.key);
    const ids = group.rows.map((row) => row.id);
    const chosen = ids.filter((id) => selectedSet.has(id)).length;
    const raw = group.rows[0]?.values[groupKey!] ?? null;
    return (
      <tr className={`ds-table__row ${baseClass}__group-row`} data-group-row="">
        {utilityKeys.map((key) => {
          const style: React.CSSProperties = stacked ? {} : { width: utilityWidthOf(key) };
          if (utilityPinned && !stacked)
            style.insetInlineStart = `${utilityOffsetOf(key)}px`;
          const pinnedCls = utilityPinned ? ` ${baseClass}__cell--pinned ${baseClass}__cell--pinned-start` : '';
          return (
            <td key={key} className={`ds-table__cell ${baseClass}__utility${pinnedCls}`} style={style}>
              {key === 'ds-data-table-select' && (
                <div className="ds-table__cell-content">
                  <Checkbox
                    size="compact"
                    checked={chosen > 0 && chosen === ids.length}
                    indeterminate={chosen > 0 && chosen < ids.length}
                    onCheckedChange={(checked) =>
                      setSelection(
                        checked
                          ? [...new Set([...currentSelection, ...ids])]
                          : currentSelection.filter((id) => !ids.includes(id)),
                      )
                    }
                    aria-label={labels.selectGroup(label)}
                    tabIndex={0}
                  />
                </div>
              )}
            </td>
          );
        })}
        {cellKeys.map((key, index) => {
          if (key === FILLER_KEY) return <td key={FILLER_KEY} className={`ds-table__cell ${baseClass}__filler`} role="presentation" aria-hidden="true" />;
          const col = byKey.get(key)!;
          if (index === 0)
            return (
              <th
                key={key}
                scope="rowgroup"
                className={`ds-table__cell ${baseClass}__group-cell${pinClass(key)}`}
                style={layoutReady || regionOf(key) !== 'center' ? cellStyle(key) : undefined}
              >
                <div className={`ds-table__cell-content ${baseClass}__group-label`}>
                  <button
                    type="button"
                    className={`${baseClass}__group-toggle`}
                    aria-expanded={expanded}
                    aria-label={labels.groupToggle(label, group.rows.length, expanded)}
                    onClick={() => toggleGroup(group.key)}
                    tabIndex={0}
                  >
                    <span className={`${baseClass}__group-chevron material-symbols-rounded ds-mirror-rtl`} aria-hidden="true">
                      chevron_right
                    </span>
                  </button>
                  <span className={`${baseClass}__group-value`} aria-hidden="true">
                    {group.key === '' ? (
                      labels.emptyGroup
                    ) : groupCol?.type ? (
                      <TypedCell
                        type={groupCol.type}
                        value={raw}
                        format={groupCol.format}
                        options={groupCol.options}
                        words={typedWords}
                        link={linkEl}
                      />
                    ) : (
                      marked(groupCol?.options?.find((option) => option.value === group.key), label)
                    )}
                  </span>
                  <span className={`${baseClass}__group-count`} aria-hidden="true">
                    {labels.groupCount(group.rows.length)}
                  </span>
                </div>
              </th>
            );
          const total = groupTotal(col, group.rows);
          return (
            <td
              key={key}
              className={`ds-table__cell${pinClass(key)}`}
              style={layoutReady || regionOf(key) !== 'center' ? cellStyle(key) : undefined}
            >
              {total != null && total !== '' && (
                <div className="ds-table__cell-content" style={{ justifyContent: justify(col.align) }}>
                  <span className={`${baseClass}__group-total`}>{total}</span>
                </div>
              )}
            </td>
          );
        })}

        {showActions && (
          <td
            className={`ds-table__cell ${baseClass}__actions ${baseClass}__cell--pinned ${baseClass}__cell--pinned-end${actionsEdge}`}
            style={stacked ? undefined : { width: actionsWidth, insetInlineEnd: 0 }}
          />
        )}
      </tr>
    );
  };

  /* The totals footer: one cell per column, each a menu picking its
     calculation over every matching row, its result in the column's terms
     beside the calculation's name. When every total in the row is the same
     calculation, its name would only repeat in each cell, so the cells show
     their values alone (the name stays in each one's accessible name); a row
     that mixes calculations names each. */
  const totalsFooter = () => {
    const picks = new Set(visibleKeys.map((key) => totalPick(byKey.get(key)!)).filter((pick) => pick !== 'none'));
    const oneCalculation = picks.size === 1;
    /* One calculation is named once, at the row's start, in the first column when it totals nothing itself. */
    const leadKey = oneCalculation && visibleKeys.length > 0 && totalPick(byKey.get(visibleKeys[0])!) === 'none' ? visibleKeys[0] : null;
    const shared = oneCalculation ? ([...picks][0] as DataTableTotal) : null;
    /* The cells name their calculation unless the lead word names it for the row: one calculation and a first column free to carry the word. */
    const namedByLead = leadKey !== null;
    return (
    <tfoot className={`ds-table__foot ${baseClass}__totals`}>
      <tr className="ds-table__row">
        {utilityKeys.map((key) => {
          const style: React.CSSProperties = { width: utilityWidthOf(key) };
          if (utilityPinned) style.insetInlineStart = `${utilityOffsetOf(key)}px`;
          const pinnedCls = utilityPinned ? ` ${baseClass}__cell--pinned ${baseClass}__cell--pinned-start` : '';
          return <td key={key} className={`ds-table__cell ${baseClass}__utility${pinnedCls}`} style={style} />;
        })}
        {cellKeys.map((key) => {
          if (key === FILLER_KEY) return <td key={FILLER_KEY} className={`ds-table__cell ${baseClass}__filler`} role="presentation" aria-hidden="true" />;
          const col = byKey.get(key)!;
          const pick = totalPick(col);
          const values = pick === 'none' ? [] : sortedRows.map((row) => row.values[key]);
          const text =
            pick === 'none'
              ? ''
              : typeof col.aggregate === 'function' && !totalsState[key]
                ? col.aggregate(values, sortedRows)
                : resultText(col, calculate(pick, values));
          const offered = TOTALS.filter((total) => !NUMERIC_TOTALS.has(total) || numericColumn(col));
          return (
            <td
              key={key}
              className={`ds-table__cell${pinClass(key)}${key === leadKey ? ` ${baseClass}__totals-lead-cell` : ''}`}
              style={layoutReady || regionOf(key) !== 'center' ? cellStyle(key) : undefined}
            >
              {/* The row's one calculation, named once at its start; the cell's own menu takes its place on hover and focus. Each total's own name still says it. */}
              <div className="ds-table__cell-content" style={{ justifyContent: justify(col.align) }}>
                {key === leadKey && shared ? (
                  <span className={`${baseClass}__totals-lead`} aria-hidden="true">
                    {labels.totalsLead(shared, labels.totals[shared])}
                  </span>
                ) : null}
                <DropdownMenu
                  size="compact"
                  align={alignsEnd(col.align) ? 'end' : 'start'}
                  items={offered.map((total) => ({
                    label: labels.totals[total],
                    selected: total === pick,
                    onClick: () => setTotals({ ...totalsState, [key]: total }),
                  }))}
                  trigger={
                    <button
                      type="button"
                      className={`${baseClass}__total${pick === 'none' ? ` ${baseClass}__total--empty` : ''}`}
                      aria-label={
                        pick === 'none'
                          ? labels.totalsMenu(headerText(col))
                          : labels.totalsValue(headerText(col), labels.totals[pick], String(text ?? ''))
                      }
                      tabIndex={0}
                    >
                      {pick === 'none' ? (
                        <span className={`${baseClass}__total-name`}>{labels.calculate}</span>
                      ) : (
                        <>
                          {namedByLead ? null : <span className={`${baseClass}__total-name`}>{labels.totals[pick]}</span>}
                          {/* A column with nothing to work out says so with a dash, not a name with nothing beside it. */}
                          <span className={`${baseClass}__total-value`}>{text === '' || text == null ? '–' : text}</span>
                        </>
                      )}
                    </button>
                  }
                />
              </div>
            </td>
          );
        })}

        {showActions && (
          <td
            className={`ds-table__cell ${baseClass}__actions ${baseClass}__cell--pinned ${baseClass}__cell--pinned-end${actionsEdge}`}
            style={{ width: actionsWidth, insetInlineEnd: 0 }}
          />
        )}
      </tr>
    </tfoot>
    );
  };

  /* Every column a row draws, for a cell that spans them all. */
  const columnCount = utilityKeys.length + visibleKeys.length + (layoutReady ? 1 : 0) + (showActions ? 1 : 0);

  type Slot = { index: number; measure: (node: Element | null) => void };
  const bodyRow = (row: R, slot?: Slot, part: 'both' | 'record' | 'detail' = 'both') => {
    const isSelected = selectable && selectedSet.has(row.id);
    const name = rowName(row);
    const expandedHere = Boolean(renderDetail) && expandedState.includes(row.id);
    const detailId = `${tableId}-detail-${row.id}`;
    const href = rowHref?.(rowView(row));
    const rowAction = href !== undefined || Boolean(onRowClick);
    const record = (
      <tr
        key={row.id}
        data-row={row.id}
        ref={slot && part === 'record' ? slot.measure : undefined}
        data-index={slot && part === 'record' ? slot.index : undefined}
        aria-rowindex={slot && part === 'record' ? slot.index + 2 : undefined}
        role={stacked ? 'row' : undefined}
        onClick={rowAction ? followRowAction : undefined}
        className={[
          'ds-table__row',
          rowAction ? `${baseClass}__row--action` : '',
          isSelected ? 'ds-table__row--selected' : '',
          editMode === 'row' && editing?.row === row.id ? `${baseClass}__row--editing` : '',
        ]
          .filter(Boolean)
          .join(' ')}
        aria-selected={gridMode && selectable ? isSelected : undefined}
      >
        {utilityKeys.map((key) => {
          // A card sizes the checkbox to itself, beside the title.
          const style: React.CSSProperties = stacked ? {} : { width: utilityWidthOf(key) };
          if (utilityPinned) style.insetInlineStart = `${utilityOffsetOf(key)}px`;
          const pinnedCls = utilityPinned ? ` ${baseClass}__cell--pinned ${baseClass}__cell--pinned-start` : '';
          return (
            <td
              key={key}
              data-col={key}
              role={stacked && !gridMode ? 'cell' : undefined}
              className={`ds-table__cell ${baseClass}__utility${pinnedCls}`}
              style={style}
              {...tabProps(row.id, key)}
            >
              <div className="ds-table__cell-content">
                {key === 'ds-data-table-grip' ? (
                  <button
                    type="button"
                    className={`${baseClass}__grip material-symbols-rounded`}
                    aria-label={labels.rowGrip(name)}
                    aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
                    aria-disabled={sortOwnsOrder || undefined}
                    tabIndex={innerTab}
                    onPointerDown={(event) => startRowDrag(event, row.id)}
                    onKeyDown={(event) => {
                      if (gridMode || !event.altKey || sortOwnsOrder) return;
                      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
                      event.preventDefault();
                      const at = visibleRows.findIndex((r) => r.id === row.id);
                      moveRow(row.id, at + (event.key === 'ArrowDown' ? 1 : -1));
                    }}
                  >
                    drag_indicator
                  </button>
                ) : key === 'ds-data-table-expand' ? (
                  <button
                    type="button"
                    className={`${baseClass}__expand`}
                    aria-expanded={expandedHere}
                    aria-controls={expandedHere ? detailId : undefined}
                    aria-label={labels.toggleDetails(name, expandedHere)}
                    onClick={() => toggleDetail(row.id)}
                    tabIndex={innerTab}
                    data-cell-control=""
                  >
                    <span className={`${baseClass}__expand-chevron material-symbols-rounded ds-mirror-rtl`} aria-hidden="true">
                      chevron_right
                    </span>
                  </button>
                ) : (
                  <Checkbox
                    size="compact"
                    checked={isSelected}
                    onCheckedChange={(checked) => toggleRow(row.id, checked)}
                    aria-label={selectRowLabel(row)}
                    tabIndex={innerTab}
                    data-cell-control=""
                  />
                )}
              </div>
            </td>
          );
        })}
        {cellKeys.map((key) => {
          if (key === FILLER_KEY) return <td key={FILLER_KEY} className={`ds-table__cell ${baseClass}__filler`} role="presentation" aria-hidden="true" />;
          const col = byKey.get(key)!;
          const Cell = col.rowHeader ? 'th' : 'td';
          const kind = kindOf(col);
          const editable = canEdit(col, row);
          const editingHere =
            editing?.row === row.id && (editMode === 'row' ? key in editing.draft : editing.key === key);
          const failure = failed[cellId(row.id, key)];
          const isPending = Boolean(pending[row.id] && key in pending[row.id]);
          const fieldLabel = labels.editField(headerText(col), name);
          const cellClass = [
            'ds-table__cell',
            col.rowHeader ? 'ds-table__cell--row-header' : '',
            editingHere ? `${baseClass}__cell--editing` : '',
            editMode === 'cell' && editable && !isLive(col) ? `${baseClass}__cell--editable` : '',
            isPending ? `${baseClass}__cell--pending` : '',
            failure ? `${baseClass}__cell--failed` : '',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <Cell
              key={key}
              data-col={key}
              scope={col.rowHeader ? 'row' : undefined}
              role={stacked && !gridMode ? (col.rowHeader ? 'rowheader' : 'cell') : undefined}
              className={`${cellClass}${pinClass(key)}`}
              style={layoutReady || regionOf(key) !== 'center' ? cellStyle(key) : undefined}
              aria-busy={isPending || undefined}
              title={failure}
              onDoubleClick={editable && !isLive(col) && !editing ? () => startEdit(row.id, key) : undefined}
              {...tabProps(row.id, key)}
            >
              {stacked && !col.rowHeader && (
                <span className={`${baseClass}__stack-label`}>
                  <span aria-hidden="true">{col.header}</span>
                  {helpOf(col)}
                </span>
              )}
              <div
                className="ds-table__cell-content"
                style={{ justifyContent: stacked ? undefined : justify(col.align) }}
              >
                {(() => {
                  const fit = col.cellText ?? cellText;
                  const value = valueOf(row, key);
                  const raw = value;
                  if (kind === 'checkbox')
                    return (
                      <Checkbox
                        size="compact"
                        checked={Boolean(value)}
                        disabled={!editable}
                        onCheckedChange={(checked) => save(row, { [key]: checked })}
                        aria-label={fieldLabel}
                        tabIndex={innerTab}
                        data-cell-control=""
                      />
                    );
                  if (kind === 'switch')
                    return (
                      <ToggleSwitch
                        size="compact"
                        checked={Boolean(value)}
                        disabled={!editable}
                        onCheckedChange={(checked) => save(row, { [key]: checked })}
                        label={fieldLabel}
                        showLabel={false}
                        tabIndex={innerTab}
                        data-cell-control=""
                      />
                    );
                  const content = col.render ? (
                    col.render(rowView(row))
                  ) : col.type ? (
                    <TypedCell
                      type={col.type}
                      value={raw}
                      format={col.format}
                      options={col.options}
                      words={typedWords}
                      link={linkEl}
                    />
                  ) : (
                    drawnOf(col, raw)
                  );
                  const linked =
                    rowAction && key === actionKey && !editingHere ? (
                      href !== undefined ? (
                        <RowLink href={href} className={`${baseClass}__row-link`} tabIndex={innerTab}>
                          {content}
                        </RowLink>
                      ) : (
                        <button
                          type="button"
                          className={`${baseClass}__row-link`}
                          tabIndex={innerTab}
                          onClick={() => onRowClick?.(rowView(row))}
                        >
                          {content}
                        </button>
                      )
                    ) : (
                      content
                    );
                  if (fit === 'wrap') return linked;
                  return (
                    <span
                      className={`${baseClass}__text ${baseClass}__text--${fit}`}
                      title={
                        fit === 'truncate' || fit === 'lines-2'
                          ? raw == null
                            ? undefined
                            : col.type
                              ? typedText(col.type, raw, col.format, optionLabel(col), typedWords) || undefined
                              : String(displayOf(col, raw))
                          : undefined
                      }
                    >
                      {linked}
                    </span>
                  );
                })()}
              </div>
              {editMode === 'cell' && editable && !isLive(col) && !editingHere && (
                <IconButton
                  className={`${baseClass}__edit-hint${alignsEnd(col.align) ? ` ${baseClass}__edit-hint--start` : ''}`}
                  icon="edit"
                  variant="tertiary"
                  size="compact"
                  label={labels.editCell(headerText(col), name)}
                  tooltip={false}
                  tabIndex={-1}
                  onClick={() => startEdit(row.id, key)}
                />
              )}
              {editingHere && editing && (
                <EditorHost
                  kind={kind ?? 'text'}
                  error={editing.errors[key]}
                  replaced={editing.replaced}
                  autoFocus={
                    editMode === 'cell' ||
                    key === (editing.key && editing.key in editing.draft ? editing.key : Object.keys(editing.draft)[0])
                  }
                  onKeyDown={(event) => onEditorKeyDown(event, kind)}
                  onBlur={onEditorBlur}
                >
                  {typeof col.editor === 'function'
                    ? col.editor({
                        value: editing.draft[key],
                        setValue: (value) => setDraft(key, value),
                        commit: (value) =>
                          editMode === 'row'
                            ? value !== undefined && setDraft(key, value)
                            : commitEdit('stay', value === undefined ? undefined : { key, value }),
                        cancel: cancelEdit,
                        row,
                        size: 'compact',
                        label: fieldLabel,
                        error: editing.errors[key],
                      })
                    : kind &&
                      kind !== 'checkbox' &&
                      kind !== 'switch' && (
                        <CellEditor
                          kind={kind}
                          value={editing.draft[key]}
                          label={fieldLabel}
                          options={col.options}
                          currency={col.format?.currency}
                          locale={col.format?.locale}
                          error={Boolean(editing.errors[key])}
                          open={editMode === 'cell'}
                          onValueChange={(value) => setDraft(key, value)}
                          onChoose={(value) =>
                            editMode === 'cell' ? commitEdit('stay', { key, value }) : setDraft(key, value)
                          }
                        />
                      )}
                </EditorHost>
              )}
            </Cell>
          );
        })}

        {showActions && (
          <td
            data-col="ds-data-table-actions"
            className={`ds-table__cell ${baseClass}__actions ${baseClass}__cell--pinned ${baseClass}__cell--pinned-end${actionsEdge}`}
            style={stacked ? undefined : { width: actionsWidth, insetInlineEnd: 0 }}
            {...tabProps(row.id, 'ds-data-table-actions')}
          >
            <div className={`ds-table__cell-content ${baseClass}__actions-row`}>
              {editMode === 'row' && editing?.row === row.id ? (
                <>
                  <IconButton
                    className={`${baseClass}__save`}
                    icon="check"
                    variant="tertiary"
                    size="compact"
                    label={labels.saveRow(name)}
                    tooltip={labels.saveRow(name)}
                    tooltipPosition="start"
                    onClick={() => commitEdit('stay')}
                    tabIndex={innerTab}
                  />
                  <IconButton
                    className={`${baseClass}__cancel`}
                    icon="close"
                    variant="tertiary"
                    size="compact"
                    label={labels.cancelRow(name)}
                    tooltip={labels.cancelRow(name)}
                    tooltipPosition="start"
                    onClick={cancelEdit}
                    tabIndex={innerTab}
                  />
                </>
              ) : (
                editMode === 'row' &&
                visibleKeys.some((k) => canEdit(byKey.get(k), row) && !isLive(byKey.get(k))) && (
                  <IconButton
                    className={`${baseClass}__inline-action`}
                    icon="edit"
                    variant="tertiary"
                    size="compact"
                    label={labels.editRow(name)}
                    tooltip={labels.editRow(name)}
                    tooltipPosition="start"
                    disabled={editing !== null}
                    onClick={() => startEdit(row.id)}
                    tabIndex={innerTab}
                  />
                )
              )}
              {!(editMode === 'row' && editing?.row === row.id) &&
                actionsFor(row)
                  .filter((action) => action.inline)
                  .map((action) => (
                    <IconButton
                      key={action.id}
                      className={[
                        `${baseClass}__inline-action`,
                        // With no More button beside them, the inline actions are the column's only content, so they show at rest.
                        !actionsFor(row).some((other) => !other.inline) && `${baseClass}__inline-action--rest`,
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      icon={action.icon ?? 'bolt'}
                      variant="tertiary"
                      size="compact"
                      label={labels.rowAction(action.label, name)}
                      tooltip={action.label}
                      tooltipPosition="start"
                      disabled={action.disabled}
                      onClick={action.onSelect}
                      tabIndex={innerTab}
                    />
                  ))}
              {!(editMode === 'row' && editing?.row === row.id) && actionsFor(row).some((action) => !action.inline) && (
                <DropdownMenu
                  size="compact"
                  align="end"
                  items={actionsFor(row)
                    .filter((action) => !action.inline)
                    .map((action) => ({
                      label: action.label,
                      icon: action.icon,
                      destructive: action.destructive,
                      disabled: action.disabled,
                      onClick: action.onSelect,
                    }))}
                  trigger={
                    <IconButton
                      icon="more_horiz"
                      variant="tertiary"
                      size="compact"
                      tooltip={false}
                      label={labels.moreActions(name)}
                      tabIndex={innerTab}
                    />
                  }
                />
              )}
            </div>
          </td>
        )}
      </tr>
    );
    if (part === 'record' || !expandedHere) return record;
    /* The details: one cell across every column, its panel as wide as the
       visible table and held to its start edge, so it stays in view while
       the columns scroll sideways. The width is the stylesheet's, read off
       the frame as a container, so a resize never renders the rows again.
       Rendered only while open. */
    const details = (
      <tr
        key={`${row.id}:detail`}
        className={`ds-table__row ${baseClass}__detail-row`}
        data-detail-for={row.id}
        ref={slot ? slot.measure : undefined}
        data-index={slot?.index}
        aria-rowindex={slot ? slot.index + 2 : undefined}
      >
        <td id={detailId} colSpan={columnCount} className={`ds-table__cell ${baseClass}__detail-cell`}>
          <div className={`${baseClass}__detail`}>
            <div className={`${baseClass}__detail-body`}>{renderDetail!(row)}</div>
          </div>
        </td>
      </tr>
    );
    if (part === 'detail') return details;
    return (
      <React.Fragment key={row.id}>
        {record}
        {details}
      </React.Fragment>
    );
  };

  /* The loading row: the next batch on its way, across the table. */
  const loadWords = {
    errorTitle: "Couldn't load the rows",
    retry: 'Try again',
    loading: 'Loading rows',
    loadingMore: 'Loading more',
    ...loadLabels,
  };

  const loadingRow = (
    <tr ref={loadingRef} className={`ds-table__row ${baseClass}__loading-row`}>
      <td colSpan={columnCount} className={`ds-table__cell ${baseClass}__loading-cell`}>
        <div className={`${baseClass}__loading`} role="status">
          <Spinner size="sm" tone="neutral" />
          <span>{loadWords.loadingMore}</span>
        </div>
      </td>
    </tr>
  );

  /* Loading and failed loads. A first load draws skeleton rows under the
     real header; a refetch keeps the rows on screen, dimmed and inert,
     under a thin progress line; a failure with nothing on screen takes the
     body, and one over rows already shown is a Banner above them. */
  const firstLoad = ((loading && rows.length === 0) || commandLanding) && !error;
  const refreshing = loading && rows.length > 0;
  /* The rows are still catching up with what was typed: the line says so,
     without the dimming, which would flicker on a table that filters at once. */
  const searching = !manual && rows.length > 0 && search.trim().toLowerCase() !== needle;
  /* A load that failed with nothing to show: the body says so, and a count of zero or a page size beside it would say otherwise. */
  const failedEmpty = Boolean(error) && rows.length === 0;
  /* A table with no rows at all, unsearched and unfiltered, says so in its body; a count of zero beside it says nothing more. */
  const holdsNothing = !loading && rows.length === 0 && (!manual || matchCount === 0) && search.trim() === '' && filters.length === 0;
  const retryButton = onRetry && (
    <Button variant="secondary" tone="neutral" size="compact" iconLeft="refresh" label={loadWords.retry} onClick={onRetry} />
  );
  const skeletonRows = Array.from({ length: pageSize ?? 5 }, (_, index) => (
    <tr key={index} className={`ds-table__row ${baseClass}__skeleton-row`} aria-hidden="true">
      {utilityKeys.map((key) => (
        <td key={key} className="ds-table__cell" />
      ))}
      {cellKeys.map((key) =>
        key === FILLER_KEY ? (
          <td key={key} className={`ds-table__cell ${baseClass}__filler`} />
        ) : (
          <td key={key} className="ds-table__cell">
            <div className={`${baseClass}__skeleton`}>
              <Skeleton variant="text" />
            </div>
          </td>
        ),
      )}
      {showActions && <td className="ds-table__cell" />}
    </tr>
  ));

  const hasChrome = searchable || Boolean(toolbar);
  const classes = [
    baseClass,
    refreshing ? `${baseClass}--refreshing` : '',
    roundMarks ? `${baseClass}--round-marks` : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  const tableClasses = [
    'ds-table',
    `ds-table--${size}`,
    striped ? 'ds-table--striped' : '',
    frameless ? 'ds-table--frameless' : 'ds-table--bordered',
    outer ? 'ds-table--outer-control' : '',
    // A stacked card has no columns for a rule to part.
    columnDividers && !frameless && !stacked ? 'ds-table--column-dividers' : '',
    layoutReady ? `${baseClass}__grid--fixed` : '',
    stickyHeader || virtual ? `${baseClass}__grid--sticky` : '',
    !virtual && maxHeight === undefined && !stacked && stickyHeader ? 'ds-table--page-head' : '',
    !virtual && maxHeight === undefined && !stacked && stickyFooter && totalsRow ? 'ds-table--page-foot' : '',
    stacked ? `${baseClass}__grid--stacked` : '',
    stacked && columns.some((col) => col.help) ? `${baseClass}__grid--explained` : '',
    showActions && rowActionsVisibility === 'hover' ? `${baseClass}__grid--actions-hover` : '',
  ]
    .filter(Boolean)
    .join(' ');
  // A virtualised table scrolls its rows inside its frame, so it always has a height to scroll in.
  // Stacked cards scroll with the page: a height there would be a second
  // scroller inside it. A virtualised list still needs its own.
  const frameMax = stacked && !virtual ? undefined : (maxHeight ?? (virtual ? VIRTUAL_HEIGHT : undefined));
  const frameStyle: React.CSSProperties | undefined =
    frameMax !== undefined ? { maxHeight: typeof frameMax === 'number' ? `${frameMax}px` : frameMax } : undefined;

  return (
    <TableContext.Provider value={tableContext}>
      <div {...rest} ref={setRootRef} className={classes}>
        <span className="ds-visually-hidden" aria-live="polite" aria-atomic="true">
          {announcement}
        </span>
        {/* Failed saves only: a value that rolled back must be heard now. */}
        <span className="ds-visually-hidden" aria-live="assertive" aria-atomic="true">
          {alertMessage}
        </span>
        {hasChrome && (
          <div className={`${baseClass}__toolbar`}>
            {toolbar && <div className={`${baseClass}__filters`}>{toolbar}</div>}
            {searchable && (
              <Input
                className={`${baseClass}__search`}
                size={size}
                iconLeft="search"
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                value={search}
                onValueChange={(value: string) => {
                  setSearch(value);
                  setPage(1);
                }}
              />
            )}
          </div>
        )}

        {error && rows.length > 0 && (
          <Banner variant="error" title={loadWords.errorTitle} action={retryButton || undefined} className={`${baseClass}__banner`}>
            {error}
          </Banner>
        )}
        {firstLoad && (
          <span className="ds-visually-hidden" role="status">
            {loadWords.loading}
          </span>
        )}
        {body !== undefined ? (
          <div className={`${baseClass}__body`}>{body}</div>
        ) : visibleRows.length > 0 || firstLoad ? (
          <ScrollRegion
            className={[
              'ds-table__wrapper',
              `${baseClass}__frame`,
              frameless ? `${baseClass}__frame--frameless` : '',
              outer ? `${baseClass}__frame--outer-control` : '',
            ]
              .filter(Boolean)
              .join(' ')}
            style={frameStyle}
            onNode={setFrameEl}
          >
            {(refreshing || searching) && (
              <div className={`${baseClass}__progress`} role="progressbar" aria-label={loadWords.loading} />
            )}
            <table
              ref={setTableEl}
              aria-busy={loading || commandLanding || searching || undefined}
              className={tableClasses}
              // A card layout changes how the table displays, which strips its semantics in some browsers, so it states them.
              role={gridMode ? 'grid' : stacked ? 'table' : undefined}
              aria-rowcount={virtual ? virtualItems.length + 1 : undefined}
              aria-multiselectable={gridMode && selectable ? true : undefined}
              // Names the table for a highlight made in it (rift-ds/chat's readerFocus).
              data-table={controlId}
              // While any row is selected a frameless table's outer controls all show.
              data-selecting={selectable && currentSelection.length > 0 ? '' : undefined}
              style={
                {
                  ...(layoutReady ? layoutVars(widthsState) : {}),
                  ...(showActions ? { '--ds-dt-actions': actionsCount } : {}),
                } as React.CSSProperties
              }
              onKeyDown={onGridKeyDown}
            >
              {caption && <caption className="ds-table__caption ds-visually-hidden">{caption}</caption>}
              <thead className={stacked ? 'ds-table__head ds-visually-hidden' : 'ds-table__head'}>
                <tr className="ds-table__row ds-table__row--header">
                  {utilityKeys.map(utilityHeader)}
                  {cellKeys.map((key) =>
                    key === FILLER_KEY ? (
                      <th key={key} className={`ds-table__header-cell ${baseClass}__filler`} role="presentation" aria-hidden="true" />
                    ) : (
                      header(key)
                    ),
                  )}
                  {showActions && (
                    <th
                      data-col="ds-data-table-actions"
                      scope="col"
                      className={`ds-table__header-cell ${baseClass}__actions ${baseClass}__cell--pinned ${baseClass}__cell--pinned-end${actionsEdge}`}
                      style={{ width: actionsWidth, insetInlineEnd: 0 }}
                      {...tabProps('header', 'ds-data-table-actions')}
                    >
                      <span className="ds-visually-hidden">{labels.actionsColumn}</span>
                    </th>
                  )}
                </tr>
              </thead>
              {firstLoad ? (
                <tbody className="ds-table__body">{skeletonRows}</tbody>
              ) : groups ? (
                groups
                  .map((group) => ({ group, onPage: group.rows.filter((row) => pageRowSet.has(row)) }))
                  .filter(({ onPage }) => onPage.length > 0)
                  .map(({ group, onPage }) => (
                    <tbody
                      key={group.key}
                      className={`ds-table__body ${baseClass}__group`}
                      data-collapsed={collapsedGroups.includes(group.key) || undefined}
                    >
                      {groupRow(group)}
                      {!collapsedGroups.includes(group.key) && onPage.map((row) => bodyRow(row))}
                    </tbody>
                  ))
              ) : virtual ? (
                <tbody className="ds-table__body">
                  <VirtualRows
                    count={virtualItems.length}
                    itemKey={(index) => `${virtualItems[index]?.row.id}:${virtualItems[index]?.part}`}
                    estimate={ESTIMATED_ROW_HEIGHT[size]}
                    overscan={VIRTUAL_OVERSCAN}
                    frame={frameEl}
                    frameHeight={frameHeight}
                    columnCount={columnCount}
                    onScroller={setScroller}
                    renderItem={(index, measure) => {
                      const entry = virtualItems[index];
                      return bodyRow(entry.row, { index, measure }, entry.part);
                    }}
                  />
                  {hasMore && loadingRow}
                </tbody>
              ) : (
                <tbody className="ds-table__body">
                  {visibleRows.map((row) => bodyRow(row))}
                  {hasMore && loadingRow}
                </tbody>
              )}
              {totalsRow && !stacked && totalsFooter()}
            </table>
            <div ref={guideRef} className={`${baseClass}__guide`} hidden aria-hidden="true" />
            <div ref={dropRef} className={`${baseClass}__drop`} hidden aria-hidden="true" />
          </ScrollRegion>
        ) : error ? (
          <EmptyState
            icon="error"
            title={loadWords.errorTitle}
            description={error}
            action={retryButton || undefined}
            tone="error"
            variant={frameless ? 'plain' : 'bordered'}
            size="compact"
            role="alert"
          />
        ) : (
          (emptyState ?? (
            <EmptyState
              icon="search_off"
              title={emptyStateLabels?.title ?? 'No matching rows'}
              description={emptyStateLabels?.description ?? 'Adjust the search or filters and try again.'}
              variant={frameless ? 'plain' : 'bordered'}
              size="compact"
            />
          ))
        )}

        {onRowAdd && body === undefined && (
          <div className={`${baseClass}__add-row`}>
            <Button variant="tertiary" size="compact" iconLeft="add" label={addRowLabel} onClick={addRow} />
          </div>
        )}

        {(pageSize !== undefined || selectable) && (
          <div className={`${baseClass}__footer`}>
            <span className={`${baseClass}__count`}>
              {firstLoad
                ? null
                : selectable && currentSelection.length > 0 && !selectionClaimed
                ? selectedLabel(allMatching ? matchCount - exceptIds.length : currentSelection.length)
                : countClaimed || failedEmpty || holdsNothing
                  ? null
                  : resultsLabel(matchCount)}
            </span>
            {pageSize !== undefined && body === undefined && !failedEmpty && (pageCount > 1 || (pageSizeOptions?.length ?? 0) > 0) && (
              <div className={`${baseClass}__paging`}>
                {pageSizeOptions && pageSizeOptions.length > 0 && (
                  <span className={`${baseClass}__page-size`}>
                    <span className={`${baseClass}__page-size-label`} aria-hidden="true">
                      {pageSizeLabel}
                    </span>
                    <Dropdown
                      size="compact"
                      aria-label={pageSizeLabel}
                      options={[...new Set([...pageSizeOptions, pageSize])]
                        .sort((a, b) => a - b)
                        .map((option) => ({ value: String(option), label: String(option) }))}
                      value={String(pageSize)}
                      onValueChange={(next) => {
                        setPageSize(Number(next));
                        setPage(1);
                      }}
                    />
                  </span>
                )}
                {pageCount > 1 && (
                  <Pagination
                    {...paginationLabels}
                    page={clampedPage}
                    pageCount={pageCount}
                    onPageChange={goToPage}
                    // A phone's width cannot hold the numbered pages, so a narrow table reads "Page X of Y".
                    size={narrow ? 'compact' : size}
                  />
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </TableContext.Provider>
  );
}

/**
 * A stored view made safe for a table's columns as they are now: columns
 * that no longer exist drop out of every part of it, a filter whose
 * condition no longer fits its column's type is dropped, new columns join
 * the end of the column order, and widths clamp to each column's limits.
 * DataTable runs it on every view it applies; run it yourself on a view
 * read from storage before showing it anywhere else.
 */
// eslint-disable-next-line react-refresh/only-export-components -- a view helper the table's API carries
export function reconcileDataTableView<R extends DataTableRow = DataTableRow>(
  view: DataTableView,
  columns: DataTableColumn<R>[],
): DataTableView {
  return reconcileView(
    view,
    columns.map((col) => ({
      key: col.key,
      filterKind: col.type ? TYPE_DEFAULTS[col.type].filter : undefined,
      minWidth: col.minWidth,
      maxWidth: col.maxWidth,
      groupable: col.groupable,
      sortable: col.sortable,
    })),
  );
}

/**
 * A DataTable as something inside it can read and steer: what the reader
 * has set up, which rows match it, which are selected, and the setters
 * TableToolbar itself uses. It is how a control of your own acts on the
 * table, an assistant that filters and selects rows, a "select all
 * overdue" button, a saved-views menu, with the same reach the built-in
 * bar has. Read it with `useDataTable()` from anything rendered inside the
 * table, its `toolbar` slot included.
 */
export interface DataTableHandle {
  /** The table's setup now, as a view: search, filters, sorts, columns, grouping and density. */
  view: DataTableView;
  /** Applies a view, as a saved view or TableToolbar does: the parts it sets replace the table's, reconciled with the columns. */
  applyView: (view: DataTableView) => void;
  /** The ids of every row that matches the search and filters, across every page. In manual mode, the rows the table holds. */
  matchingIds: string[];
  /** How many rows match: `matchingIds.length`, or the server's count (`rowCount`) in manual mode. */
  matchingCount: number;
  /** How many rows the table holds before any search or filter; in manual mode, the server's count (`rowCount`), since the table holds one page. */
  totalCount: number;
  /** The selected rows' ids (with `selectable`). */
  selectedIds: string[];
  /** Selects exactly these rows, firing `onSelectionChange` as a click would. */
  setSelectedIds: (ids: string[]) => void;
  /** Draws skeleton rows in the body while something the reader asked for is on its way (an answer about to change the view), and puts the rows back when it is set false. */
  setPending: (pending: boolean) => void;
  /** The page shown, from 1 (with `pageSize`; 1 otherwise). */
  page: number;
  /** How many pages the matching rows fill. */
  pageCount: number;
  /** Shows a page, held between 1 and `pageCount`, firing `onPageChange` as the pager would. */
  setPage: (page: number) => void;
  /** Whether every group is open, with `grouping`. */
  allGroupsOpen: boolean;
  /** Opens or closes every group at once, as the group header's menu does. */
  setAllGroupsOpen: (open: boolean) => void;
  /** The totals row's calculation per column (with `totalsRow`). */
  totals: Record<string, DataTableTotal>;
  /** Sets the totals row's calculations, firing `onTotalsChange` as its menu would. */
  setTotals: (totals: Record<string, DataTableTotal>) => void;
  /** In manual mode, whether every matching row is selected as a query; absent otherwise. */
  allMatching?: boolean;
  /** In manual mode, selects every matching row as a query (true) or clears it; absent otherwise. */
  setAllMatching?: (on: boolean) => void;
}

/**
 * The surrounding DataTable as a `DataTableHandle`, or null when nothing
 * surrounds it. Render the component that calls it inside the table, in
 * the `toolbar` slot beside or in place of TableToolbar.
 */
// eslint-disable-next-line react-refresh/only-export-components -- the table's handle is part of its public API, beside the component
export function useDataTable(): DataTableHandle | null {
  const table = useContext(TableContext);
  return useMemo(
    () =>
      table && {
        view: table.view,
        applyView: table.applyView,
        matchingIds: table.matchingIds,
        matchingCount: table.matchingCount,
        totalCount: table.total,
        selectedIds: table.selectedIds,
        setSelectedIds: table.setSelectedIds,
        setPending: table.setCommandLanding,
        page: table.page,
        pageCount: table.pageCount,
        setPage: table.setPage,
        allGroupsOpen: table.allGroupsOpen,
        setAllGroupsOpen: table.setAllGroupsOpen,
        totals: table.totals,
        setTotals: table.setTotals,
        allMatching: table.allMatching,
        setAllMatching: table.setAllMatching,
      },
    [table],
  );
}

// eslint-disable-next-line react-refresh/only-export-components -- the period helpers build this table's columns and belong to its API
export { periodColumns, periodsOf, totalOf, type PeriodColumnsOptions, type PeriodUnit, type Period } from './periodColumns';
