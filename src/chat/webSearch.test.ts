import { describe, expect, it } from 'vitest';
import { createWebSearch, githubSource, htmlToText, rank } from './webSearch';
import { pageControlLines, sanitisePageControls, sanitiseSelection } from './selectionContext';

const repo = githubSource('https://github.com/example/ui', {
  ref: 'abc123',
  files: () => ({ 'src/Button.css': '.ds-button {\n  padding-inline: var(--padding-400);\n}', 'README.md': 'A design system.' }),
});

describe('web search', () => {
  it('is the open web through Anthropic when no source is named', () => {
    const search = createWebSearch();
    expect(search.tools).toEqual([]);
    expect(search.serverTools.map((tool) => (tool as { name: string }).name)).toEqual(['web_search', 'web_fetch']);
  });

  it('searches the sources named and finds the line that matches', async () => {
    const [search] = createWebSearch({ sources: [repo] }).tools;
    const result = await search.execute({ query: 'button padding' }, { context: null, request: {} });
    expect(result).toContain('https://github.com/example/ui/blob/abc123/src/Button.css');
    expect(result).toContain('2: padding-inline: var(--padding-400);');
  });

  it('reads a file by line range, and never a URL outside its sources', async () => {
    const [, read] = createWebSearch({ sources: [repo] }).tools;
    expect(await read.execute({ url: 'https://github.com/example/ui/blob/main/src/Button.css#L2' }, { context: null, request: {} })).toContain('2:   padding-inline');
    expect(await read.execute({ url: 'https://evil.example/x' }, { context: null, request: {} })).toContain('outside the sources');
  });

  it('ranks a document holding every term above one holding some', () => {
    const docs = [
      { url: 'a', title: 'a', text: 'tokens only' },
      { url: 'b', title: 'b', text: 'token files as DTCG tokens' },
    ];
    expect(rank(docs, 'dtcg tokens')[0].doc.url).toBe('b');
  });

  it('reads a page as its words, without scripts or markup', () => {
    expect(htmlToText('<title>Hi &amp; bye</title><body><script>x()</script><p>One</p><p>Two</p></body>')).toEqual({ title: 'Hi & bye', text: 'One\nTwo' });
  });
});

describe('controls', () => {
  it('keeps a highlight on a link with where it goes', () => {
    const selection = sanitiseSelection({ text: 'Token files', kind: 'prose', control: { role: 'link', name: 'Token files', href: '/schema/tokens/index.json', newTab: true, popup: 'nope' } });
    expect(selection?.control).toEqual({ role: 'link', name: 'Token files', href: '/schema/tokens/index.json', newTab: true });
  });

  it("writes a page's links and buttons as data, dropping anything malformed", () => {
    const controls = sanitisePageControls([{ role: 'button', name: 'For agents', popup: 'dialog', section: 'Button' }, { role: 'script', name: 'x' }, 'junk']);
    expect(controls).toHaveLength(1);
    expect(pageControlLines(controls)[1]).toBe('- button "For agents" (opens a dialog), under "Button"');
  });
});
