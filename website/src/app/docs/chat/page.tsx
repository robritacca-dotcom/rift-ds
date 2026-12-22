"use client";

import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import Link from "next/link";
import { ArchitectureMap } from "@/components/ArchitectureMap/ArchitectureMap";
import { CodeBlock } from "rift-ds/components/CodeBlock/CodeBlock";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import { Table } from "rift-ds/components/Table/Table";
import {
  ASIDE_RAIL_MIN_WIDTH,
  ARTIFACT_CARD_KIND,
  CHAT_EVENT_KINDS,
  DOCK_QUERY,
  SUGGESTION_MAX_CHARS,
  TAKEOVER_QUERY,
  THREADS_RAIL_MIN_WIDTH,
  chatWidget,
  type ChatEvent,
} from "rift-ds/chat";
import { PACKAGE_NAME } from "@/config/brand.generated";
import { SITE_URL } from "@/lib/structuredData";
import { chatExchangeMap } from "../../overview/maps";
import { widgetMap } from "./maps";
import s from "./page.module.css";

/* The chat's docs page: a light overview, then how to add it, in the
   blueprints' register: headings, short notes, code and tables, in the
   order a consumer works through them. Three ways in, each a section: the
   full install (one command, bring a key), UI only (the panel over your own
   endpoint) and headless (the engine under your own UI), then the packages.
   The props live on the widget's own page under /components. The command
   and the packages come from the widget registry, the thresholds and event
   kinds from the package itself. The file list and the env names are hand
   mirrors of the init bin's templates (src/cli/templates/chat/), held to
   them in both directions by scripts/validate-chat-widget.mjs. */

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
  "components/chat/proposals/ProposalCard.tsx",
  "components/chat/proposals/renderers.tsx",
];

const MOUNT_SNIPPET = `// app/layout.tsx
import { ChatMount } from '../components/chat/ChatMount';

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        <ChatMount />
      </body>
    </html>
  );
}`;

/** The env the scaffold reads. Names mirror .env.chat.example. */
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

const UI_INSTALL_SNIPPET = `npm install ${PACKAGE_NAME} ${(chatWidget.peers["./chat"] ?? []).join(" ")}`;

const LOCALE_SNIPPET = `<ChatLauncher
  label="Preguntar"
  widget={{
    title: 'Asistente',
    sendLabel: 'Enviar',
    closeLabel: 'Cerrar el chat',
    composerLabels: { attachLabel: 'Adjuntar archivos' },
    questionCardLabels: { skip: 'Omitir', skipped: 'Omitida' },
  }}
/>`;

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

const HOST_SNIPPET = `/* Make room for the panel only when it docks: its width, plus the gap it
   keeps off the window's edge, so the page ends one gap short of it.
   An AppLayout or the app-shell block makes this room itself. */
@media ${DOCK_QUERY} {
  html[data-chat="docked"] body { padding-right: calc(var(--ds-chat-width) + var(--ds-chat-inset)); }
  html[data-chat="docked-left"] body { padding-left: calc(var(--ds-chat-width) + var(--ds-chat-inset)); }
}

/* On a phone the chat is the page. Hide what is behind it. */
@media ${TAKEOVER_QUERY} {
  html[data-chat="takeover"] .site-chrome { display: none; }
}`;

const STREAM_SNIPPET = `// POST /api/chat, one JSON object per line
{"type":"status","label":"Thinking"}
{"type":"delta","text":"Create a workspace from the dashboard, "}
{"type":"delta","text":"then invite your team."}
{"type":"card","card":{"kind":"chart","data":{"title":"Trial signups"}}}
{"type":"done"}`;

/* One line per event kind, typed against the protocol: a kind added to the
   union without a line here fails the build rather than the page. */
