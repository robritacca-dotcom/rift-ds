import Link from "next/link";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { AI_APP_SNIPPET } from "@/lib/install-snippets";
import { CodeBlock } from "rift-ds/components/CodeBlock/CodeBlock";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import { Table } from "rift-ds/components/Table/Table";
import { CHAT_EVENT_KINDS, chatWidget, type ChatEvent } from "rift-ds/chat";
import { PACKAGE_NAME } from "@/config/brand.generated";
import { AGENT_SKILLS } from "@/data/agent-skills";
import { SITE_URL } from "@/lib/structuredData";
import s from "./page.module.css";

/* The one guide to agents in an app: setup, backend and API. It opens with a
   choice, then takes each way in once: a whole app from its features
   (rift-ds/app), the chat alone, the panel over a backend, and the engine
   under a UI of the reader's own. What the chat looks like, its parts, its
   cards and every state are on the chat's component page
   (/components/ai-chat), and nothing here explains them a second time. The
   command and the packages come from the widget registry and the event kinds
   from the package. The file lists and the env names are hand mirrors of the
   init bin's templates (src/cli/templates/chat/), held to them in both
   directions by scripts/validate-chat-widget.mjs. */

/** The skill the build rules ship as. */
const RULES_SKILL = AGENT_SKILLS.find(({ name }) => name.endsWith("agent-ready"))!.name;

const WAYS = [
  { id: "app", want: "An app whose records the chat and outside agents can change", start: `npx ${PACKAGE_NAME} init app --ai`, use: `${PACKAGE_NAME}/app`, href: "#app", section: "An app with an assistant" },
  { id: "chat", want: "A chat in a Next.js app", start: `npx ${PACKAGE_NAME} ${chatWidget.command}`, use: `${PACKAGE_NAME}/chat/server`, href: "#chat", section: "A chat on its own" },
  { id: "backend", want: "The chat panel over a backend you have", start: `npm install ${PACKAGE_NAME}`, use: `${PACKAGE_NAME}/chat`, href: "#backend", section: "Your own backend" },
  { id: "headless", want: "The chat engine under your own UI", start: `npm install ${PACKAGE_NAME}`, use: `${PACKAGE_NAME}/chat`, href: "#headless", section: "Your own UI" },
];


const FEATURE_SNIPPET = `import { defineEntity, defineFeature } from '${PACKAGE_NAME}/app';

const records = defineEntity<Product>('products', {
  one: 'product',
  many: 'products',
  name: (product) => product.name,
  fields: {
    name: 'Name',
    price: { label: 'Price', format: 'money', currency: 'USD' },
    stock: { label: 'Stock', format: 'number' },
  },
});

export const products = defineFeature({
  id: 'products',
  label: 'Products',
  icon: 'inventory_2',
  path: '/products',
  records: [records],
  actions: [
    records.action({
      id: 'edit-product',
      label: 'Edit product',
      description: 'Changes a product: its price or its stock.',
      done: 'updated',
      icon: 'edit',
      params: {
        price: { kind: 'amount', label: 'Price', description: 'What it sells for.', min: '0.01' },
        stock: { kind: 'number', label: 'Stock', description: 'How many are left.', min: 0 },
      },
      apply: (product, params) => params,
    }),
  ],
});`;


const APP_SNIPPET = `export const app = defineApp({
  name: 'Corner Shop',
  features: [products, orders],
  // Every page that is not a feature's own, so the assistant can open it.
  pages: [
    { id: 'home', label: 'Home', path: '/', about: 'Today at a glance.' },
    { id: 'low-stock', label: 'Low stock', path: '/products/low-stock', about: 'Products under ten left.' },
  ],
});`;

const PLACE_SNIPPET = `const products = defineEntity<Product>('products', {
  one: 'product',
  many: 'products',
  name: (product) => product.name,
  // Where one is shown: "open the oat milk" takes the person there.
  page: (id) => \`/products/\${id}\`,
});

// In the chat's mount: the composer names the page the next message is about.
const context = useAppChatContext(usePathname());
<ChatLauncher label="Ask" widget={{ title: 'Assistant', context }} />`;


const PAGE_SNIPPET = `const { records } = useAppRecords<Product>('products');

<AppActionButton action="edit-product" records={[product.id]} label="Edit" />

// The same action from a row's menu, a toolbar or a key: one hook, one dialog.
const edit = useAppAction('edit-product');
<DataTable rowActions={(row) => [{ id: 'edit', label: 'Edit', onSelect: () => edit.run({ records: [row.id] }) }]} />
{edit.dialog}`;


const SERVER_SNIPPET = `export const server = createAppServer({
  app,
  // Who is asking, from your own sign-in. Null is nobody, who can do nothing.
  person: async (request) => readSession(request),
  // Your records: what this person may see, and one change written whole.
  data: {
    read: (kind, person) => db.list(kind, person.id),
    write: (changes, { key }) => db.transaction((tx) => save(tx, changes, key)),
  },
  // Permissions, previews and the log.
  store: createUpstashStore({ url, token }),
  // "Today" is each person's own date. Name a zone to hold everyone to one.
  timeZone: 'America/New_York',
  // An action your own code should make: an email to send, a payment to take.
  handlers: { 'email-customer': (changes, { key }) => sendEmail(changes, key) },
});

createAppHandler(server);                            // /api/app   the pages and the cards
createChatHandler({ app: server, system, models });  // /api/chat  the assistant, its voice and its model
createAppMcpHandler(server);                         // /api/mcp   outside agents`;


const FOLLOWS = [
  { id: "page", gets: "A page", how: "A table of its records and a button for each action, with its form already filled in. Replace it with your own design when you are ready." },
  { id: "context", gets: "The chat’s context", how: "It knows the page you are on and the record you have open, so “raise this to $20” needs nothing more." },
  { id: "chat", gets: "The chat’s actions", how: "It finds the records, proposes one change or several on a card, undoes one when asked, and draws a chart from the records." },
  { id: "mcp", gets: "MCP", how: "An outside agent, such as Claude, finds the same records and makes the same changes." },
  { id: "permissions", gets: "Permissions", how: "A row for each action, set to Blocked, Ask first or Always allow. It starts on Always allow unless it can do real harm." },
  { id: "activity", gets: "Activity", how: "A line for every change and every undo, with who made it." },
];

