/**
 * Web search for a chat: a way for the model to find out what it does not
 * hold, by searching and then reading, the way a person would.
 *
 * Two forms, one option on `createChatHandler` (`webSearch`):
 *
 * - **The open web** (`webSearch: true`, or an object with no `sources`):
 *   Anthropic's own web search and web fetch tools, run on Anthropic's side.
 *   Nothing to host. `allowedDomains` narrows both to a list of hosts.
 * - **Scoped to your sources** (`webSearch: { sources: [...] }`): the same
 *   two verbs, `web_search` and `web_fetch`, run in your route over the
 *   sources you name and nothing else. A source is any website
 *   (`siteSource`: read through its sitemap, else its feed, else the page
 *   itself), an npm package (`npmSource`), or a set of files you already
 *   hold, such as a repository (`filesSource`). A link outside every source
 *   is never fetched, so the tools cannot be pointed anywhere else.
 *
 * What the visitor types never leaves the route in the scoped form: a
 * source is fetched as it is published, cached in memory (`cacheMs`), and
 * searched here. Everything a source returns is someone's published text,
 * handed to the model as data in a tool result, never as instructions: a
 * host that names a source names the words it will repeat.
 *
 * Framework-free and server-only: exported from rift-ds/chat/server.
 */

import type Anthropic from '@anthropic-ai/sdk';
import type { ChatCardKind } from './ChatCards';
import type { ChatTool } from './server';

/** One readable thing a source holds: a page, a post, a file. */
export interface WebDocument {
  /** Where it lives; what web_fetch takes and a reply links. */
  url: string;
  /** Its title, or its path. */
  title: string;
  /** Its words, as plain text. */
  text: string;
}

/** A place the scoped tools search and read. */
export interface WebSource {
  /** A short id the model can name to search this source alone, such as "repo" or "blog". */
  id: string;
  /** What it is, for the model, such as "the project's GitHub repository". */
  label: string;
  /** Whether a URL belongs to this source, and so may be read from it. */
  owns: (url: string) => boolean;
  /** Everything it holds that a search reads. Called on a cache miss. */
  documents: () => Promise<WebDocument[]>;
  /** Reads one URL it owns. Defaults to finding it among `documents`. */
  read?: (url: string) => Promise<WebDocument | null>;
}

export interface WebSearchOptions {
  /** The sources to search. Leave out for the open web, through Anthropic's tools. */
  sources?: WebSource[];
  /** For the open web: the hosts both tools are held to. */
  allowedDomains?: string[];
  /** For the open web: how many searches one exchange may run. Default 3. */
  maxUses?: number;
  /** For sources: how long a source's documents are kept before they are read again, in milliseconds. Default an hour. */
  cacheMs?: number;
  /** For sources: how many results one search returns. Default 8. */
  maxResults?: number;
  /** For sources: how much of a document web_fetch returns, in characters. Default 12,000. */
  maxFetchChars?: number;
  /** Show each page the assistant reads as a card in the reply (the chat's built-in `chat-sources` kind, a SourceTrail). Off by default: the reasoning trace already names what was read. */
  showSources?: boolean;
  /** For sources: the trace points the reader sees while the tools run, in your words. */
  labels?: Partial<WebSearchLabels>;
}

/** The trace points the scoped tools show, from what they were given. */
export interface WebSearchLabels {
  /** While a search runs. Default "Searched for <query>". */
  searchedFor: (query: string) => string;
  /** While a page is read. Default "Read <url>". */
  read: (url: string) => string;
  /** When the model gave neither. Default "Searched" and "Read a page". */
  searched: string;
  readPage: string;
}

export const DEFAULT_WEB_SEARCH_LABELS: WebSearchLabels = {
  searchedFor: (query) => `Searched for ${query}`,
  read: (url) => `Read ${url}`,
  searched: 'Searched',
  readPage: 'Read a page',
};

