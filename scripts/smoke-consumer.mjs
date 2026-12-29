#!/usr/bin/env node
/**
 * Pre-publish consumer smoke test. Packs dist/ into a tarball, scaffolds
 * minimal Vite + React + TypeScript apps in a temp directory, installs the
 * tarball, and runs `tsc` + `vite build`. Three scenarios, for the package's
 * kinds of consumer:
 *
 *   1. The plain consumer: no optional peer installed. The main barrel, a
 *      deep import and the tokens stylesheet must build with none of
 *      recharts, react-markdown, remark-gfm, the Anthropic SDK or the Upstash
 *      packages present (the regression this suite exists to catch: an
 *      optional peer that leaks into the main barrel breaks everyone).
 *
 *   2. The chat consumer: every optional peer installed, the packed bin's
 *      `init chat`, `init app` and `init block` (every block) run against a
 *      scaffolded app-router layout, and the result type-checked and built. This is the proof behind "one command
 *      wires the whole chat": the templates the bin writes must import
 *      subpaths the tarball resolves, the route files must type-check
 *      against the shipped server types, and the mount must bundle.
 *
 *      The same project then runs `init mcp` twice: the first writes the
 *      endpoint into .mcp.json beside a server already there, the second
 *      leaves it alone, so the setup an agent runs is safe to repeat.
 *
 *   3. The actions consumer: the same, with `init chat --actions` in a fresh
 *      project (the bin never overwrites, so it cannot share scenario 2's),
 *      so the propose-and-confirm route, mount and proposal cards are held
 *      to the tarball too.
 *
 * Neither chat scenario is a Next app, so the Next modules the templates
 * import are declared for tsc and aliased to small stubs for Vite.
 *
 *   4. The Next consumer: a real Next app (the website's Next version, no
 *      optional peer), `init app --ai`, `init feature` and every `init block` written in by the
 *      packed bin, the root layout the bin prints, then `next build`. The
 *      Vite scenarios bundle only what their entry imports, so a block page
 *      that imports a name the tarball's JavaScript lacks type-checks there
 *      and still passes; a production Next build compiles every page, the
 *      way a consumer's does. Skip it with --skip-next on a machine without
 *      network access (next/font fetches the base face at build time).
 *
 * Run by the release workflow before `npm stage publish`, and runnable locally
 * after `npm run build:lib`.
 */
import { execSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BIN_NAME, MCP_SERVER_NAME, PACKAGE_NAME, SITE_URL } from './brand.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const distDir = join(repoRoot, 'dist');
const distPkg = JSON.parse(readFileSync(join(distDir, 'package.json'), 'utf8'));

/* The optional peers, from the manifest that ships: whatever is marked
   optional is what scenario 1 must build without and scenario 2 installs. */
const OPTIONAL_PEERS = Object.entries(distPkg.peerDependenciesMeta ?? {})
  .filter(([, meta]) => meta?.optional)
  .map(([name]) => name);

const run = (cmd, cwd) => execSync(cmd, { cwd, stdio: 'inherit' });

const TSCONFIG = {
  compilerOptions: {
    target: 'ES2022',
    lib: ['ES2022', 'DOM', 'DOM.Iterable'],
    module: 'ESNext',
    moduleResolution: 'bundler',
    jsx: 'react-jsx',
    strict: true,
    noEmit: true,
    skipLibCheck: true,
  },
  include: ['src', 'app', 'components'],
};

const VITE_CONFIG = `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ plugins: [react()] });
`;

/* The chat scenarios bundle a mount that reads the route through Next's
   usePathname; this consumer has no Next, so Vite resolves it to a stub. */
const CHAT_VITE_CONFIG = `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { 'next/navigation': fileURLToPath(new URL('./src/next-navigation.ts', import.meta.url)) } },
});
`;

const NEXT_NAVIGATION_STUB = `export function usePathname(): string {
  return '/';
}
`;

