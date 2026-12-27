import { describe, expect, it } from 'vitest';
import { screenRules, screenTools } from './screen';

/* The screen of a chat with no app: the same page and control tools an app's assistant has (src/app/app.test.ts holds those), with nothing of its records. */
const PAGES = [
  { id: 'home', label: 'Home', path: '/' },
  { id: 'docs', label: 'Docs', path: '/docs', about: 'How to use it.' },
];
const tool = (tools: ReturnType<typeof screenTools>, name: string) => tools.find((each) => each.name === name)!;

describe('screenTools', () => {
  it('opens a listed page by its id, with where they were as the way back', () => {
    const open = tool(screenTools({ pages: PAGES }), 'open_page');
    expect(open.input).toMatchObject({ properties: { page: { enum: ['home', 'docs'] } } });
    const result = open.run({ page: 'docs' }, { path: '/' });
    expect(result.open).toEqual({ path: '/docs', title: 'Docs' });
    expect(result.receipt).toEqual({ kind: 'page', path: '/docs', title: 'Docs', from: { title: 'Home', path: '/' } });
    /* Already there: the card has no way back to offer. */
    expect(open.run({ page: 'docs' }, { path: '/docs' }).receipt).toEqual({ kind: 'page', path: '/docs', title: 'Docs' });
    expect(open.run({ page: 'pricing' }, {}).error).toBe(true);
  });

  it('finds a page the host knows and the model names by its path, and opens nothing the host does not hold', () => {
    const known: Record<string, string> = { '/components/button': 'Button', '/': 'Home' };
    const open = tool(screenTools({ findPage: (asked) => (known[asked] ? { path: asked, title: known[asked] } : null) }), 'open_page');
    expect(open.run({ page: '/components/button' }, { path: '/' }).receipt).toEqual({ kind: 'page', path: '/components/button', title: 'Button', from: { title: 'Home', path: '/' } });
    const missing = open.run({ page: 'https://elsewhere.example' }, { path: '/' });
    expect(missing.error).toBe(true);
    expect(missing.open).toBeUndefined();
    expect(open.trace({ page: '/components/button' })).toBe('Opened Button');
  });

  it('sets a control the page listed, and refuses one it did not, a reading, or a value it would not take', () => {
    const tools = screenTools({ pages: PAGES });
    const controls = [
      { id: 'appearance.mode', label: 'Colour mode', value: 'dark', settable: true, accepts: 'light or dark', values: ['light', 'dark'] },
      { id: 'page.count', label: 'Rows', value: '12', settable: false, accepts: '' },
    ] as never;
    const set = tool(tools, 'use_control');
    expect(set.run({ control: 'appearance.mode', value: 'light' }, { controls })).toMatchObject({ control: { id: 'appearance.mode', value: 'light' }, receipt: { kind: 'control', before: 'dark', value: 'light' } });
    expect(set.run({ control: 'appearance.mode', value: 'sepia' }, { controls }).error).toBe(true);
    expect(set.run({ control: 'page.count', value: '3' }, { controls }).error).toBe(true);
    expect(set.run({ control: 'nothing.here', value: 'x' }, { controls }).error).toBe(true);
    /* Several stop together when one would not take. */
    expect(tool(tools, 'use_controls').run({ controls: [{ control: 'appearance.mode', value: 'light' }, { control: 'nothing.here', value: 'x' }] }, { controls }).controls).toBeUndefined();
  });

  it('leaves the control tools out for a site that registers none, and says only what it can do', () => {
    const tools = screenTools({ pages: PAGES, pagesOnly: true });
    expect(tools.map((each) => each.name)).toEqual(['open_page']);
    expect(screenRules({ pages: PAGES, pagesOnly: true })).not.toContain('use_control');
    expect(screenRules({ pages: PAGES })).toContain('use_control');
  });
});