const PROMISES = [
  { id: "shown", promise: "What you saw is what is written", how: "Allowing it names a preview the server kept. If a record has moved since, nothing is written." },
  { id: "once", promise: "A change happens once", how: "Press twice, retry after a dropped connection, or both at once: one change, and the same answer." },
  { id: "undo", promise: "Undo takes back the right change", how: "An undo names its change, so a retry never reverses a second one. An action that cannot be undone says so before you allow it." },
  { id: "log", promise: "No change without its line", how: "Making a change and logging it are one step." },
  { id: "trust", promise: "The browser is never believed", how: "Permissions, previews and the log stay on the server, and an agent’s key cannot reach the page that grants permission." },
];

const PERMISSIONS = [
  { id: "blocked", setting: "Blocked", what: "Never. The assistant says so and links to your Permissions page, the only place it can be allowed. An agent is refused, with nothing shown to you." },
  { id: "ask", setting: "Ask first", what: "Each change waits on a card until the person allows it, once or always. An agent waits while your page shows the change, and your yes makes it even if the agent has stopped waiting." },
  { id: "always", setting: "Always allow", what: "The change is made at once, and its card says what changed." },
];

const INSTALL_SNIPPET = `npm install ${PACKAGE_NAME}
npx ${PACKAGE_NAME} ${chatWidget.command}`;


/** What the command writes, relative to the app. Mirrors src/cli/templates/chat/. */
const SCAFFOLD_FILES = [
  "app/api/chat/route.ts",
  "app/api/chat/followups/route.ts",
  "app/api/chat/feedback/route.ts",
  "app/api/chat/guardrails.ts",
  "components/chat/ChatMount.tsx",
  "components/chat/models.ts",
  ".env.chat.example",
];

/* What --actions writes in place of the plain route and mount, and adds. */
const ACTIONS_SCAFFOLD_FILES = [
  "app/api/chat/route.ts",
  "components/chat/ChatMount.tsx",
  "components/chat/proposals/actions.ts",
  "components/chat/proposals/confirmation.ts",
  "components/chat/proposals/presses.tsx",
  "components/chat/proposals/ProposalCard.tsx",
  "components/chat/proposals/renderers.tsx",
];

const MOUNT_SNIPPET = `// app/layout.tsx
import { ChatMount } from '../components/chat/ChatMount';

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <ChatMount>{children}</ChatMount>
      </body>
    </html>
  );
}`;


/** The env the scaffolds read. Names mirror .env.chat.example. */
const ENV_VARS = [
  { name: "NEXT_PUBLIC_CHAT_DEMO", what: "Plays a written conversation in the browser. No key needed." },
  { name: "CHAT_ENABLED", what: "Lets the routes call a model." },
  { name: "ANTHROPIC_API_KEY", what: "Your Anthropic key. It stays on the server." },
  { name: "KV_REST_API_URL", what: "Upstash Redis, for rate limits and the daily budget. Optional." },
  { name: "KV_REST_API_TOKEN", what: "The token for that Redis. Optional." },
  { name: "CHAT_VISITOR_SALT", what: "Salts the visitor key the rate limiter uses. Optional." },
  { name: "CHAT_DAILY_MESSAGE_CAP", what: "Messages per day before the chat pauses." },
  { name: "CHAT_DAILY_SPEND_CAP_CENTS", what: "Spend per day, in US cents, before the chat pauses." },
];

const LIVE_SNIPPET = `# .env.local
NEXT_PUBLIC_CHAT_DEMO=false
CHAT_ENABLED=true
ANTHROPIC_API_KEY=<your key>`;


const ROUTE_SNIPPET = `// app/api/chat/route.ts, trimmed
import { createChatHandler } from '${PACKAGE_NAME}/chat/server';
import { createUpstashGuardrails } from '${PACKAGE_NAME}/chat/upstash';

const handler = createChatHandler({
  apiKey: process.env.ANTHROPIC_API_KEY,
  system: SYSTEM_PROMPT,
  models: CHAT_MODELS,
  tools: [lookupTool],   // a tool may answer with a card
  askUser: true,         // let a reply end in answers to pick
  webSearch: true,       // search and read the web, or { sources } for yours alone
  guardrails: createUpstashGuardrails({ url, token, salt }),
});

export const POST = (request: Request) => handler(request);`;


const SCREEN_SNIPPET = `createChatHandler({
  ...options,
  screen: {
    pages: [
      { id: 'pricing', label: 'Pricing', path: '/pricing', about: 'Plans and what each includes.' },
      { id: 'docs', label: 'Docs', path: '/docs' },
    ],
  },
});`;

const WEB_SEARCH_SNIPPET = `import { createChatHandler, githubSource, npmSource, siteSource } from '${PACKAGE_NAME}/chat/server';

// The open web, through Anthropic's own search and fetch:
createChatHandler({ ...options, webSearch: true });

// Or only your own sources, searched and read in your route:
createChatHandler({
  ...options,
  webSearch: {
    sources: [
      siteSource('https://example.com', { id: 'site', label: 'our website' }),
      npmSource('example-ui'),
      githubSource('https://github.com/example/example-ui', { files: loadSnapshot }),
    ],
  },
});`;


/* The parts of propose and confirm, for a route that does not use rift-ds/app. */
const CONFIRM_PARTS = [
  { id: "define", name: "defineAction", what: "One change, written once for the page’s buttons and the chat’s tool." },
  { id: "plan", name: "planAction", what: "Its dry run: the tool returns this as a card and writes nothing. planSequence does the same for several steps in order." },
  { id: "mark", name: "createConfirmationMark", what: "Marks the one request a card’s allow button sends. A typed “yes” has no mark, so it never makes a change." },
  { id: "check", name: "sanitiseConfirmation", what: "Rebuilds that mark on the server, from a body it does not trust." },
  { id: "tell", name: "confirmationLine", what: "Tells the model what was confirmed." },
];

const UI_INSTALL_SNIPPET = `npm install ${PACKAGE_NAME} ${(chatWidget.peers["./chat"] ?? []).join(" ")}`;