/* What the templates need from Next and the platform, declared for tsc. */
const CHAT_ENV_D_TS =
  `declare const process: { env: Record<string, string | undefined> };\n` +
  // The app scaffold's root wrapper imports Next's Link; this Vite consumer
  // has no Next, so its shape is declared for the type-check alone.
  `declare module 'next/link' {\n  const Link: import('react').ComponentType<\n    import('react').ComponentPropsWithRef<'a'> & { href: string }\n  >;\n  export default Link;\n}\n` +
  // The chat mount reads the route for its page context.
  `declare module 'next/navigation' {\n  export function usePathname(): string;\n}\n` +
  // The blocks style themselves with CSS modules, which Next types for
  // an app; this consumer declares them the same way.
  `declare module '*.module.css' {\n  const classes: Record<string, string>;\n  export default classes;\n}\n` +
  // And the app scaffold's font loads through next/font, declared at the
  // shape its call returns.
  `declare module 'next/font/google' {\n  export function Nunito_Sans(options: Record<string, unknown>): { className: string; variable: string };\n}\n`;

const CHAT_MAIN = `import { createRoot } from 'react-dom/client';
import '${PACKAGE_NAME}/tokens/tokens.css';
import { ChatMount } from '../components/chat/ChatMount';
import { scriptChat, type ChatEvent } from '${PACKAGE_NAME}/chat';

// The scripted transport is the no-key path; one exchange proves the type.
const transport = scriptChat().user('Hello').assistant('Hi there.').transport();
void transport;
const kinds: ChatEvent['type'][] = ['status', 'delta', 'done'];
void kinds;

createRoot(document.getElementById('root')!).render(<ChatMount />);
`;

const INDEX_HTML =`<!doctype html><html><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>`;

function scaffold(app, tarball, { peers }) {
  mkdirSync(join(app, 'src'), { recursive: true });
  writeFileSync(
    join(app, 'package.json'),
    JSON.stringify(
      {
        name: 'ds-smoke-consumer',
        private: true,
        type: 'module',
        dependencies: {
          [PACKAGE_NAME]: `file:../${tarball}`,
          react: '^19.0.0',
          'react-dom': '^19.0.0',
          ...Object.fromEntries(peers.map((name) => [name, distPkg.peerDependencies[name]])),
        },
        devDependencies: {
          '@types/react': '^19.0.0',
          '@types/react-dom': '^19.0.0',
          '@vitejs/plugin-react': '^5.0.0',
          typescript: '^5.9.0',
          vite: '^7.0.0',
        },
      },
      null,
      2
    )
  );
  writeFileSync(join(app, 'tsconfig.json'), JSON.stringify(TSCONFIG, null, 2));
  writeFileSync(join(app, 'vite.config.ts'), VITE_CONFIG);
  writeFileSync(join(app, 'index.html'), INDEX_HTML);
}

/* A chat consumer: every optional peer, an app-router shape for the bin to
   find (the templates land under app/ and components/ beside it), and the
   Next declarations and stubs. */
function scaffoldChat(app, tarball) {
  scaffold(app, tarball, { peers: OPTIONAL_PEERS });
  writeFileSync(join(app, 'vite.config.ts'), CHAT_VITE_CONFIG);
  mkdirSync(join(app, 'app'), { recursive: true });
  writeFileSync(join(app, 'app', 'layout.tsx'), `export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }\n`);
  writeFileSync(join(app, 'src', 'env.d.ts'), CHAT_ENV_D_TS);
  writeFileSync(join(app, 'src', 'next-navigation.ts'), NEXT_NAVIGATION_STUB);
  run('npm install --no-fund --no-audit', app);
}

