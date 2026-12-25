/** What a question set may hold before the widget draws it. */

import { describe, expect, it } from 'vitest';
import { sanitizeQuestionSet } from './questions';

const ask = (options: string[], other?: boolean) => sanitizeQuestionSet({ questions: [{ prompt: 'What should it be called?', options: options.map((label) => ({ label })), ...(other ? { other } : {}) }] });

describe('sanitizeQuestionSet', () => {
  it('keeps one option beside a typed answer, which is a choice', () => {
    expect(ask(['Name it for me'], true)?.questions[0]).toMatchObject({ other: true, options: [{ label: 'Name it for me' }] });
  });

  it('drops one option on its own, and a question with nothing to answer it with', () => {
    expect(ask(['Name it for me'])).toBeNull();
    expect(ask([])).toBeNull();
  });

  it('keeps that a question can be skipped, and a usual answer only when it is on offer', () => {
    const set = (extra: object) =>
      sanitizeQuestionSet({ questions: [{ prompt: 'Terms?', options: [{ label: 'Net 15' }, { label: 'Net 30' }], ...extra }] })?.questions[0];
    expect(set({ optional: true, defaultValue: 'Net 30' })).toMatchObject({ optional: true, defaultValue: 'net-30' });
    expect(set({ defaultValue: 'Net 90' })).not.toHaveProperty('defaultValue');
    expect(set({ mode: 'multi', defaultValue: 'Net 30' })).not.toHaveProperty('defaultValue');
  });

  it('keeps a question with no options when its answer is typed', () => {
    expect(ask([], true)?.questions[0]).toMatchObject({ other: true, options: [] });
  });

  it('keeps two options with or without a typed answer', () => {
    expect(ask(['Yes', 'No'])?.questions).toHaveLength(1);
    expect(ask(['Yes', 'No'], true)?.questions).toHaveLength(1);
  });
});