const ARTIFACT_SNIPPET = `// What the server sends, as one line of the stream:
// {"type":"card","card":{"kind":"${ARTIFACT_CARD_KIND}","data":{
//   "id":"launch-page","title":"Launch page","kind":"html",
//   "meta":"Web page","html":"<!doctype html>..."}}}

<ChatProvider
  endpoint="/api/chat"
  artifactRenderers={{
    // A kind of your own, drawn as live components.
    "sales-board": (artifact) => <SalesBoard data={artifact.data} />,
  }}
>
  <ChatLauncher widget={{ artifacts: true }} />
</ChatProvider>`;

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
const FOCUS_SNIPPET = `// app/bookings/page.tsx
import { useCallback, useEffect, useRef, useState } from 'react';
import { ChatProvider, ChatWidget, describeSelection, useHeldHighlight, useSelectionFocus, type ChatSelection } from '${PACKAGE_NAME}/chat';

function Bookings() {
  const page = useRef<HTMLElement>(null);
  const [focus, setFocus] = useState<(ChatSelection & { range: Range }) | null>(null);
  useSelectionFocus(page, (selected) =>
    setFocus(selected && page.current ? { ...describeSelection(selected, page.current), range: selected.range } : null)
  );
  useHeldHighlight(focus?.range ?? null);

  /* Read at each send, so the request carries the highlight as it is now. */
  const latest = useRef(focus);
  useEffect(() => {
    latest.current = focus;
  }, [focus]);
  const getContext = useCallback(() => {
    const highlight = latest.current && { ...latest.current, range: undefined };
    return JSON.stringify({ path: location.pathname, highlight });
  }, []);

  return (
    <ChatProvider getContext={getContext}>
      <main ref={page}>
        <h2>This week</h2>
        <div data-chat-source="Walks booked">143</div>
      </main>
      <ChatWidget
        context={
          focus
            ? { label: focus.text, icon: 'format_quote', onClear: () => setFocus(null), sent: true }
            : { label: 'Bookings' }
        }
      />
    </ChatProvider>
  );
}

// app/api/chat/route.ts, trimmed: lookUpSource is your app's own
import { createChatHandler, sanitisePath, sanitiseSelection, selectionLines } from '${PACKAGE_NAME}/chat/server';

export const POST = createChatHandler({
  apiKey: process.env.ANTHROPIC_API_KEY,
  system: 'You answer questions about the bookings page.',
  sanitiseContext: (value) => {
    const raw = typeof value === 'string' ? JSON.parse(value) : null;
    return JSON.stringify({ path: sanitisePath(raw?.path), highlight: sanitiseSelection(raw?.highlight) });
  },
  contextBlock: (context) => {
    const { path, highlight } = JSON.parse(context);
    return [\`The reader is on \${path}.\`, ...(highlight ? [...selectionLines(highlight), lookUpSource(highlight.source)] : [])].join('\\n');
  },
  messageContext: (context) => {
    const { highlight } = JSON.parse(context);
    return highlight ? \`[Sent with this highlighted: "\${highlight.text}"]\` : null;
  },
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

const ACTIONS_SNIPPET = `// lib/walk-actions.ts, imported by the page and the route alike; trimmed: Walk, walksFor and isWalkId are your app's own
import { confirmationLine, createConfirmationMark, defineAction, planAction, sanitiseConfirmation } from '${PACKAGE_NAME}/chat/actions';
import type { ChatTool } from '${PACKAGE_NAME}/chat/server';