/* What create-next-app leaves at `/`, word for word (isStarterPage in src/cli/init.mjs reads it). */
const STARTER_PAGE = `import Image from "next/image";

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-between py-32 px-16 bg-white dark:bg-black sm:items-start">
        <Image
          className="dark:invert h-5 w-[100px]"
          src="/next.svg"
          alt="Next.js logo"
          width={100}
          height={20}
          priority
        />
        <div className="flex flex-col items-center gap-6 text-center sm:items-start sm:text-left">
          <h1 className="max-w-xs text-3xl font-semibold leading-10 tracking-tight text-black dark:text-zinc-50">
            To get started, edit the{" "}
            <code className="rounded bg-black/[.06] px-1.5 py-0.5 font-mono text-[0.9em] dark:bg-white/[.08]">
              page.tsx
            </code>{" "}
            file.
          </h1>
          <p className="max-w-md text-lg leading-8 text-zinc-600 dark:text-zinc-400">
            Looking for a starting point or more instructions? Head over to{" "}
            <a
              href="https://vercel.com/templates?framework=next.js&utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
              className="font-medium text-zinc-950 dark:text-zinc-50"
            >
              Templates
            </a>{" "}
            or the{" "}
            <a
              href="https://nextjs.org/learn?utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
              className="font-medium text-zinc-950 dark:text-zinc-50"
            >
              Learning
            </a>{" "}
            center.
          </p>
        </div>
        <div className="flex flex-col gap-4 text-base font-medium sm:flex-row">
          <a
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-foreground px-5 text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc] md:w-[158px]"
            href="https://vercel.com/new?utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Image
              className="dark:invert h-[14px] w-4"
              src="/vercel.svg"
              alt="Vercel logomark"
              width={16}
              height={14}
            />
            Deploy Now
          </a>
          <a
            className="flex h-12 w-full items-center justify-center rounded-full border border-solid border-black/[.08] px-5 transition-colors hover:border-transparent hover:bg-black/[.04] dark:border-white/[.145] dark:hover:bg-[#1a1a1a] md:w-[158px]"
            href="https://nextjs.org/docs?utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
            target="_blank"
            rel="noopener noreferrer"
          >
            Documentation
          </a>
        </div>
      </main>
    </div>
  );
}
`;

/* The Next consumer's root layout: the one `init app` prints. */
const NEXT_LAYOUT = `import '${PACKAGE_NAME}/tokens/tokens.css';
import '${PACKAGE_NAME}/tokens/base.css';
import '../components/rift/font.css';
import { riftFont } from '../components/rift/font';
import { ColorModeScript } from '../components/rift/ColorModeScript';
import { RiftRoot } from '../components/rift/RiftRoot';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={riftFont.variable} suppressHydrationWarning>
      <head>
        <ColorModeScript />
      </head>
      <body>
        <RiftRoot>{children}</RiftRoot>
      </body>
    </html>
  );
}
`;

/* create-next-app's root layout, word for word (isStarterLayout in src/cli/init.mjs reads it). */
const STARTER_LAYOUT = `import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Create Next App",
  description: "Generated by create next app",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={\`\${geistSans.variable} \${geistMono.variable} h-full antialiased\`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
`;

const websitePkg = JSON.parse(readFileSync(join(repoRoot, 'website', 'package.json'), 'utf8'));
const skipNext = process.argv.includes('--skip-next');

const work = mkdtempSync(join(tmpdir(), 'ds-smoke-'));
console.log(`▸ Smoke test workspace: ${work}`);