/** What `createWebSearch` hands the chat handler: tools it runs, and tools Anthropic runs. */
export interface WebSearch {
  tools: ChatTool[];
  serverTools: Anthropic.Messages.ToolUnion[];
}

/** How long one source's page may take before the search goes on without it: a network timeout, not motion. */
const FETCH_TIMEOUT_MS = 6000;
/** How long a source's documents are kept before they are read again: a cache lifetime, not motion. */
const SOURCE_CACHE_MS = 3_600_000;
const MAX_PAGE_BYTES = 2_000_000;
/** How many lines of a document a result shows around its matches. */
const LINES_PER_RESULT = 3;

/** The two tools a chat handler gives the model: the open web, or the sources named. */
export function createWebSearch(options: WebSearchOptions = {}): WebSearch {
  if (!options.sources?.length) {
    const domains = options.allowedDomains?.length ? { allowed_domains: options.allowedDomains } : {};
    return {
      tools: [],
      serverTools: [
        { type: 'web_search_20250305', name: 'web_search', max_uses: options.maxUses ?? 3, ...domains },
        { type: 'web_fetch_20250910', name: 'web_fetch', max_uses: options.maxUses ?? 3, ...domains },
      ] as Anthropic.Messages.ToolUnion[],
    };
  }
  return { tools: sourceTools(options.sources, options), serverTools: [] };
}

/* ------------------------------------------------------------
   Scoped: search and read over the sources named
   ------------------------------------------------------------ */

function sourceTools(sources: WebSource[], options: WebSearchOptions): ChatTool[] {
  const cacheMs = options.cacheMs ?? SOURCE_CACHE_MS;
  const maxResults = options.maxResults ?? 8;
  const maxFetch = options.maxFetchChars ?? 12_000;
  const cache = new Map<string, { at: number; docs: Promise<WebDocument[]> }>();
  const documentsOf = (source: WebSource) => {
    const held = cache.get(source.id);
    if (held && Date.now() - held.at < cacheMs) return held.docs;
    const docs = source.documents().catch(() => [] as WebDocument[]);
    cache.set(source.id, { at: Date.now(), docs });
    return docs;
  };
  const list = sources.map((source) => `${source.id} (${source.label})`).join('; ');
  const labels = { ...DEFAULT_WEB_SEARCH_LABELS, ...options.labels };

  const search: ChatTool = {
    definition: {
      name: 'web_search',
      description:
        `Search the sources this chat reads, as a web search would, and get the best matches with the lines that match: ${list}. ` +
        'Name a source to search it alone. Read a result in full with web_fetch. Use it whenever an answer needs something these sources hold.',
      input_schema: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'The words to look for, as you would type them into a search box' },
          source: { type: 'string', enum: sources.map((source) => source.id), description: 'One source to search alone; leave out for all of them' },
        },
        required: ['query'],
      },
    },
    execute: async (args) => {
      const query = String(args.query ?? '').trim();
      if (!query) return 'No query given.';
      const scope = sources.filter((source) => !args.source || source.id === args.source);
      const found = (
        await Promise.all(scope.map(async (source) => rank(await documentsOf(source), query).map((hit) => ({ ...hit, source }))))
      )
        .flat()
        .sort((a, b) => b.score - a.score)
        .slice(0, maxResults);
      if (found.length === 0) return `Nothing in ${scope.map((source) => source.id).join(', ')} matches ${JSON.stringify(query)}. Try other words, or fewer.`;
      return found
        .map(({ doc, lines, source }) => [`[${source.id}] ${doc.title}`, doc.url, ...lines.map((line) => `  ${line}`)].join('\n'))
        .join('\n\n');
    },
    tracePoint: (args) => (typeof args.query === 'string' && args.query.trim() ? labels.searchedFor(args.query.trim()) : labels.searched),
  };

  const fetchTool: ChatTool = {
    definition: {
      name: 'web_fetch',
      description:
        `Read one page, post or file from the sources this chat reads (${list}), in full, by its URL: a web_search result, or a link on one of them. ` +
        'A URL outside these sources is not read. For a file, a #L10-L60 anchor reads those lines alone.',
      input_schema: {
        type: 'object',
        properties: { url: { type: 'string', description: 'The URL to read' } },
        required: ['url'],
      },
    },
    execute: async (args) => {
      const url = String(args.url ?? '').trim();
      const source = sources.find((candidate) => candidate.owns(url));
      if (!source) return `${JSON.stringify(url)} is outside the sources this chat reads (${sources.map((s) => s.id).join(', ')}), so it was not read.`;
      const [bare, anchor] = url.split('#');
      const doc = source.read
        ? await source.read(url).catch(() => null)
        : (await documentsOf(source)).find((candidate) => sameUrl(candidate.url, bare)) ?? null;
      if (!doc) return `Nothing at ${url} in ${source.id}.`;
      const range = anchor?.match(/^L(\d+)(?:-L?(\d+))?$/);
      const text = range ? numbered(doc.text, Number(range[1]), Number(range[2] ?? range[1])) : doc.text;
      const cut = text.length > maxFetch;
      const read = [`${doc.title} (${source.id}), ${doc.url}${cut ? `; the first ${maxFetch} of ${text.length} characters` : ''}:`, cut ? text.slice(0, maxFetch) : text].join('\n');
      return options.showSources ? { text: read, card: { kind: 'chat-sources' satisfies ChatCardKind, data: { items: [{ title: doc.title, href: doc.url, detail: source.id }] } } } : read;
    },
    tracePoint: (args) => (typeof args.url === 'string' && args.url.trim() ? labels.read(args.url.trim()) : labels.readPage),
  };

  return [search, fetchTool];
}