const UI_MOUNT_SNIPPET = `import { ChatProvider, ChatLauncher } from '${PACKAGE_NAME}/chat';
import '${PACKAGE_NAME}/chat/chat.css';

export function Chat() {
  return (
    <ChatProvider endpoint="/api/chat" followups={false} feedback={false}>
      <ChatLauncher
        label="Ask"
        widget={{
          title: 'Assistant',
          starters: [{ id: 'start', label: 'How do I get started?' }],
        }}
      />
    </ChatProvider>
  );
}`;


const SCRIPT_SNIPPET = `import { ChatProvider, ChatLauncher, scriptChat } from '${PACKAGE_NAME}/chat';

// A conversation written in advance: no model, no route, no key.
const transport = scriptChat()
  .user('How do I get started?')
  .assistant('Create a workspace, then invite your team.', {
    steps: [{ status: 'Reading the first-run flow' }],
    followups: ['What do the plans include?'],
  })
  .user('What do the plans include?')
  .assistant('Every plan includes unlimited projects.')
  .transport();

export function Preview() {
  return (
    <ChatProvider transport={transport} followups={false} feedback={false}>
      <ChatLauncher label="Ask" widget={{ title: 'Assistant' }} />
    </ChatProvider>
  );
}`;


const STREAM_SNIPPET = `// POST /api/chat, one JSON object per line
{"type":"status","label":"Thinking"}
{"type":"delta","text":"Create a workspace from the dashboard, "}
{"type":"delta","text":"then invite your team."}
{"type":"card","card":{"kind":"chart","data":{"title":"Trial signups"}}}
{"type":"done"}`;


/* One line per event kind, typed against the protocol: a kind added to the
   union without a line here fails the build rather than the page. */
const EVENT_LINES: Record<ChatEvent["type"], string> = {
  status: "What the model is doing, shown while it thinks. An optional trace point collects under it.",
  model: "The model serving this reply, as a label.",
  models: "The default model and any the budget has locked. The picker follows it.",
  delta: "A piece of reply text. The first one ends the thinking phase.",
  exchange: "The server's log id for the reply. Its presence shows the thumbs.",
  followups: "Questions to offer under the finished reply.",
  content: "Rich content as a React node. Only a transport in the browser can send one.",
  card: "Rich content as data, drawn by your renderers by kind. What a server sends. A reply can carry several, or be one with no text. Set lead on the host's own opening and it draws first, under a status line that keeps running.",
  question: "Questions the agent asks with answers to pick, drawn in place of the follow-ups.",
  action: "Something for the page to do in the browser, run once by the provider's pageActions as it arrives, never again on a redraw.",
  notice: "A limit's reply, shown as an ordinary message.",
  error: "A failure the person should see. Only before the first delta.",
  done: "The reply is complete. Always last.",
};

const USE_CHAT_SNIPPET = `import { useChat, createFetchTransport } from '${PACKAGE_NAME}/chat';

const transport = createFetchTransport('/api/chat');

export function MyChat() {
  const chat = useChat(transport);

  return (
    <>
      {chat.turns.map((turn) => (
        <p key={turn.id}>{turn.text}</p>
      ))}
      {chat.live && <p>{chat.live.text}</p>}
      <form onSubmit={(e) => { e.preventDefault(); chat.send(draft); }}>
        ...
      </form>
    </>
  );
}`;


const THREADS_SNIPPET = `import { useChat, useThreads } from '${PACKAGE_NAME}/chat';

const chat = useChat(transport);
const threads = useThreads(chat, {
  groups: savedGroups,          // where to start from
  nameThread: (n) => \`Chat \${n}\`,  // or a promise from your own namer
  onRename: save,
  onDelete: remove,
});

// threads.groups, threads.activeThreadId, threads.select(id),
// threads.rename(id, title), threads.remove(id), threads.togglePin(id)`;


const TRANSPORT_SNIPPET = `import type { ChatTransport } from '${PACKAGE_NAME}/chat';

// A transport is one function: the conversation in, events out.
const transport: ChatTransport = async function* (messages, signal) {
  yield { type: 'status', label: 'Thinking' };
  for await (const text of myBackend(messages, signal)) {
    yield { type: 'delta', text };
  }
  yield { type: 'done' };
};`;


const DIRECTOR_SNIPPET = `import { useChatWidget } from '${PACKAGE_NAME}/chat';

// Under a ChatProvider: drive the chat from anywhere in the tree.
const { send, setDraft, injectTurn, stop, reset, setOpen } = useChatWidget();

setOpen(true);
setDraft('How is the trial going?');
send('How is the trial going?');
injectTurn({ role: 'assistant', text: 'A turn the model never said.' });`;


const SHADCN_SNIPPET = `npx shadcn@latest add ${SITE_URL}/r/${chatWidget.slug}.json`;


/* Fernway Trails, the fictional walking club the docs use, and its walks. */
const FOCUS_SNIPPET = `// app/layout.tsx: once, around the pages and the chat
import { ChatLauncher, ChatProvider, ReaderFocusProvider } from '${PACKAGE_NAME}/chat';

// pathname: read it in a small part inside Suspense, as init chat's mount does
<ReaderFocusProvider page={pathname}>
  <main>{children}</main>
  <ChatProvider>
    <ChatLauncher label="Ask" widget={{ title: 'Assistant', context: { label: 'Bookings' } }} />
  </ChatProvider>
</ReaderFocusProvider>

// Optional, where a page knows more than its markup says:
<div data-chat-source="Walks booked">143</div>
useReaderRecord(open ? { id: open.id, label: open.name, kind: 'walk' } : null);

// app/api/chat/route.ts: the handler already checks the focus and tells the
// model to look there first. A lookup by id lets it go deeper than the screen.
import { createChatHandler } from '${PACKAGE_NAME}/chat/server';

export const POST = createChatHandler({
  apiKey: process.env.ANTHROPIC_API_KEY,
  system: 'You answer questions about the bookings pages.',
  models: CHAT_MODELS,
  tools: [
    {
      definition: {
        name: 'find_walks',
        description: 'Reads walks by their ids, or every walk when ids is empty.',
        input_schema: { type: 'object', properties: { ids: { type: 'array', items: { type: 'string' } } }, required: ['ids'] },
      },
      execute: async ({ ids }) => JSON.stringify(await findWalks(ids)),
    },
  ],
});`;

