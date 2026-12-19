import { describe, expect, it } from 'vitest';
import { actionBlockedBy, nextActionStep, permissionOf, setPermission, type ActionPermissions } from './permissions';

const send = { id: 'send' };
const bill = { id: 'bill', uses: ['create', 'send'] };
const at = (always: string[], blocked: string[]): ActionPermissions => ({ always, blocked });

describe('an action’s permission', () => {
  it('starts on ask, whatever the action', () => {
    expect(permissionOf({}, send)).toBe('ask');
    expect(permissionOf({}, bill)).toBe('ask');
  });

  it('is kept in one list at a time, and ask is neither', () => {
    const always = setPermission({}, 'send', 'always');
    expect(always).toEqual(at(['send'], []));
    const blocked = setPermission(always, 'send', 'blocked');
    expect(blocked).toEqual(at([], ['send']));
    expect(setPermission(blocked, 'send', 'ask')).toEqual(at([], []));
    expect(setPermission(always, 'send', 'always')).toEqual(always);
  });

  it('is blocked with an action whose work it does, its own choice kept for later', () => {
    const permissions = at(['bill'], ['send']);
    expect(permissionOf(permissions, bill)).toBe('blocked');
    expect(actionBlockedBy(permissions, bill)).toBe('send');
    expect(permissionOf(setPermission(permissions, 'send', 'ask'), bill)).toBe('always');
  });
});

describe('what happens next', () => {
  const ASK = { step: 'ask', because: 'first' };
  const CONFIRM = { step: 'confirm' };
  const blocked = (by: string) => ({ step: 'ask', because: 'blocked', by });
  const refuse = (by: string) => ({ step: 'refuse', by });
  it.each([
    /* setting, action, who asked, just allowed, the step */
    ['ask', {}, send, 'person', false, ASK],
    ['ask', {}, send, 'person', true, CONFIRM],
    ['ask', {}, send, 'agent', false, ASK],
    ['ask', {}, send, 'agent', true, CONFIRM],
    ['always', at(['send'], []), send, 'person', false, CONFIRM],
    ['always', at(['send'], []), send, 'agent', false, CONFIRM],
    ['blocked', at([], ['send']), send, 'person', false, blocked('send')],
    ['blocked', at([], ['send']), send, 'person', true, CONFIRM],
    ['blocked', at([], ['send']), send, 'agent', false, refuse('send')],
    ['blocked, whatever an agent says was allowed', at([], ['send']), send, 'agent', true, refuse('send')],
    ['blocked with another', at(['bill'], ['send']), bill, 'person', false, blocked('send')],
    ['blocked with another', at(['bill'], ['send']), bill, 'person', true, CONFIRM],
    ['blocked with another', at(['bill'], ['send']), bill, 'agent', false, refuse('send')],
  ] as const)('%s', (_name, permissions, action, from, allowedOnce, step) => {
    expect(nextActionStep(permissions, action, { from, allowedOnce })).toEqual(step);
  });
});
