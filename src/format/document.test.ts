import { describe, expect, it } from 'vitest';
import { documentTotals, formatDuration, parseDuration } from './index';

describe('documentTotals', () => {
  it('works lines, subtotal, tax and total', () => {
    const t = documentTotals({
      lines: [
        { quantity: '12', rate: '120', taxRate: '13' },
        { quantity: '1', rate: '850', taxRate: '13' },
      ],
    });
    expect(t.lineAmounts).toEqual(['1440.00', '850.00']);
    expect(t.subtotal).toBe('2290.00');
    expect(t.tax).toBe('297.70');
    expect(t.total).toBe('2587.70');
    expect(t.balance).toBe('2587.70');
  });

  it('rounds a line once, at the end', () => {
    const t = documentTotals({ lines: [{ quantity: '1.5', rate: '33.33' }] });
    expect(t.lineAmounts).toEqual(['50.00']);
  });

  it('leaves a zero-rated line out of the tax', () => {
    const t = documentTotals({
      lines: [
        { quantity: '1', rate: '100', taxRate: '10' },
        { quantity: '1', rate: '100' },
      ],
    });
    expect(t.taxes).toEqual([{ rate: '10', base: '100.00', amount: '10.00' }]);
    expect(t.total).toBe('210.00');
  });

  it('takes a percent discount before tax', () => {
    const t = documentTotals({ lines: [{ quantity: '1', rate: '1000', taxRate: '13' }], discount: { percent: '10' } });
    expect(t.discount).toBe('100.00');
    expect(t.tax).toBe('117.00');
    expect(t.total).toBe('1017.00');
  });

  it('shares a fixed discount across rates exactly', () => {
    const t = documentTotals({
      lines: [
        { quantity: '1', rate: '100', taxRate: '10' },
        { quantity: '1', rate: '200', taxRate: '5' },
      ],
      discount: { amount: '10' },
    });
    const bases = t.taxes.map((x) => x.base);
    expect(bases).toEqual(['96.67', '193.33']);
    expect(t.tax).toBe('19.34');
    expect(t.total).toBe('309.34');
  });

  it('never discounts past the subtotal', () => {
    const t = documentTotals({ lines: [{ quantity: '1', rate: '50' }], discount: { amount: '80' } });
    expect(t.discount).toBe('50.00');
    expect(t.total).toBe('0.00');
  });

  it('subtracts part payments into the balance', () => {
    const t = documentTotals({ lines: [{ quantity: '1', rate: '4200' }], paid: '1500' });
    expect(t.paid).toBe('1500.00');
    expect(t.balance).toBe('2700.00');
  });

  it("keeps the currency's own digits", () => {
    const t = documentTotals({ lines: [{ quantity: '3', rate: '1000.4', taxRate: '10' }], currency: 'JPY' });
    expect(t.subtotal).toBe('3001');
    expect(t.tax).toBe('300');
    expect(t.total).toBe('3301');
  });

  it('is zero for an empty document', () => {
    const t = documentTotals({ lines: [] });
    expect(t.total).toBe('0.00');
    expect(t.taxes).toEqual([]);
  });
});

describe('parseDuration', () => {
  it('reads every form as minutes', () => {
    for (const text of ['1:30', '1.5', '1,5', '1.5h', '90m', '90min', '1h 30m', '1h30']) {
      expect(parseDuration(text), text).toBe(90);
    }
    expect(parseDuration('2h')).toBe(120);
    expect(parseDuration('0:05')).toBe(5);
  });

  it('refuses what is not a duration', () => {
    for (const text of ['', 'abc', '1:75', '-1', '1h 30x', '200h']) {
      expect(parseDuration(text), text).toBeNull();
    }
  });
});

describe('formatDuration', () => {
  it('writes the clock form', () => {
    expect(formatDuration(90)).toBe('1:30');
    expect(formatDuration(5)).toBe('0:05');
    expect(formatDuration(-30)).toBe('-0:30');
  });

  it('writes decimal hours in the locale', () => {
    expect(formatDuration(90, { style: 'hours', locale: 'en-US' })).toBe('1.5');
    expect(formatDuration(90, { style: 'hours', locale: 'de-DE' })).toBe('1,5');
  });
});