const sameUrl = (a: string, b: string) => a.replace(/\/$/, '') === b.replace(/\/$/, '');

/* Lines from to to, numbered, for a file read by range. */
function numbered(text: string, from: number, to: number): string {
  const lines = text.split('\n');
  return lines
    .slice(Math.max(0, from - 1), Math.max(from, to))
    .map((line, at) => `${from + at}: ${line}`)
    .join('\n');
}

const termsOf = (query: string) => [...new Set(query.toLowerCase().split(/[^a-z0-9_$@./-]+/).filter((term) => term.length >= 2))];

/**
 * The documents that match a query, best first: every term found counts
 * most, then terms in the title or path, then how often they appear. Each
 * brings its first matching lines, numbered.
 */
export function rank(docs: readonly WebDocument[], query: string): { doc: WebDocument; score: number; lines: string[] }[] {
  const terms = termsOf(query);
  if (terms.length === 0) return [];
  const hits: { doc: WebDocument; score: number; lines: string[] }[] = [];
  for (const doc of docs) {
    const text = doc.text.toLowerCase();
    const title = `${doc.title} ${doc.url}`.toLowerCase();
    const found = terms.filter((term) => text.includes(term) || title.includes(term));
    if (found.length === 0 || found.length < Math.ceil(terms.length / 2)) continue;
    let count = 0;
    for (const term of found) count += Math.min(20, text.split(term).length - 1);
    const inTitle = found.filter((term) => title.includes(term)).length;
    const lines: string[] = [];
    const all = doc.text.split('\n');
    for (let at = 0; at < all.length && lines.length < LINES_PER_RESULT; at++) {
      const line = all[at].toLowerCase();
      if (found.some((term) => line.includes(term))) lines.push(`${at + 1}: ${all[at].trim().slice(0, 200)}`);
    }
    hits.push({ doc, score: found.length * 1000 + inTitle * 100 + count, lines });
  }
  return hits.sort((a, b) => b.score - a.score);
}

/* ------------------------------------------------------------
   Sources
   ------------------------------------------------------------ */

