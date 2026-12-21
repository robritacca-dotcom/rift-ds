import { describe, expect, it } from 'vitest';
import { stepInto, trailCrumbs, trailTo } from './useTrail';

type Ref = { kind: string; id: string };
const same = (a: Ref, b: Ref) => a.kind === b.kind && a.id === b.id;
const client = { kind: 'client', id: 'c1' };
const invoice = { kind: 'invoice', id: 'i7' };
const payment = { kind: 'payment', id: 'p2' };

describe('a trail through a panel', () => {
  it('adds an item the trail does not hold', () => {
    expect(stepInto([client], invoice, same)).toEqual([client, invoice]);
    expect(stepInto([], client, same)).toEqual([client]);
  });
  it('cuts back to an item it already holds, dropping what came after', () => {
    const trail = [client, invoice, payment];
    expect(stepInto(trail, { ...client }, same)).toEqual([client]);
    expect(stepInto(trail, { ...invoice }, same)).toEqual([client, invoice]);
    expect(stepInto(trail, payment, same)).toEqual(trail);
  });
  it('tells an item by identity unless told how', () => {
    expect(stepInto([client], { ...client })).toHaveLength(2);
    expect(stepInto([client], client)).toHaveLength(1);
  });
  it('says when a trail does not hold an item', () => {
    expect(trailTo([client], invoice, same)).toBeNull();
    expect(trailTo([client, invoice], client, same)).toEqual([client]);
  });
  it('never changes the trail it was given', () => {
    const trail = Object.freeze([client, invoice]);
    stepInto(trail, payment, same);
    stepInto(trail, client, same);
    expect(trail).toEqual([client, invoice]);
  });
  it('writes every step as a link but the last', () => {
    const crumbs = trailCrumbs([client, invoice], { label: (item) => item.id, href: (item) => `/${item.kind}/${item.id}` });
    expect(crumbs).toEqual([{ label: 'c1', href: '/client/c1' }, { label: 'i7' }]);
    expect(trailCrumbs([], { label: () => '', href: () => '' })).toEqual([]);
  });
});