try {
  run(`npm pack --pack-destination "${work}"`, distDir);
  const tarball = readdirSync(work).find((f) => f.endsWith('.tgz'));
  if (!tarball) throw new Error('npm pack produced no tarball');

  /* ---- 1. The plain consumer: no optional peers ------------------------- */
  const plain = join(work, 'plain');
  scaffold(plain, tarball, { peers: [] });
  writeFileSync(
    join(plain, 'src', 'main.tsx'),
    `import { createRoot } from 'react-dom/client';
import '${PACKAGE_NAME}/tokens/tokens.css';
import { Button, Badge, COMPONENT_COUNT } from '${PACKAGE_NAME}';
import { Alert } from '${PACKAGE_NAME}/components/Alert/Alert';
import { THEME_IDS, tokenValue } from '${PACKAGE_NAME}/tokens/values';

createRoot(document.getElementById('root')!).render(
  <main>
    <Button label={\`\${COMPONENT_COUNT} components\`} variant="primary" />
    <Badge label={tokenValue('--color-action-primary-bg', THEME_IDS[0], 'light') ?? 'smoke'} variant="positive" />
    <Alert variant="info" title="Deep import" description="works" />
  </main>
);
`
  );
  run('npm install --no-fund --no-audit', plain);
  run('npx tsc -p tsconfig.json', plain);
  run('npx vite build', plain);
  console.log(
    `✓ Plain consumer: tarball installs, type-checks and builds with none of the optional peers (${OPTIONAL_PEERS.join(', ')}).`
  );

  /* ---- 2. The chat consumer: every peer, plus `init chat` --------------- */
  const chat = join(work, 'chat');
  scaffoldChat(chat, tarball);
  // The packed bin, exactly as npx would run it, writing into the scaffold.
  run(`node node_modules/${PACKAGE_NAME}/bin/${BIN_NAME}.mjs init chat`, chat);
  // And the app scaffold, written into the same project: its root wrapper and
  // colour-mode script land under components/rift/, which the tsconfig
  // includes, so tsc checks them below beside the chat's files.
  run(`node node_modules/${PACKAGE_NAME}/bin/${BIN_NAME}.mjs init app`, chat);
  // And every block, read from the registry the bin ships, so a new block is
  // checked by existing. Their pages land under app/ and the shared shell
  // under components/blocks/, both inside the tsconfig.
  const { blocks } = JSON.parse(
    readFileSync(join(chat, 'node_modules', PACKAGE_NAME, 'bin', 'templates', 'blocks', 'registry.json'), 'utf8')
  );
  for (const block of blocks) {
    run(`node node_modules/${PACKAGE_NAME}/bin/${BIN_NAME}.mjs init block ${block.name}`, chat);
  }
  // And the MCP config, beside a server the project already had: the
  // entry is added, the other kept, and a second run changes nothing.
  writeFileSync(join(chat, '.mcp.json'), JSON.stringify({ mcpServers: { other: { url: 'https://example.com/mcp' } } }));
  run(`node node_modules/${PACKAGE_NAME}/bin/${BIN_NAME}.mjs init mcp`, chat);
  const mcpFirst = readFileSync(join(chat, '.mcp.json'), 'utf8');
  run(`node node_modules/${PACKAGE_NAME}/bin/${BIN_NAME}.mjs init mcp`, chat);
  const servers = JSON.parse(mcpFirst).mcpServers ?? {};
  if (
    servers[MCP_SERVER_NAME]?.url !== `${SITE_URL}/api/mcp` ||
    !servers.other ||
    readFileSync(join(chat, '.mcp.json'), 'utf8') !== mcpFirst
  ) {
    throw new Error(`smoke-consumer: \`init mcp\` did not add ${MCP_SERVER_NAME} to .mcp.json once, keeping the server already there.`);
  }
  // Next's route segment exports and process.env are plain TypeScript; the
  // handlers behind them are the package's. tsc covers the whole scaffold,
  // vite bundles the client half.
  writeFileSync(join(chat, 'src', 'main.tsx'), CHAT_MAIN);
  run('npx tsc -p tsconfig.json', chat);
  run('npx vite build', chat);
  console.log(
    `✓ Chat consumer: \`${BIN_NAME} init chat\`, \`${BIN_NAME} init app\` and \`${BIN_NAME} init block\` (${blocks.length} blocks) scaffold against the tarball; the routes, the mount, the root wrapper, the colour-mode script and every block type-check, and the chat builds. \`${BIN_NAME} init mcp\` adds the endpoint to .mcp.json once and keeps what was there.`
  );

  /* ---- 3. The actions consumer: `init chat --actions` ----------------- */
  const actions = join(work, 'actions');
  scaffoldChat(actions, tarball);
  run(`node node_modules/${PACKAGE_NAME}/bin/${BIN_NAME}.mjs init chat --actions`, actions);
  writeFileSync(join(actions, 'src', 'main.tsx'), CHAT_MAIN);
  run('npx tsc -p tsconfig.json', actions);
  run('npx vite build', actions);
  console.log(
    `✓ Actions consumer: \`${BIN_NAME} init chat --actions\` scaffolds against the tarball; the propose-and-confirm route, the mount and the proposal cards type-check, and the chat builds.`
  );

  /* ---- 4. The Next consumer: every block, through `next build` -------- */
  if (skipNext) {
    console.log('▸ Next consumer skipped (--skip-next).');
  } else {
    const next = join(work, 'next');
    mkdirSync(join(next, 'app'), { recursive: true });
    writeFileSync(
      join(next, 'package.json'),
      JSON.stringify(
        {
          name: 'ds-smoke-next',
          private: true,
          scripts: { build: 'next build' },
          dependencies: {
            [PACKAGE_NAME]: `file:../${tarball}`,
            // Every optional peer, so `init chat` builds here too.
            ...Object.fromEntries(OPTIONAL_PEERS.map((name) => [name, distPkg.peerDependencies[name]])),
            next: websitePkg.dependencies.next,
            react: websitePkg.dependencies.react,
            'react-dom': websitePkg.dependencies['react-dom'],
          },
          devDependencies: {
            '@types/node': '^22.0.0',
            '@types/react': '^19.0.0',
            '@types/react-dom': '^19.0.0',
            typescript: '^5.9.0',
          },
        },
        null,
        2
      )
    );
    writeFileSync(
      join(next, 'tsconfig.json'),
      JSON.stringify(
        {
          compilerOptions: {
            ...TSCONFIG.compilerOptions,
            allowJs: true,
            esModuleInterop: true,
            isolatedModules: true,
            resolveJsonModule: true,
            jsx: 'preserve',
            incremental: true,
            plugins: [{ name: 'next' }],
          },
          include: ['next-env.d.ts', '**/*.ts', '**/*.tsx', '.next/types/**/*.ts'],
          exclude: ['node_modules'],
        },
        null,
        2
      )
    );
    /* create-next-app's default: cacheComponents fails a prerender that reads
       the clock or Math.random() in render, so a library read there breaks
       every route of a fresh app. The page holds the clock-reading components
       unpinned, and the layout mounts the chat as \`init chat\` prints it. */
    writeFileSync(
      join(next, 'next.config.ts'),
      `import type { NextConfig } from 'next';\nconst nextConfig: NextConfig = { cacheComponents: true };\nexport default nextConfig;\n`
    );
    writeFileSync(
      join(next, 'app', 'layout.tsx'),
      `import { ChatMount } from '../components/chat/ChatMount';\n` +
        NEXT_LAYOUT.replace('<RiftRoot>{children}</RiftRoot>', '<RiftRoot>{children}<ChatMount /></RiftRoot>')
    );
    mkdirSync(join(next, 'app', 'clock'), { recursive: true });
    writeFileSync(
      join(next, 'app', 'clock', 'page.tsx'),
      `'use client';\nimport { EventCalendar, Deadline } from '${PACKAGE_NAME}';\n` +
        `export default function Home() { return <main><EventCalendar events={[]} /><Deadline date="2030-01-01" /></main>; }\n`
    );
    run('npm install --no-fund --no-audit', next);
    /* `/` opens the app: create-next-app's untouched page makes way for it, and a page someone wrote never does. */
    const home = join(next, 'app', 'page.tsx');
    const bin = `node node_modules/${PACKAGE_NAME}/bin/${BIN_NAME}.mjs`;
    writeFileSync(home, STARTER_PAGE.replace('Deploy Now', 'Deploy the shop'));
    for (const command of ['init app --ai', 'init block dashboard']) {
      const said = execSync(`${bin} ${command} --dry-run`, { cwd: next, encoding: 'utf8' });
      if (/placeholder/.test(said)) throw new Error(`${command} would replace a page at / that someone wrote`);
    }
    writeFileSync(home, STARTER_PAGE);
    /* The root layout goes the same way: create-next-app's own is replaced, and one changed anywhere is printed for, never written. */
    const layout = join(next, 'app', 'layout.tsx');
    const mounted = readFileSync(layout, 'utf8');
    for (const [text, replaced] of [[STARTER_LAYOUT, true], [STARTER_LAYOUT.replace('{children}</body>', '<Banner />{children}</body>'), false], [STARTER_LAYOUT.replace('Create Next App', 'The shop'), false]]) {
      writeFileSync(layout, text);
      const said = execSync(`${bin} init app --dry-run`, { cwd: next, encoding: 'utf8' });
      if (/in place of create-next-app's own/.test(said) !== replaced) throw new Error(`init app ${replaced ? 'would leave create-next-app\'s root layout' : 'would replace a root layout someone changed'}`);
    }
    writeFileSync(layout, mounted);
    /* The whole app, and a feature added to it: the promise is that nothing else is wired. */
    run(`node node_modules/${PACKAGE_NAME}/bin/${BIN_NAME}.mjs init app --ai`, next);
    if (existsSync(home) || !existsSync(join(next, 'app', '(app)', 'page.tsx'))) throw new Error("init app --ai left create-next-app's page at /");
    run(`node node_modules/${PACKAGE_NAME}/bin/${BIN_NAME}.mjs init feature orders`, next);
    run(`node node_modules/${PACKAGE_NAME}/bin/${BIN_NAME}.mjs init chat`, next);
    const { blocks } = JSON.parse(
      readFileSync(join(next, 'node_modules', PACKAGE_NAME, 'bin', 'templates', 'blocks', 'registry.json'), 'utf8')
    );
    for (const block of blocks) {
      run(`node node_modules/${PACKAGE_NAME}/bin/${BIN_NAME}.mjs init block ${block.name}`, next);
    }
    /* `init app --ai` already wrote these two pages, inside its own frame, so
       the blocks were left out above. In an app without it they stand alone,
       where a clock read in render fails the build. */
    for (const name of ['activity', 'permissions']) {
      cpSync(join(next, 'node_modules', PACKAGE_NAME, 'bin', 'templates', 'blocks', 'app', name), join(next, 'app', `${name}-alone`), { recursive: true });
    }
    /* The framework's mount took the plain chat's place too. Here the plain one
       wraps a page with an id in its address, known only when it is asked for. */
    const templates = join(next, 'node_modules', PACKAGE_NAME, 'bin', 'templates');
    cpSync(join(templates, 'chat', 'components', 'chat', 'ChatMount.tsx'), join(next, 'components', 'chat', 'PlainChatMount.tsx'));
    mkdirSync(join(next, 'app', 'plain-chat', '[id]'), { recursive: true });
    writeFileSync(
      join(next, 'app', 'plain-chat', 'layout.tsx'),
      `import { ChatMount } from '../../components/chat/PlainChatMount';\nexport default function Layout({ children }: { children: React.ReactNode }) { return <ChatMount>{children}</ChatMount>; }\n`
    );
    writeFileSync(join(next, 'app', 'plain-chat', '[id]', 'page.tsx'), `export default function Page() { return <main>One item</main>; }\n`);
    run('npx next build', next);
    console.log(
      `✓ Next consumer: \`${BIN_NAME} init app --ai\` with \`${BIN_NAME} init feature\`, and every \`${BIN_NAME} init block\` (${blocks.length} blocks) and \`${BIN_NAME} init chat\` scaffold into a Next app with cacheComponents on that builds for production against the tarball.`
    );
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
