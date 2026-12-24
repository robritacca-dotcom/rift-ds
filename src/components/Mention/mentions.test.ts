import { describe, expect, it } from 'vitest';
import { findMentionItems, openMentionQuery, splitMentions, type MentionSource } from './mentions';

const listed: MentionSource = { trigger: '@', items: [{ id: 'ines', label: 'Ines Okonjo' }] };
const order = (text: string) => {
  const id = text.match(/^ORD-\d{4}/)?.[0];
  return id ? { id, label: id } : null;
};

describe('a source too long to list', () => {
  it('finds items through its own search', () => {
    const source: MentionSource = { ...listed, search: (query) => [{ id: query, label: `Found ${query}` }] };
    expect(findMentionItems(source, 'x')).toEqual([{ id: 'x', label: 'Found x' }]);
    expect(findMentionItems(listed, 'ines').map(({ id }) => id)).toEqual(['ines']);
  });

  it('is searched by a name of several words, until the sentence goes on past it', () => {
    const searched: MentionSource = { ...listed, search: () => [] };
    const at = (text: string, source = searched) => openMentionQuery(text, text.length, [source])?.query ?? null;
    expect(at('Ask @Ines Ok')).toBe('Ines Ok');
    expect(at('Ask @Ines Okonjo')).toBe('Ines Okonjo');
    expect(at('Ask @Ines Okonjo about it')).toBeNull();
    expect(at('Meet @ noon')).toBeNull();
    expect(at('Ask @Ines\nOk')).toBeNull();
    /* A listed source keeps to one word. */
    expect(at('Ask @Ines Ok', listed)).toBeNull();
  });

  it('reads an item it does not list, beside those it does', () => {
    const segments = splitMentions('Refund @ORD-1234 for @Ines Okonjo', [{ ...listed, match: order }]);
    expect(segments.flatMap((segment) => (segment.type === 'mention' ? [segment.item.id] : []))).toEqual(['ORD-1234', 'ines']);
  });

  it('reads nothing when the name runs on', () => {
    expect(splitMentions('@ORD-12345', [{ ...listed, match: order }])).toEqual([{ type: 'text', text: '@ORD-12345' }]);
  });
});