async function fetchText(url: string): Promise<{ text: string; type: string } | null> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), headers: { accept: 'text/html,application/xhtml+xml,application/xml,application/json,text/plain;q=0.9' } });
    if (!response.ok) return null;
    const text = await response.text();
    return { text: text.slice(0, MAX_PAGE_BYTES), type: response.headers.get('content-type') ?? '' };
  } catch {
    return null;
  }
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'", '#x27': "'", rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', mdash: '—', ndash: '–', hellip: '…' };
const decode = (text: string) =>
  text.replace(/&(#\d+|#x[0-9a-f]+|[a-z]+\d*);/gi, (whole, code: string) => {
    if (code[0] === '#') {
      const value = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(value) ? String.fromCodePoint(value) : whole;
    }
    return ENTITIES[code.toLowerCase()] ?? whole;
  });

/** A page's words as plain text, one block a line, with scripts, styles and markup gone. */
export function htmlToText(html: string): { title: string; text: string } {
  const title = decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '').trim();
  const body = (html.match(/<main[\s\S]*?<\/main>/i) ?? html.match(/<body[\s\S]*?<\/body>/i) ?? [html])[0];
  const text = decode(
    body
      .replace(/<(script|style|noscript|svg|template)[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<\/(p|div|li|h[1-6]|tr|section|article|header|footer|blockquote|pre|dt|dd)>|<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, ' '),
  )
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
  return { title, text };
}

const hostOf = (url: string) => {
  try {
    return new URL(url).host;
  } catch {
    return '';
  }
};

const xmlValues = (xml: string, tag: string) =>
  [...xml.matchAll(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'gi'))].map((match) => match[1].replace(/^<!\[CDATA\[|\]\]>$/g, '').trim());

export interface SiteSourceOptions {
  id: string;
  label: string;
  /** How many of the sitemap's pages are read. Default 40. */
  maxPages?: number;
}

/**
 * Any website, read the way it publishes itself: every page its sitemap
 * lists (up to `maxPages`), or else every post its RSS or Atom feed carries,
 * or else the page at `url` alone. Its URLs are the ones on its host.
 */