const STARTERS_SNIPPET = `// app/api/chat/starters/route.ts, trimmed: describeWalkFocus and focusForServer are your app's own
import { createStartersHandler } from '${PACKAGE_NAME}/chat/server';

export const POST = createStartersHandler({
  apiKey: process.env.ANTHROPIC_API_KEY,
  model: 'claude-haiku-5-5',
  // Look the focus up on the server: never pass the browser's words through.
  describe: (context) => describeWalkFocus(context),
});

// In the page, beside the widget:
import { useGeneratedStarters } from '${PACKAGE_NAME}/chat';

const generated = useGeneratedStarters(focus ? JSON.stringify(focusForServer(focus)) : null, {
  endpoint: '/api/chat/starters',
  active: open && turns.length === 0,
  fallback: [{ id: 'mean', label: 'What does this mean?' }],
});

<ChatWidget starters={generated.starters ?? pageStarters} startersKey={generated.key ?? 'page'} startersPending={generated.pending} />`;

export default function AgentsPage() {
  return (
    <div className={s.dsContent}>
      <PageBreadcrumb />

      <div className={`${s.pageHeader} animate-in`}>
        <h1 className={s.pageTitle}>Agents</h1>
      </div>

      <div className={`${s.introSection} animate-in animate-delay-1`}>
        <p className={s.subDisplay}>Put an assistant in your app, and let other agents use it</p>
        <p className={s.introBody}>
          This is the setup: the commands, the routes, the permissions and the API.{" "}
          <Link href={`/components/${chatWidget.slug}`} className={s.inlineLink}>AI chat</Link> shows
          what the chat looks like, with every option and state. To have a coding agent build with
          Rift, go to{" "}
          <Link href="/docs/get-started#agent-quickstart" className={s.inlineLink}>Get started</Link>.
        </p>
      </div>

      <section id="choose" className={`${s.section} animate-in animate-delay-2`}>
        <SectionTitle title="Choose a way in" />
        <p className={s.sectionNote}>
          Start with the first if the assistant should change anything. It includes the chat, and it
          is the only one with permissions, a log and outside agents built in. Each of the others
          works without it.
        </p>
        <Table
          bordered
          caption="Four ways in"
          captionHidden
          columns={[
            { key: "want", header: "You want", rowHeader: true },
            { key: "start", header: "Start with" },
            { key: "use", header: "You import" },
            { key: "section", header: "Read" },
          ]}
          rows={WAYS.map(({ id, want, start, use, href, section }) => ({
            id,
            cells: { want, start: <code>{start}</code>, use: <code>{use}</code>, section: <Link href={href} className={s.inlineLink}>{section}</Link> },
          }))}
        />
      </section>

      {/* ------------------------------------------------------ the app */}
      <section id="app" className={`${s.section} animate-in animate-delay-3`}>
        <SectionTitle title="An app with an assistant" />
        <p className={s.sectionNote}>
          In a Next.js app router project, these install the package with what its chat needs, write a
          working app and start it. <code>npx rift-ds init feature orders</code> then adds a feature of
          your own. The app opens at <code>/</code> and runs with no key and no database, on sample records and a
          scripted chat. It has a frame of its own, so it takes the place of{" "}
          <code>init app</code> and <code>init block</code>.
        </p>
        <CodeBlock code={AI_APP_SNIPPET} language="bash" showCopy />

        <h3 className={s.propsHeading}>Write a feature</h3>
        <p className={s.sectionNote}>
          A feature is one file: its records, and the actions on them. An action says what it needs
          and what it writes, and anything left out of an edit stays as it was.
        </p>
        <CodeBlock code={FEATURE_SNIPPET} language="ts" showCopy />
        <p className={s.sectionNote}>
          The app is the list of them, and of its pages. A feature&apos;s <code>path</code> is its
          page; every other page a person can reach is a row of <code>pages</code>. Nothing else is
          registered:
        </p>
        <CodeBlock code={APP_SNIPPET} language="ts" showCopy />
        <Table
          bordered
          caption="What a feature comes with"
          captionHidden
          columns={[
            { key: "gets", header: "It comes with", rowHeader: true },
            { key: "how", header: "What that means" },
          ]}
          rows={FOLLOWS.map(({ id, gets, how }) => ({ id, cells: { gets, how } }))}
        />
        <p className={s.sectionNote}>
          An action can also create a record, take one away with <code>remove</code> (Undo puts it
          back), find the ones it applies to (everything past due), or change several kinds at once
          as one change with one undo. Its <code>check</code> can read other records through{" "}
          <code>all</code>, for a rule no one record shows, such as a day&apos;s limit. A{" "}
          <code>choice</code> can take an answer of the person&apos;s own with <code>other</code>. A
          record is found by its name as a person types it, so a plain apostrophe finds a curly one.
        </p>

        <h3 className={s.propsHeading}>Pages, records and controls</h3>
        <p className={s.sectionNote}>
          The assistant can take a person to any page the app declares, and to any record whose kind
          says where one is shown with <code>page</code>, by the name they use for it. It is told which
          page they are on from the address, and a record shown in a panel beside its list names
          itself with <code>useReaderRecord</code>. <code>useAppChatContext</code> gives the
          chat&apos;s composer the same page to name, and{" "}
          <code>useApp().state?.pages</code> holds the list for a nav or a search to read.
        </p>
        <CodeBlock code={PLACE_SNIPPET} language="tsx" showCopy />
        <p className={s.sectionNote}>
          It can also set anything on screen. Wrap the app once in{" "}
          <code>AppControlsProvider</code> from <code>{PACKAGE_NAME}/behaviors/AppControls</code>: the
          shell&apos;s mode, density, content width and colour mode, the theme picker&apos;s theme,
          a data table&apos;s search, sort, filters, columns and page, the sidebar, the toolbar and
          the chat register themselves, and a control of your own registers with{" "}
          <code>useAppControl</code>.
          The chat sends what is on screen with each message, and the assistant sets one by its id.
          Nothing is listed twice, and a page that is not declared, or a control that is not
          registered, is one the assistant cannot reach.
        </p>
        <p className={s.sectionNote}>
          A connected agent has the same two tools over MCP. It has no page of its own, so{" "}
          <code>AppLive</code> does the work on the person&apos;s: while an agent is connected it
          reports where they are and what is on screen, and it opens the page or sets the control
          the agent asks for, once, with a notice naming the agent. An agent that asks while the
          person has the app closed is told nobody is there.
        </p>
        <p className={s.sectionNote}>
          The MCP route takes a key in a header, which some agents can send and others cannot.
          For those, <code>createAppPairing</code> joins an agent by a short code: the person
          reads it off their page, gives it to their agent, and your own connector passes it with
          each call. A code names one person&apos;s records, and an agent that joins by it is
          connected in the app under its own name, with permissions of its own, like one that came
          with a key.
        </p>

        <h3 className={s.propsHeading}>Cards, charts and undo</h3>
        <p className={s.sectionNote}>
          The chat draws every card itself, so there is nothing to register. A change is a card
          that asks to be allowed, and a request for several changes puts them on one card with
          one answer. A page opened and a control set each leave one row: where they were taken, with the way
          back to the page they left, or what the control reads now, with Undo. A change that is asked for without its record or a required answer ends the
          reply on a question, offering only the answers your action takes. Asked in words, the
          assistant undoes the latest change, and asked what changed, it lists the latest ones.
        </p>
        <p className={s.sectionNote}>
          It answers from the records and never from memory: it finds, counts and totals one kind
          at a time, and groups by any field, so “how many of each status” and
          “the total by region” are one lookup with the figures worked out for it. A
          change to everything that matches (“cancel every unpaid order”) is aimed by
          the same conditions, or at what the person has ticked or open on their page, so a change
          to hundreds of records never rests on a list of ids the model wrote out. The reply says
          how many it reached.
        </p>
        <p className={s.sectionNote}>
          A tool of your own, passed in <code>tools</code> beside <code>app</code>, is told who
          the request is for: <code>context.person</code> is the person your server named, so it
          reads their records the way the framework&apos;s own tools do.
        </p>
        <p className={s.sectionNote}>
          Asked about one record by name, the assistant shows it on a card: what is on file for it
          and the way to its page (<code>AppRecordCard</code> from <code>{PACKAGE_NAME}/chat</code>).
          To draw a kind of record your own way, pass <code>ChatProvider</code>&apos;s{" "}
          <code>renderers</code> one for <code>APP_RECORD_CARD_KIND</code> and leave the other
          kinds to the library&apos;s card.
        </p>
        <p className={s.sectionNote}>
          Two options of <code>createChatHandler</code> are for a page that sends more than its
          path as the chat&apos;s context. <code>appPath</code> reads the path within the app from
          that context, so the app still knows the page the person is on and the record it shows.{" "}
          <code>pressed</code> says whether the message is a press on a card of your own that the
          page already carried out: the app&apos;s tools then change nothing for it, and the model
          is told it was a press.
        </p>
        <p className={s.sectionNote}>
          The question asks for the whole form at once: what the action needs first, then a choice
          it has a usual answer for (its <code>defaults</code>), shown as the suggested answer and
          never filled in unseen, then anything marked <code>optional</code>, which the person can
          skip. Once a change is made, its card offers the way to the record it made or changed,
          wherever that kind of record has a place of its own. The receipt of a new record lists
          what was asked for, so mark a field your app works out itself as{" "}
          <code>derived</code> and it is left out.
        </p>
        <p className={s.sectionNote}>
          A card names its change as the action&apos;s label and the record: “Void invoice:
          INV-1042”, then “INV-1042 voided”. Where that reads wrongly, as it does
          for an action on the account money leaves, give the action <code>wording</code>: its{" "}
          <code>title</code> and <code>done</code> lines, each handed the record&apos;s name, and
          the <code>record</code> question to ask when none was named, such as “From which
          account?”, and <code>ask</code>, the card&apos;s own question. Only the records the action would take are offered as answers.
        </p>
        <p className={s.sectionNote}>
          An action says more of itself where it needs to. <code>facts</code> lists what its card
          shows for a change over many records, where the fields alone would read “Changed on
          each”. <code>usesWhen</code> names other actions whose work it does with some values, so
          an edit that sets a price waits where price changes wait. <code>offers</code> gives the
          answers a choice has now, where they follow the records, and a record param&apos;s{" "}
          <code>takes</code> rules a record out by what it holds. Mark a text param{" "}
          <code>said</code> and the assistant may pass it only when the person&apos;s own messages
          hold it: a name it thought up is left out, said to be left out, and asked for if the
          change needs it.
        </p>
        <p className={s.sectionNote}>
          Undo puts every record back as it was, and refuses when one has changed since. Where a
          record&apos;s fields stand alone, give the action <code>undo: &apos;fields&apos;</code>:
          each field that still stands as the change left it goes back, and one changed again since
          is left and said to be.
        </p>
        <p className={s.sectionNote}>
          A card&apos;s way back acts first and then says so. Return and Undo do the thing at
          once, then send the press as the person&apos;s message with what it did, so the reply
          opens with the receipt and no tool does it twice. A card of your own does the same with{" "}
          <code>useGoTo</code> from <code>{PACKAGE_NAME}/chat</code>. A host that runs the page
          actions itself passes handlers for <code>OPEN_PAGE_ACTION</code> and{" "}
          <code>SET_CONTROL_ACTION</code> to <code>pageActions</code>, and reports each control
          it set with <code>controlReceipts.set</code>, so the card says what happened.
        </p>
        <p className={s.sectionNote}>
          It also draws a chart from any kind of record you declare. It asks for measures and
          groups, and the figures are worked out from the records, so it never writes a number.
          The chart&apos;s figures show as a table until you pass <code>chartRenderers</code> from{" "}
          <code>{PACKAGE_NAME}/chat/charts</code> to <code>ChatProvider</code>&apos;s{" "}
          <code>renderers</code>, which draws the chart on a card like every other (its title in
          the header, the chart, then what it measures) and needs the optional{" "}
          <code>recharts</code> package. <code>AppChartCard</code> from the same subpath is that
          card, for a host that adds buttons to its foot. A tool of your own can return any of the library&apos;s
          other AI cards by its built-in kind, such as <code>chat-sources</code> or{" "}
          <code>chat-plan</code>, with that card&apos;s props as its data.
        </p>

        <h3 className={s.propsHeading}>Use it in a page of your own</h3>
        <p className={s.sectionNote}>One hook reads the records, and one button runs an action. Where something other than a button opens it, a second hook gives you the same form, preview and change:</p>
        <CodeBlock code={PAGE_SNIPPET} language="tsx" showCopy />
      </section>

      <section id="permissions" className={s.section}>
        <SectionTitle title="Permissions" />
        <p className={s.sectionNote}>
          Each action has one setting. Every change made leaves a card with what changed and Undo,
          unless the action said beforehand that it cannot be undone.
        </p>
        <Table
          bordered
          caption="The three settings"
          captionHidden
          columns={[
            { key: "setting", header: "Setting", rowHeader: true },
            { key: "what", header: "What happens" },
          ]}
          rows={PERMISSIONS.map(({ id, setting, what }) => ({ id, cells: { setting, what } }))}
        />
        <p className={s.sectionNote}>
          Give an action an <code>impact</code>, the most harm it can do: <code>none</code>,{" "}
          <code>low</code>, <code>medium</code> or <code>high</code>. Only <code>high</code>, or an
          action with no impact given, starts on Ask first: money that moves, a record deleted,
          anything that cannot be undone. The rest start on Always allow.
        </p>
        <p className={s.sectionNote}>
          The app comes with a{" "}
          <Link href="/blocks/permissions/preview" className={s.inlineLink}>Permissions page</Link>{" "}
          and an <Link href="/blocks/activity/preview" className={s.inlineLink}>Activity page</Link>.
          Name the first in <code>defineApp</code> as <code>permissionsPath</code>, so the chat can
          link to it, and the second as <code>activityPath</code>.{" "}
          <Link href={`/components/${chatWidget.slug}#actions`} className={s.inlineLink}>AI chat</Link>{" "}
          has the cards, and a live app to try them in.
        </p>
      </section>

      <section id="outside-agents" className={s.section}>
        <SectionTitle title="Outside agents" />
        <p className={s.sectionNote}>
          The app is an MCP server at <code>/api/mcp</code> on its own address. To connect Claude, open
          Permissions in the running app, press Connect an agent and run the command it shows, which
          carries a key for that agent alone. It finds the same records and makes the same changes as
          the assistant. <code>npx rift-ds init mcp</code> is something else: it connects this
          library&apos;s documentation for the agent that writes your code.
        </p>
        <p className={s.sectionNote}>
          MCP has no permissions for a single action, so your app keeps them and checks them on every
          call. Your own assistant and each agent have their own, so Claude can edit products while
          another agent only reads them. Disconnect ends an agent&apos;s access at once. The
          agent&apos;s own app may ask you as well; that never stands in for yours.
        </p>
        <p className={s.sectionNote}>
          The key is the scaffold&apos;s own sign-in for an agent, and yours can take its place. Every
          tool runs for a person and an agent&apos;s identity and never asks how they were
          established, so <code>createAppMcpHandler</code> takes an <code>authenticate</code> of your
          own (an OAuth token, a session) ahead of the keys. Permissions, the log and undo are the
          same either way.
        </p>
      </section>

      <section id="server" className={s.section}>
        <SectionTitle title="Connect your data" />
        <p className={s.sectionNote}>
          One file, <code>server/app.ts</code>, joins the app to yours: who is signed in, where
          records live, and where it remembers. Until you say who is signed in, a deployed app
          shows nobody the records.
        </p>
        <CodeBlock code={SERVER_SNIPPET} language="ts" showCopy />
        <p className={s.sectionNote}>
          <code>read</code> decides what exists for a person: leave a record out and neither the
          assistant nor an agent acting for them can see it. A store is five small functions, so your
          own database can be one.
        </p>
        <p className={s.sectionNote}>
          With no database yet, or for a demo, <code>createOverlayData(app, store, {"{ seed }"})</code>{" "}
          is the data layer: your sample records stay a module of your own, and what each person
          changes is kept in the store as a patch over them, only the fields that moved. A person who
          changes nothing costs nothing, nobody&apos;s changes reach the samples or anyone else, and
          another set of sample records is another <code>seed</code>. Give two sets on one store a{" "}
          <code>name</code> each and they never meet.
        </p>
        <p className={s.sectionNote}>
          A figure a page shows is one the assistant can read only if a record carries it. A kind of
          record names the fields it works out from other records with <code>derive</code> (a balance,
          what a customer&apos;s orders add up to, how long someone has waited): they are laid on as
          the record is read, for every search, filter, total, chart and card, and are never written. Name them in the
          entity&apos;s type too (<code>defineEntity&lt;Values, &apos;total&apos;&gt;</code>) and a
          sample record and a new one are written without them.
          Its <code>exists</code> says which records are there for a person, so one that waits to be
          brought in (a service not connected yet, a draft) is out of every count and still found by
          the action that brings it in. On the page, <code>useAppRecords</code> shares one read of a
          kind between everything that asks for it, so a row that shows a person costs no request of
          its own; every kind a page mounts together travels as one request, and what was read is
          kept until something changes, so moving from page to page reads nothing twice.
        </p>
        <p className={s.sectionNote}>
          What the assistant asks comes from the action too, with nothing to write. Nothing said
          about a new record asks for its whole form; some of it said asks for the rest once, when
          most of the form would be blank; most of it said makes it as it stands. A change with
          nothing said of what gets one question, what should change, and one that names what and
          not to what is asked for that alone. A param marked <code>ask: false</code> is never
          prompted for, a choice&apos;s <code>usual</code> is its suggested answer, an action marked{" "}
          <code>brings</code> is asked about as a new record is, and <code>offers</code> narrows a
          choice to what the records allow now, for the records the change is for.
        </p>
        <p className={s.sectionNote}>
          The one question a change with nothing said of what is asked reads “What should
          change?” unless the action words it (<code>change</code> in its <code>wording</code>).
          Three things the assistant passes when it proposes a change are held to the
          person&apos;s own words. <code>asking</code> names what they mentioned with no value
          (“change the price”), and only that is asked. <code>complete</code> says the rest of
          a new record&apos;s form is to stay blank, and <code>all</code> aims a change at every
          record of a kind; each counts only when the person&apos;s own message says so. An agent
          over MCP has none of the three: it names the records or the conditions.
        </p>
        <Table
          bordered
          caption="What every change keeps to"
          captionHidden
          columns={[
            { key: "promise", header: "The server promises", rowHeader: true },
            { key: "how", header: "How" },
          ]}
          rows={PROMISES.map(({ id, promise, how }) => ({ id, cells: { promise, how } }))}
        />
      </section>

      {/* ----------------------------------------------- the chat alone */}
      <section id="chat" className={s.section}>
        <SectionTitle title="A chat on its own" />
        <p className={s.sectionNote}>
          For a Next.js app. The command writes the routes, their limits, a mount and an env example,
          then prints the peers to install. It never overwrites a file.
        </p>
        <CodeBlock code={INSTALL_SNIPPET} language="bash" showCopy />
        <p className={s.sectionNote}>What it writes:</p>
        <CodeBlock code={SCAFFOLD_FILES.join("\n")} language="text" />

        <h3 className={s.propsHeading}>Mount it</h3>
        <p className={s.sectionNote}>
          Put your pages inside it, in the root layout. The chat survives page changes, and “this”
          can mean the row a reader ticked or the record they have open. Then copy{" "}
          <code>.env.chat.example</code> into <code>.env.local</code>, and it plays a scripted chat
          with no key.
        </p>
        <CodeBlock code={MOUNT_SNIPPET} language="tsx" showCopy />

        <h3 className={s.propsHeading}>The route</h3>
        <p className={s.sectionNote}>
          Each handler is a plain function from a request to a response, so it mounts on any
          framework. You set the prompt, the models, the tools and the limits. A tool can answer with
          a card. With <code>askUser</code> on, a reply can end in a question with answers to pick.
        </p>
        <CodeBlock code={ROUTE_SNIPPET} language="ts" showCopy />

        <h3 className={s.propsHeading}>Web search</h3>
        <p className={s.sectionNote}>
          <code>webSearch: true</code> gives the model the open web, through Anthropic&apos;s own
          search and fetch. Pass <code>sources</code> and it searches and reads only what you name,
          in your route: a website, an npm package, or files you hold.
        </p>
        <CodeBlock code={WEB_SEARCH_SNIPPET} language="ts" showCopy />

        <h3 className={s.propsHeading}>Pages and controls, without the app</h3>
        <p className={s.sectionNote}>
          A site with nothing to change still has somewhere to go. Pass <code>screen</code> and the
          assistant opens your pages and sets the controls your page registers, with the same cards
          and the same way back an app&apos;s assistant has. It changes no data, so it asks no
          permission. List the pages, or pass <code>findPage</code> to check a path the model names
          against the pages you publish. This site&apos;s own chat runs on it.
        </p>
        <CodeBlock code={SCREEN_SNIPPET} language="ts" showCopy />

        <h3 className={s.propsHeading}>Changes, without the app</h3>
        <p className={s.sectionNote}>
          To propose changes from a route of your own, add <code>--actions</code> to the command. It
          writes a working example, and the reader confirms every change. It has no permissions, log
          or MCP: for those, use{" "}
          <Link href="#app" className={s.inlineLink}>an app with an assistant</Link>.
        </p>
        <CodeBlock code={ACTIONS_SCAFFOLD_FILES.join("\n")} language="text" />
        <p className={s.sectionNote}>
          The example is built from these, in <code>{PACKAGE_NAME}/chat/actions</code>:
        </p>
        <dl className={s.defList}>
          {CONFIRM_PARTS.map(({ id, name, what }) => (
            <div key={id} className={s.defRow}>
              <dt className={s.defKey}>{name}</dt>
              <dd className={s.defWhat}>{what}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="context" className={s.section}>
        <SectionTitle title="What the chat can see" />
        <p className={s.sectionNote}>
          Inside the mount, the chat follows the reader: text they highlight, rows they tick in a{" "}
          <Link href="/components/data-table" className={s.inlineLink}>Data table</Link>, and a docked{" "}
          <Link href="/components/drawer" className={s.inlineLink}>Drawer</Link> they have open.{" "}
          <code>useReaderRecord</code> adds which record that is. The handler checks what arrives and
          tells the model to look there first.
        </p>
        <p className={s.sectionNote}>
          Give the model a tool that looks a row up by its id, so it can answer from your data and
          not only the words on the screen; an app built on <code>{PACKAGE_NAME}/app</code> has one.
          Highlighted text reaches the model as quoted data, so decide first if your pages carry
          other people&apos;s words.
        </p>
        <CodeBlock code={FOCUS_SNIPPET} language="tsx" showCopy />
        <p className={s.sectionNote}>
          To send the focus your own way, read it with <code>useReaderFocus</code> and turn{" "}
          <code>followReader</code> off on <code>ChatProvider</code>. <code>getContext</code> sends
          anything else about the screen, and <code>defineContext</code> declares what it may carry.
        </p>

        <h3 className={s.propsHeading}>Starters a model writes</h3>
        <p className={s.sectionNote}>
          A small model can write the first questions for what the reader has in front of them, from
          what your <code>describe</code> says about it.
        </p>
        <CodeBlock code={STARTERS_SNIPPET} language="tsx" showCopy />

        <h3 className={s.propsHeading}>Change the page</h3>
        <p className={s.sectionNote}>
          A server tool cannot reach a table&apos;s view or the open tab, so it returns{" "}
          <code>actions</code> beside its text, each a <code>name</code> and an <code>input</code>.{" "}
          <code>ChatProvider</code>&apos;s <code>pageActions</code> runs the handler of that name
          once, as it arrives. The input came from the model, so check it before you act on it.
        </p>
      </section>

      <section id="live" className={s.section}>
        <SectionTitle title="Go live" />
        <p className={s.sectionNote}>
          Turn the scripted chat off, add a key and switch the routes on. Until then they answer with
          a notice. The key never reaches the browser.
        </p>
        <CodeBlock code={LIVE_SNIPPET} language="bash" showCopy />
        <Table
          bordered
          size="compact"
          caption="Environment variables"
          captionHidden
          columns={[
            { key: "name", header: "Variable", width: "40%" },
            { key: "what", header: "What it does" },
          ]}
          rows={ENV_VARS.map((row) => ({
            id: row.name,
            cells: { name: <code className={s.defKey}>{row.name}</code>, what: row.what },
          }))}
        />
        <p className={s.sectionNote}>
          A real model is optional. The chat works with Anthropic&apos;s Claude on your own key; other
          providers are not supported yet. Once it is on, the chat answers anyone who can open the app, signed in or not. Before you put it online you can add your sign-in to
          the routes in <code>app/api/chat/</code>, and set Redis for the usage limits. With it, every visitor is rate limited and the day has a spend
          cap: the chat moves to the cheaper model as the day fills, then pauses. Without it there
          are no limits, and an app&apos;s permissions and log are gone when the server restarts.
        </p>
        <p className={s.sectionNote}>
          The chat command also asks for <code>recharts</code>, for the scripted chat&apos;s charts.
          Delete the mount&apos;s <code>{PACKAGE_NAME}/chat/demo</code> import when you go live and it
          can go too.
        </p>
      </section>

      {/* -------------------------------------------------- your backend */}
      <section id="backend" className={s.section}>
        <SectionTitle title="Your own backend" />
        <p className={s.sectionNote}>
          The panel over an endpoint you have, with any model behind it. Install the package and the
          two peers the panel reads markdown with:
        </p>
        <CodeBlock code={UI_INSTALL_SNIPPET} language="bash" showCopy />
        <p className={s.sectionNote}>
          The provider holds the conversation and points at your endpoint. Turn follow-ups and
          feedback on when you have routes for them.
        </p>
        <CodeBlock code={UI_MOUNT_SNIPPET} language="tsx" showCopy />

        <h3 className={s.propsHeading}>What your endpoint sends</h3>
        <p className={s.sectionNote}>
          A stream of events, one JSON object per line. Start with status, end with done. Send a
          notice for a limit, never an error page.
        </p>
        <CodeBlock code={STREAM_SNIPPET} language="json" showCopy />
        <dl className={s.defList}>
          {CHAT_EVENT_KINDS.map((kind) => (
            <div key={kind} className={s.defRow}>
              <dt className={s.defKey}>{kind}</dt>
              <dd className={s.defWhat}>{EVENT_LINES[kind]}</dd>
            </div>
          ))}
        </dl>

        <h3 className={s.propsHeading}>Try it with no backend</h3>
        <p className={s.sectionNote}>
          A script is a transport: write the conversation in advance and the panel plays it.
        </p>
        <CodeBlock code={SCRIPT_SNIPPET} language="tsx" showCopy />
      </section>

      {/* ------------------------------------------------------ headless */}
      <section id="headless" className={s.section}>
        <SectionTitle title="Your own UI" />
        <p className={s.sectionNote}>
          The engine with no UI. Give the hook a transport and it hands back the turns, the reply in
          flight, and the controls: send, stop and reset. A turn that asks carries its{" "}
          <code>question</code>, which <code>answerQuestion</code> or <code>skipQuestion</code>{" "}
          settles.
        </p>
        <CodeBlock code={USE_CHAT_SNIPPET} language="tsx" showCopy />

        <h3 className={s.propsHeading}>Threads</h3>
        <p className={s.sectionNote}>
          A second hook turns one conversation into many, with your own namer and store.
        </p>
        <CodeBlock code={THREADS_SNIPPET} language="ts" showCopy />

        <h3 className={s.propsHeading}>Your own transport</h3>
        <p className={s.sectionNote}>
          One function, from the conversation to a stream of{" "}
          <Link href="#backend" className={s.inlineLink}>the same events</Link>.
        </p>
        <CodeBlock code={TRANSPORT_SNIPPET} language="ts" showCopy />

        <h3 className={s.propsHeading}>Drive it from anywhere</h3>
        <p className={s.sectionNote}>
          Under a provider, any component can open the chat, fill the draft, send, or stage a turn
          the model never sees. <code>useChatAgentState</code> gives a button of yours the
          reply&apos;s progress, and <code>useTurnAwaiting</code> marks a reply as waiting on the
          reader.
        </p>
        <CodeBlock code={DIRECTOR_SNIPPET} language="ts" showCopy />
      </section>

      <section id="rules" className={s.section}>
        <SectionTitle title="Rules to build by" />
        <p className={s.sectionNote}>
          An app stays usable by an assistant when each new part keeps the same few rules.{" "}
          <a href="/agent-ready.md" className={s.inlineLink}>The build rules</a>{" "}
          are one file that explains them. <code>{`npx ${PACKAGE_NAME} init`}</code> installs them for your coding agent,
          as the <code>{RULES_SKILL}</code> skill.
        </p>
      </section>

      <section id="packages" className={s.section}>
        <SectionTitle title="Packages" />
        <p className={s.sectionNote}>The chat&apos;s own subpaths, each with the peers it needs:</p>
        <dl className={s.defList}>
          {Object.entries(chatWidget.subpaths).map(([subpath, what]) => (
            <div key={subpath} className={s.defRow}>
              <dt className={s.defKey}>
                {PACKAGE_NAME}
                {subpath.slice(1)}
              </dt>
              <dd className={s.defWhat}>{what}</dd>
              {chatWidget.peers[subpath] && (
                <dd className={s.defMeta}>Peers: {chatWidget.peers[subpath].join(", ")}</dd>
              )}
            </div>
          ))}
        </dl>
        <p className={s.sectionNote}>Or copy the chat&apos;s source into your app with shadcn:</p>
        <CodeBlock code={SHADCN_SNIPPET} language="bash" showCopy />
      </section>
    </div>
  );
}