export const closeBookings = defineAction<Walk, Partial<Walk>>({
  id: 'close',
  label: 'Close bookings',
  done: 'closed to bookings',
  verb: 'Close',
  confirm: (these) => \`Yes, close \${these}\`,
  effect: (count) => (count === 1 ? 'Its waitlist is kept.' : 'Their waitlists are kept.'),
  icon: 'event_busy',
  destructive: true,
  skip: (walk) => (walk.status === 'Full' ? 'already full' : null),
  apply: () => ({ status: 'Closed' }),
});

// The route's tool proposes and never acts: the dry run, as a card.
const proposeClose: ChatTool = {
  definition: { name: 'propose_close', description: 'Proposes closing walks to bookings.', input_schema: walkIdsSchema },
  execute: (input, { context, request }) => {
    const plan = planAction(closeBookings, walksFor(input, context, request));
    return { text: JSON.stringify({ proposed: plan.ids.length }), card: { kind: 'proposal', data: plan } };
  },
};

// The page: Confirm marks the one request it sends, and getContext takes the mark.
export const confirmed = createConfirmationMark();
// onConfirm: run the action, then confirmed.mark({ action: 'close', count: plan.ids.length, ids: plan.ids }) and send confirm(these)
// getContext: JSON.stringify({ ..., confirmation: confirmed.take() })
// The reply opens with the record, as a lead card: yield { type: 'card', card: { kind: 'record', data, lead: true } }

// The route: rebuild the mark, and tell the model whether this message was confirmed.
const confirmation = sanitiseConfirmation(raw.confirmation, { actions: ['close'], isId: isWalkId, maxCount: 500 });
const line = confirmationLine(confirmation, { actions: { close: closeBookings }, noun: (count) => (count === 1 ? 'walk' : 'walks') });`;

export default function ChatInstallPage() {
  return (
    <>
        <div className={s.dsContent}>
          <PageBreadcrumb />

          <div className={`${s.pageHeader} animate-in`}>
            <h1 className={s.pageTitle}>Add AI chat</h1>
          </div>

          <div className={`${s.introSection} animate-in animate-delay-1`}>
            <p className={s.subDisplay}>A complete chat, added with one command</p>
            <p className={s.introBody}>
              The package ships the whole AI chat assembled: the panel in its docked, overlay and
              full-screen forms, the streaming replies with their status and reasoning, the cards a
              reply can carry, the thread history and tabs, the agent pane, the artifact panel for
              what a reply makes, the composer with files
              and mentions, and the server handlers behind it all. The chat in the corner of this
              page is it. Every option is a prop, listed on{" "}
              <Link href={`/components/${chatWidget.slug}`} className={s.inlineLink}>
                its component page
              </Link>
              , and{" "}
              <Link href="/playground?view=chat" className={s.inlineLink}>
                the playground
              </Link>{" "}
              stages it with every option live.
            </p>
            <p className={s.introBody}>
              Each reply opens with a status line: an{" "}
              <Link href="/components/agent-status" className={s.inlineLink}>
                Agent status
              </Link>{" "}
              as the summary of a{" "}
              <Link href="/components/reasoning" className={s.inlineLink}>
                Reasoning
              </Link>{" "}
              disclosure. While the model works its dots run and the label names the step. When
              the answer lands, the dots draw a tick in the positive status colour and the label
              reads how long it thought, such as “Thought for 4s”; open it to read the trace. A
              failed reply draws a cross in the error colour, and a reply holding a card that
              waits on Confirm shows the waiting prompt in the warning colour until it is
              answered.
            </p>
            <p className={s.introBody}>
              There are three ways to add it. The full install adds everything to a Next.js app
              with one command; bring a key. UI only puts the chat panel over an endpoint you
              already have. Headless gives you the engine under your own design. The packages are
              at the end.
            </p>
          </div>

          {/* ------------------------------------------------------ full */}
          <section id="full-install" className={`${s.section} animate-in animate-delay-2`}>
            <SectionTitle title="Full install" />
            <p className={s.sectionNote}>
              For a Next.js app. The command writes the chat routes, their limits, a mount and an env
              example. It never overwrites a file, so it is safe to run again.
            </p>
            <h3 className={s.propsHeading}>Run it</h3>
            <CodeBlock code={INSTALL_SNIPPET} language="bash" showCopy />
            <p className={s.sectionNote}>What it writes:</p>
            <CodeBlock code={SCAFFOLD_FILES.join("\n")} language="text" />
            <p className={s.sectionNote}>
              It then lists the peers to install. One of them, <code>recharts</code>, is only for the
              scripted demo: the mount imports <code>{PACKAGE_NAME}/chat/demo</code> so the chat plays
              a conversation with chart cards before you have a key. Delete that import when you go
              live and <code>recharts</code> can go with it. If your <code>.gitignore</code> ignores{" "}
              <code>.env*</code>, as a fresh <code>create-next-app</code> does, the env example is
              ignored too; the command says so, and <code>git add -f</code> commits it.
            </p>
            <p className={s.sectionNote}>
              Add <code>--actions</code> for a chat that proposes changes the reader confirms: it
              writes the same files with the propose and confirm flow below in place of the plain
              chat, the actions defined once for the page and the route, a tool that proposes them
              on an <Link href="/components/action-card">Action card</Link>, the card that confirms
              them, and the record each reply opens with. The route still writes nothing; replace the
              sample records and <code>applyPlan</code> with your own.
            </p>
            <CodeBlock code={ACTIONS_SCAFFOLD_FILES.join("\n")} language="text" />

            <h3 className={s.propsHeading}>Mount it once</h3>
            <p className={s.sectionNote}>
              At the end of the root layout, after the page content, so the chat survives page
              changes and sits last in the tab order.
            </p>
            <CodeBlock code={MOUNT_SNIPPET} language="tsx" showCopy />

            <h3 className={s.propsHeading}>Set the env</h3>
            <p className={s.sectionNote}>
              Copy what you need from the example into your local env. Demo mode works with nothing
              set, Redis is optional, and the caps have defaults.
            </p>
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

            <h3 className={s.propsHeading}>Go live</h3>
            <p className={s.sectionNote}>
              Demo mode plays a written conversation with no key. Turn it off, add the key and enable
              the routes. Until both are set, the routes answer with a notice. The key never reaches
              the browser.
            </p>
            <CodeBlock code={LIVE_SNIPPET} language="bash" showCopy />

            <h3 className={s.propsHeading}>The routes</h3>
            <p className={s.sectionNote}>
              Each handler is a plain function from a request to a response, so it mounts on any
              framework. You set the prompt, the models, the tools and the limits. A tool can answer
              with a chart, a plan or a card. With <code>askUser</code> on, a reply can end in a
              question with answers to pick, drawn in place of the follow-ups. With{" "}
              <code>webSearch</code> on, the model can search and read the web, or only the sources
              you name (Web search, below). A limit answers as a normal reply, never a broken chat,
              and a reply that fails before its first word, from a dropped connection or a busy
              moment at the API, is tried once more without the person seeing it.
            </p>
            <CodeBlock code={ROUTE_SNIPPET} language="ts" showCopy />

            <h3 className={s.propsHeading}>Limits</h3>
            <p className={s.sectionNote}>
              With Redis set, every visitor is rate limited and the day has a spend cap: the chat
              steps down to the cheaper model as the day fills, locks the dearer one near the cap,
              and logs each exchange for the thumbs. Without Redis, everything is allowed and nothing
              is logged.
            </p>
            <ArchitectureMap
              map={chatExchangeMap}
              caption="One exchange on this site: the prose answers from the corpus, the contracts from the lookup tools, anything else from a search of Rift's own sources, and the limits pick the model."
            />
          </section>

          {/* --------------------------------------------------- ui only */}
          <section id="ui-only" className={`${s.section} animate-in animate-delay-3`}>
            <SectionTitle title="UI only" />
            <p className={s.sectionNote}>
              The chat panel over your own endpoint. Your server sends the events; the panel does the
              streaming, the history, the cards and the screens. Three components, set up with props.
            </p>
            <h3 className={s.propsHeading}>Install</h3>
            <p className={s.sectionNote}>The package and the two peers the panel reads markdown with.</p>
            <CodeBlock code={UI_INSTALL_SNIPPET} language="bash" showCopy />

            <h3 className={s.propsHeading}>Mount it once</h3>
            <p className={s.sectionNote}>
              The provider holds the conversation and points at your endpoint. The launcher is the
              button and the panel. Turn follow-ups and feedback on when you have routes for them.
            </p>
            <CodeBlock code={UI_MOUNT_SNIPPET} language="tsx" showCopy />

            <h3 className={s.propsHeading}>Try it with no key</h3>
            <p className={s.sectionNote}>
              A script is a transport. Write the exchange in advance and the panel plays it back with
              everything: the thinking, the reveal, the cards, the chips. The examples on the
              component page are these.
            </p>
            <CodeBlock code={SCRIPT_SNIPPET} language="tsx" showCopy />

            <h3 className={s.propsHeading}>Three components</h3>
            <p className={s.sectionNote}>
              A provider, a surface and a launcher. A transport, one function, joins them to any
              backend.
            </p>
            <ArchitectureMap
              map={widgetMap}
              caption="The client half: one provider, two surfaces, and a transport that is the whole integration."
            />

            <h3 className={s.propsHeading}>The host page</h3>
            <p className={s.sectionNote}>
              The launcher marks the page while the panel is open. Your stylesheet makes room, and
              only when it docks: beside the page at {DOCK_QUERY.replace(/[()]/g, "")}, the whole
              screen under {TAKEOVER_QUERY.replace(/[()]/g, "")}. An{" "}
              <Link href="/components/app-layout">App layout</Link> or the app-shell block makes
              the docked room itself; set <code>--ds-shell-chat-room: 0px</code> on the root if
              your own stylesheet already does. The rails sit inline from{" "}
              {THREADS_RAIL_MIN_WIDTH}px and {ASIDE_RAIL_MIN_WIDTH}px of panel width. A suggestion
              chip holds {SUGGESTION_MAX_CHARS} characters, and a longer one is dropped, with a warning in
              development.
            </p>
            <CodeBlock code={HOST_SNIPPET} language="css" showCopy />
            <h3 className={s.propsHeading}>In your language</h3>
            <p className={s.sectionNote}>
              Every word the panel writes is a prop, with the English text as its default: the
              names of its controls, the copy on screen, and the words of the components inside it,
              one grouped prop per component (<code>composerLabels</code>,{" "}
              <code>questionCardLabels</code> and the rest). Leave a key out and it keeps its
              English. Under your own UI, <code>useThreads</code> takes <code>labels</code> for the
              names it writes into the history.
            </p>
            <CodeBlock code={LOCALE_SNIPPET} language="tsx" showCopy />

            <h3 className={s.propsHeading}>What your endpoint sends</h3>
            <p className={s.sectionNote}>
              A stream of events, one JSON object per line. Start with status, end with done. Send a
              card for a chart, a plan or a diff, and a notice for a limit, never an error page.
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

            <h3 className={s.propsHeading}>Artifacts</h3>
            <p className={s.sectionNote}>
              An artifact is something a reply makes that wants more room than a turn: a
              dashboard, a page, a file. Send it as a card of kind {ARTIFACT_CARD_KIND} and turn{" "}
              <code>artifacts</code> on. The thread shows a tile, and the tile opens the artifact in
              a panel beside the conversation, from {ASIDE_RAIL_MIN_WIDTH}px of chat width, or
              as a sheet below that. An <code>html</code> document or a <code>url</code> is drawn
              in a sandboxed frame with no reach into your page. For live components, give the
              artifact a kind of your own and draw it with the provider&apos;s{" "}
              <code>artifactRenderers</code>.
            </p>
            <CodeBlock code={ARTIFACT_SNIPPET} language="tsx" showCopy />
          </section>

          {/* -------------------------------------------------- headless */}
          <section id="headless" className={`${s.section} animate-in animate-delay-3`}>
            <SectionTitle title="Headless" />
            <p className={s.sectionNote}>
              The engine under your own UI. Two hooks, two transports and one event contract. Render
              the conversation however you like; the pacing, the history and the protocol are already
              handled.
            </p>
            <h3 className={s.propsHeading}>The conversation</h3>
            <p className={s.sectionNote}>
              Give the hook a transport. It hands back the turns, the reply in flight, and the
              controls: send, stop and reset. The reveal is paced for you. A turn that asks
              carries its <code>question</code>; draw it with the question card, then pass what was
              picked to <code>answerQuestion</code>, which sends it as the next message, or call{" "}
              <code>skipQuestion</code>. Sending a follow-up chip through{" "}
              <code>chooseFollowup</code> keeps the choice on its turn.
            </p>
            <CodeBlock code={USE_CHAT_SNIPPET} language="tsx" showCopy />

            <h3 className={s.propsHeading}>The threads</h3>
            <p className={s.sectionNote}>
              A second hook turns one conversation into many: born on the first message, named a
              beat later. Pin, rename and delete, tabs that follow the open threads, your own namer
              and your own store.
            </p>
            <CodeBlock code={THREADS_SNIPPET} language="ts" showCopy />

            <h3 className={s.propsHeading}>Your own transport</h3>
            <p className={s.sectionNote}>
              A transport is a function from the conversation to a stream of events. Write one for
              any backend. The fetch transport reads the server handler&apos;s stream and a script
              plays a written one; the hook cannot tell them apart. The events are listed under UI
              only above.
            </p>
            <CodeBlock code={TRANSPORT_SNIPPET} language="ts" showCopy />

            <h3 className={s.propsHeading}>Web search</h3>
            <p className={s.sectionNote}>
              <code>webSearch</code> lets the model find out what its prompt does not hold, by
              searching and then reading a result, the way a person would. <code>true</code> gives
              it the open web through Anthropic&apos;s own search and fetch, with nothing to host.
              Pass <code>sources</code> instead and the same two tools, <code>web_search</code> and{" "}
              <code>web_fetch</code>, search and read only what you name, in your route: any
              website through <code>siteSource</code> (its sitemap, else its feed, else the page),
              an npm package through <code>npmSource</code>, and files you hold, such as a
              snapshot of a repository, through <code>githubSource</code> or{" "}
              <code>filesSource</code>. A link outside every source is never read, and the
              visitor&apos;s words never leave your route. This site&apos;s chat searches its own
              repository, its package and the sites it links to, so a question about how something
              is built is answered from the code.
            </p>
            <CodeBlock code={WEB_SEARCH_SNIPPET} language="ts" showCopy />

            <h3 className={s.propsHeading}>Drive it from anywhere</h3>
            <p className={s.sectionNote}>
              Under a provider, any component can open the chat, fill the draft, send, or stage a
              turn. A staged turn never reaches the model.
            </p>
            <CodeBlock code={DIRECTOR_SNIPPET} language="ts" showCopy />
            <p className={s.sectionNote}>
              A button of your own can open the chat and report on it too. Pass{" "}
              <code>useChatAgentState()</code> to an AiButton&apos;s <code>state</code>, and a reply
              keeps showing its progress on the button after the panel is closed. A card that
              waits on the reader, such as a proposed change with Confirm still to press, calls{" "}
              <code>useTurnAwaiting(true, id)</code>: its reply&apos;s status line then reads
              “Waiting for approval” and the button reports <code>waiting</code>, from
              one record, until the card says it no longer waits.
            </p>
          </section>

          {/* ------------------------------------- context and actions */}
          <section id="context-and-actions" className={`${s.section} animate-in animate-delay-3`}>
            <SectionTitle title="Context and actions" />
            <p className={s.sectionNote}>
              The chat can follow what the reader puts in front of it and propose changes they
              confirm. This site&apos;s own chat follows the reader on every page: highlight a
              heading, a row of a props table or a line of code, then ask about it. The merchant
              sales template shows the rest: tick rows or highlight a figure, ask about it, then
              ask the assistant to change some orders.
            </p>

            <h3 className={s.propsHeading}>Follow the reader</h3>
            <p className={s.sectionNote}>
              <code>context</code> is one object: the <code>label</code> the note names, its{" "}
              <code>note</code> and <code>icon</code>, <code>onClear</code> for the way back to
              the page, and <code>sent</code> to repeat it on each message as a chip.{" "}
              <code>useSelectionFocus</code> reports each highlight inside one root, the page and
              never the chat&apos;s panel, with the element that holds it, where a{" "}
              <code>data-chat-source</code> says what it came from. A word alone rarely says
              enough, so <code>describeSelection</code> reads what it sits in from the page&apos;s
              structure: a heading brings its section, words their paragraph, a piece of code the
              whole example, a table cell its column and row, and words on a link or a button the
              control itself, where it leads and what it opens, so the model can find out what it
              is. Typing moves the browser&apos;s
              selection into the composer, so <code>useHeldHighlight</code> keeps the passage
              painted in the note&apos;s own fill; its style comes with the import, so your
              stylesheet needs no rule for it. <code>ChatProvider</code>&apos;s{" "}
              <code>getContext</code> sends the focus with every request, and{" "}
              <code>defineContext</code> declares what else it may carry (ids from a pattern, words
              from a list, numbers in a range) once, for the page to write and the route to sanitise; on the server,{" "}
              <code>sanitiseSelection</code> checks it and <code>selectionLines</code> writes it
              for the model, and you look its source up, so &ldquo;$32.7M&rdquo; reaches the model
              as the figure it belongs to, not as a bare number. Highlighted text is data from the page, and a page
              that carries other people&apos;s words needs that decision made first.
            </p>
            <p className={s.sectionNote}>
              While <code>context</code> is set, each message keeps the context read at its send,
              and the handler&apos;s <code>messageContext</code> writes it as a line before that
              message, so an earlier question keeps its subject; the follow-ups handler&apos;s{" "}
              <code>focus</code> keeps the chips on a held highlight. Both read it after{" "}
              <code>sanitiseContext</code>.
            </p>
            <CodeBlock code={FOCUS_SNIPPET} language="tsx" showCopy />

            <h3 className={s.propsHeading}>Starters a model writes</h3>
            <p className={s.sectionNote}>
              For a focus, a small model can write the welcome chips. The handler&apos;s prompt
              names nothing about your product: it asks what the thing is, how it has changed,
              what makes it up, how it compares, what sits behind it and what shares something
              with it, from what your <code>describe</code> says, and keeps every chip neutral. The
              hook asks once the selection settles, keeps each answer for the page&apos;s life and
              holds the widget&apos;s shimmer with <code>startersPending</code> while it writes.
            </p>
            <CodeBlock code={STARTERS_SNIPPET} language="tsx" showCopy />

            <h3 className={s.propsHeading}>Propose, then confirm</h3>
            <p className={s.sectionNote}>
              Define each change once with <code>defineAction</code>, from{" "}
              <code>{PACKAGE_NAME}/chat/actions</code>, which needs neither React nor the SDK, so
              the page&apos;s own buttons and the chat&apos;s tool do the same thing to the same
              records. The tool only proposes: <code>planAction</code> is its dry run, sent as a
              card. Draw it with an <Link href="/components/action-card">Action card</Link>, and on
              Confirm run the action on the page, mark that request with{" "}
              <code>createConfirmationMark</code> and send the reader&apos;s words (
              <code>confirm</code>) as their message. The route rebuilds the mark with{" "}
              <code>sanitiseConfirmation</code> and tells the model with{" "}
              <code>confirmationLine</code>. A typed &ldquo;yes&rdquo; carries no mark, so it never
              makes a change. Open the reply with the record of what was done, worked out from the
              records as they were: an{" "}
              <Link href="/components/action-readout">Action readout</Link>, or an{" "}
              <Link href="/components/action-card">Action card</Link> confirmed with its facts. Send
              it as a card with <code>lead</code> set, so it holds still under the thinking line,
              then the model&apos;s sentence. A tool handed{" "}
              <code>{"{ context, request }"}</code> shares <code>request</code> with every call in
              the reply, so a filter one tool sets is the one a later tool acts on.
            </p>
            <p className={s.sectionNote}>
              Confirming checks one change. Whether the assistant may use a function at all is a
              separate question, asked first and kept on a page of its own:{" "}
              <Link href="/docs/ai-actions">AI actions</Link> does all of this for you from a
              feature&apos;s declaration: the tool, both cards, the Permissions and Activity pages, and
              the same actions over MCP.
            </p>
            <CodeBlock code={ACTIONS_SNIPPET} language="ts" showCopy />
            <p>
              A model can filter a list and propose a change to it in the same breath, and not always in that
              order. Mark the tool that sets the filter with <code>runsFirst</code> and it runs ahead of the
              others called beside it. Have it leave the filter on <code>request</code>, and the
              proposal covers what the reader now sees.
            </p>
            <p className={s.sectionNote}>
              A change of several steps in order, each acting on the records as the one before
              left them, is a sequence: <code>planSequence</code> dry-runs the steps over one set of
              records, the reader confirms it once, <code>confirmSequence</code> marks every step,
              and <code>confirmationLine</code> tells the model each of them in order. Rather than
              wrapping the transport to open a reply with its record, give the handler a{" "}
              <code>lead</code> function: it is handed the sanitised context and returns the cards
              the reply opens with, before the model is called.
            </p>

            <h3 className={s.propsHeading}>Change the page</h3>
            <p className={s.sectionNote}>
              Navigation, a table&apos;s view, the open tab and the theme live in the browser, where a
              server tool cannot reach. A tool returns <code>actions</code> beside its text, each a{" "}
              <code>name</code> and an <code>input</code>, and the handler streams them as{" "}
              <code>action</code> events. <code>ChatProvider</code>&apos;s <code>pageActions</code>{" "}
              runs the handler of that name once, as the event arrives, never again when the thread
              redraws or the panel reopens. The input came from the model, so the handler checks it
              before acting. A DataTable&apos;s <code>view</code> takes its whole setup as one
              value, so one action can set its sort, search, grouping and filters at once. To add to
              the stream yourself and keep the reader&apos;s model pick, pass{" "}
              <code>wrapTransport</code>, which is handed the default transport, rather than a{" "}
              <code>transport</code> of your own.
            </p>
          </section>

          {/* -------------------------------------------------- packages */}
          <section id="packages" className={`${s.section} animate-in animate-delay-3`}>
            <SectionTitle title="Packages" />
            <p className={s.sectionNote}>
              The chat lives in its own subpaths, each with the peers it needs. Or copy the source
              into your app with shadcn.
            </p>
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
            <CodeBlock code={SHADCN_SNIPPET} language="bash" showCopy />
          </section>
        </div>
    </>
  );
}
