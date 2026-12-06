import { describe, expect, it } from 'vitest';
import { dataTableFilterKind, dataTableFilterOperators, isValuelessOperator, matchesDataTableFilter } from './filters';

describe('DataTable filter vocabulary', () => {
  it('gives each column type its filter kind', () => {
    expect(dataTableFilterKind('currency')).toBe('number');
    expect(dataTableFilterKind('date')).toBe('date');
    expect(dataTableFilterKind('checkbox')).toBe('boolean');
  });

  it("lists a kind's operators, first the one a new filter starts with", () => {
    expect(dataTableFilterOperators('enum')[0]).toBe('isAnyOf');
    expect(dataTableFilterOperators('text')).not.toContain('isAnyOf');
    expect(dataTableFilterOperators('text', { view: true })).toContain('isAnyOf');
  });

  it('knows which operators take no value', () => {
    expect(isValuelessOperator('isEmpty')).toBe(true);
    expect(isValuelessOperator('contains')).toBe(false);
  });

  it('matches a value as the table does', () => {
    expect(matchesDataTableFilter({ column: 'stage', operator: 'isAnyOf', value: ['won'] }, 'won')).toBe(true);
    expect(matchesDataTableFilter({ column: 'stage', operator: 'isAnyOf', value: ['won'] }, 'lost')).toBe(false);
    expect(matchesDataTableFilter({ column: 'value', operator: 'gt', value: 100 }, 250)).toBe(true);
    // A filter still missing its value keeps every row, as a fresh chip does.
    expect(matchesDataTableFilter({ column: 'value', operator: 'gt' }, 5)).toBe(true);
  });
});
