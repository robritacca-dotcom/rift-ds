import { describe, expect, it } from 'vitest';
import { actionBlockedBy, nextActionStep, permissionOf, setPermission, type ActionPermissions } from './permissions';

const send = { id: 'send' };
const bill = { id: 'bill', uses: ['create', 'send'] };
const at = (always: string[], blocked: string[], ask: string[] = []): ActionPermissions => ({ always, ask, blocked });

describe('an action’s permission', () => {
  it('starts on ask for an action that does not say how much harm it can do', () => {
    expect(permissionOf({}, send)).toBe('ask');
    expect(permissionOf({}, bill)).toBe('ask');
  });

  it('is kept in one list at a time', () => {
    const always = setPermission({}, 'send', 'always');
    expect(always).toEqual(at(['send'], []));
    const blocked = setPermission(always, 'send', 'blocked');
    expect(blocked).toEqual(at([], ['send']));
    expect(setPermission(blocked, 'send', 'ask')).toEqual(at([], [], ['send']));
    expect(setPermission(always, 'send', 'always')).toEqual(always);
  });

  it('is blocked with an action whose work it does, its own choice kept for later', () => {
    const permissions = at(['bill'], ['send']);
    expect(permissionOf(permissions, bill)).toBe('blocked');
    expect(actionBlockedBy(permissions, bill)).toBe('send');
    expect(permissionOf(setPermission(permissions, 'send', 'ask'), bill)).toBe('always');
  });
});

describe('where a permission starts', () => {
  it('is Always allow but for the most harmful, and for an action that does not say', () => {
    expect((['none', 'low', 'medium', 'high', undefined] as const).map((impact) => permissionOf({}, { id: 'send', impact }))).toEqual(['always', 'always', 'always', 'ask', 'ask']);
  });

  it('gives way to what the person picks, Ask first included', () => {
    const light = { id: 'send', impact: 'low' } as const;
    const asked = setPermission({}, 'send', 'ask');
    expect(permissionOf(asked, light)).toBe('ask');
    expect(nextActionStep(asked, light, { from: 'agent' })).toEqual({ step: 'ask', because: 'first' });
    expect(permissionOf(setPermission(asked, 'send', 'always'), light)).toBe('always');
  });
});

describe('what happens next', () => {
  const ASK = { step: 'ask', because: 'first' };
  const CONFIRM = { step: 'confirm' };
  const APPLY = { step: 'apply' };
  const refuse = (by: string) => ({ step: 'refuse', by });
  it.each([
    /* setting, action, who asked, just allowed, the step */
    ['ask', {}, send, 'person', false, CONFIRM],
    ['ask', {}, send, 'person', true, CONFIRM],
    ['ask', {}, send, 'agent', false, ASK],
    ['ask, answered on the page', {}, send, 'agent', true, APPLY],
    ['always', at(['send'], []), send, 'person', false, APPLY],
    ['always', at(['send'], []), send, 'agent', false, APPLY],
    ['blocked', at([], ['send']), send, 'person', false, refuse('send')],
    ['blocked, whatever was allowed once', at([], ['send']), send, 'person', true, refuse('send')],
    ['blocked', at([], ['send']), send, 'agent', false, refuse('send')],
    ['blocked, whatever an agent says was allowed', at([], ['send']), send, 'agent', true, refuse('send')],
    ['blocked with another', at(['bill'], ['send']), bill, 'person', false, refuse('send')],
    ['blocked with another', at(['bill'], ['send']), bill, 'person', true, refuse('send')],
    ['blocked with another', at(['bill'], ['send']), bill, 'agent', false, refuse('send')],
  ] as const)('%s', (_name, permissions, action, from, allowedOnce, step) => {
    expect(nextActionStep(permissions, action, { from, allowedOnce })).toEqual(step);
  });
});