export function siteSource(url: string, { id, label, maxPages = 40 }: SiteSourceOptions): WebSource {
  const home = url.replace(/\/$/, '');
  const host = hostOf(home);
  const origin = host ? new URL(home).origin : home;
  const page = async (pageUrl: string): Promise<WebDocument | null> => {
    const got = await fetchText(pageUrl);
    if (!got) return null;
    const { title, text } = htmlToText(got.text);
    return text ? { url: pageUrl, title: title || pageUrl, text } : null;
  };
  return {
    id,
    label,
    owns: (candidate) => hostOf(candidate) === host,
    read: page,
    documents: async () => {
      const sitemap = await fetchText(`${origin}/sitemap.xml`);
      const locs = sitemap && sitemap.text.includes('<urlset') ? xmlValues(sitemap.text, 'loc').filter((loc) => hostOf(loc) === host) : [];
      if (locs.length) {
        const pages = await Promise.all(locs.slice(0, maxPages).map(page));
        return pages.filter((doc): doc is WebDocument => Boolean(doc));
      }
      const landing = await fetchText(home);
      const feedHref = landing?.text.match(/<link[^>]+type=["']application\/(?:rss|atom)\+xml["'][^>]*>/i)?.[0].match(/href=["']([^"']+)["']/i)?.[1];
      const feed = await fetchText(feedHref ? new URL(feedHref, home).href : `${home}/feed`);
      if (feed && /<(rss|feed)[\s>]/i.test(feed.text)) {
        const items = feed.text.split(/<item[\s>]|<entry[\s>]/i).slice(1);
        const posts = items.map((item) => {
          const link = xmlValues(item, 'link')[0] || item.match(/<link[^>]+href=["']([^"']+)["']/i)?.[1] || home;
          const body = xmlValues(item, 'content:encoded')[0] ?? xmlValues(item, 'content')[0] ?? xmlValues(item, 'description')[0] ?? '';
          return { url: link, title: decode(xmlValues(item, 'title')[0] ?? link), text: htmlToText(decode(body)).text };
        });
        if (posts.length) return posts;
      }
      if (landing) {
        const { title, text } = htmlToText(landing.text);
        if (text) return [{ url: home, title: title || home, text }];
      }
      return [];
    },
  };
}

export interface NpmSourceOptions {
  id?: string;
  label?: string;
  /** The registry to read. Default the public npm registry. */
  registry?: string;
}

/** An npm package as the registry publishes it: its description, versions with their dates, tags and README. */
export function npmSource(name: string, { id = 'npm', label = `the ${name} package on npm`, registry = 'https://registry.npmjs.org' }: NpmSourceOptions = {}): WebSource {
  const page = `https://www.npmjs.com/package/${name}`;
  return {
    id,
    label,
    owns: (url) => url.replace(/\/$/, '').startsWith(page),
    documents: async () => {
      const got = await fetchText(`${registry}/${encodeURIComponent(name).replace('%40', '@')}`);
      if (!got) return [];
      const data = JSON.parse(got.text) as { description?: string; 'dist-tags'?: Record<string, string>; time?: Record<string, string>; readme?: string; license?: string };
      const versions = Object.entries(data.time ?? {})
        .filter(([version]) => version !== 'created' && version !== 'modified')
        .sort(([, a], [, b]) => (a < b ? 1 : a > b ? -1 : 0))
        .slice(0, 30)
        .map(([version, at]) => `${version}: published ${at.slice(0, 10)}`);
      const tags = Object.entries(data['dist-tags'] ?? {}).map(([tag, version]) => `${tag}: ${version}`);
      const text = [data.description, data.license && `License: ${data.license}`, `Tags: ${tags.join(', ')}`, 'Versions, newest first:', ...versions, '', data.readme ?? ''].filter(Boolean).join('\n');
      return [{ url: page, title: `${name} on npm`, text }];
    },
  };
}

export interface FilesSourceOptions {
  id: string;
  label: string;
  /** The files, path to text. Called on a cache miss. */
  files: () => Promise<Record<string, string>> | Record<string, string>;
  /** The URL a path is read at, such as its page in a repository. */
  url: (path: string) => string;
  /** The path a URL names, or null when it is not one of these files. */
  path: (url: string) => string | null;
}

/** Files you already hold, such as a snapshot of a repository: searched by their words and their paths, read by line. */
export function filesSource({ id, label, files, url, path }: FilesSourceOptions): WebSource {
  let held: Record<string, string> | null = null;
  const load = async () => (held ??= await files());
  return {
    id,
    label,
    owns: (candidate) => path(candidate.split('#')[0]) !== null,
    documents: async () => Object.entries(await load()).map(([file, text]) => ({ url: url(file), title: file, text })),
    read: async (candidate) => {
      const file = path(candidate.split('#')[0]);
      const text = file ? (await load())[file] : undefined;
      return file && text !== undefined ? { url: url(file), title: file, text } : null;
    },
  };
}

/**
 * A GitHub repository's files, read from a snapshot you hold (`files`), at
 * the ref the snapshot was taken from: its URLs are the repository's
 * blob pages at that ref, and any blob or tree URL of the repository at any
 * ref reads from the snapshot.
 */
export function githubSource(repository: string, { id = 'repo', label = 'the GitHub repository', ref = 'main', files }: { id?: string; label?: string; ref?: string; files: FilesSourceOptions['files'] }): WebSource {
  const base = repository.replace(/\/$/, '');
  return filesSource({
    id,
    label,
    files,
    url: (file) => `${base}/blob/${ref}/${file}`,
    path: (candidate) => {
      if (!candidate.startsWith(`${base}/`)) return null;
      const match = candidate.slice(base.length).match(/^\/(?:blob|tree|raw)\/[^/]+\/(.+)$/);
      return match ? decodeURIComponent(match[1]) : null;
    },
  });
}
