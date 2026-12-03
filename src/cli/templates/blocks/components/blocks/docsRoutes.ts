/**
 * Where the docs index block's page and the docs block's page live, so each
 * links to the other and the docs shell marks the right one as current.
 * Change both if your docs sit elsewhere. A module of its own, not part of
 * DocsShell, because the shell is a client module and the pages that read
 * these are Server Components.
 */
export const DOCS_ROUTES = { index: '/docs', guide: '/guide' } as const;
