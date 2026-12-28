import { describe, expect, it } from 'vitest';
import type { RecordChange } from './define';
import { packChanges, unpackChanges } from './pack';

const cancel = (at: number): RecordChange => ({ kind: 'edit', entity: 'orders', id: `ORD-10${String(at).padStart(5, '0')}`, before: { status: 'Placed', payment: 'Paid', refund: null }, after: { status: 'Cancelled', payment: 'Refunded', refund: `${at * 13}.50` } });

describe('packChanges', () => {
  it('gives back the same list in the same order, whatever is in it', () => {
    const changes: RecordChange[] = [
      { kind: 'create', entity: 'storefronts', id: 'etsy', values: { name: 'Etsy', status: 'Open' } },
      ...Array.from({ length: 5 }, (_, at) => cancel(at)),
      { kind: 'edit', entity: 'products', id: 'chair', before: { price: '524.00' }, after: { price: '249.00' } },
      { kind: 'edit', entity: 'orders', id: 'ORD-9', before: { status: 'Placed' }, after: { status: 'Shipped' } },
      { kind: 'remove', entity: 'plans', id: 'p1', values: { kind: 'Restock' } },
      ...Array.from({ length: 3 }, (_, at) => cancel(at + 40)),
    ];
    expect(unpackChanges(packChanges(changes))).toEqual(changes);
    expect(unpackChanges(packChanges([]))).toEqual([]);
  });

  it('keeps a change over many records in a fraction of the room', () => {
    const changes = Array.from({ length: 493 }, (_, at) => cancel(at));
    const [plain, packed] = [JSON.stringify(changes).length, JSON.stringify(packChanges(changes)).length];
    /* The ids and the one field that differs on each; the two that all share are said once. */
    expect(packed).toBeLessThan(plain / 5);
    expect(packed).toBeLessThan(493 * 30);
    expect(unpackChanges(JSON.parse(JSON.stringify(packChanges(changes))))).toEqual(changes);
  });

  it('reads a list that was kept before packing, and nothing as nothing', () => {
    const changes = [cancel(1)];
    expect(unpackChanges(changes)).toEqual(changes);
    expect(unpackChanges(undefined)).toEqual([]);
  });
});
