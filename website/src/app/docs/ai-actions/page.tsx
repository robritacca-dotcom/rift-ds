import Link from "next/link";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { ActionPath, ActionRecipeLive, ActionSteps } from "@/components/ActionRecipe/ActionRecipe";
import { CodeBlock } from "rift-ds/components/CodeBlock/CodeBlock";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import { Table } from "rift-ds/components/Table/Table";
import { PACKAGE_NAME } from "@/config/brand.generated";
import { blockPreviewPath } from "@/data/blocks";
import { BlockPreview } from "@/app/blocks/BlockPreview";
import { AGENT_SKILLS } from "@/data/agent-skills";
import s from "./page.module.css";

/** The skill the rules ship as. */
const RULES_SKILL = AGENT_SKILLS.find(({ name }) => name.endsWith("agent-ready"))!.name;

/* The guide to rift-ds/app: declare a feature, and the chat, MCP, permissions and
   the activity log follow. The screens, the live example and the table of cases come
   from ActionRecipe, which runs the framework itself in the page, and the previews are
   the blocks' own files, so nothing here is a second copy. */

const START_SNIPPET = `npx ${PACKAGE_NAME} init app --ai
npx ${PACKAGE_NAME} init feature orders`;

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

const APP_SNIPPET = `export const app = defineApp({ name: 'Corner Shop', features: [products, orders] });`;

const PAGE_SNIPPET = `const { records } = useAppRecords<Product>('products');

<AppActionButton action="edit-product" records={[product.id]} label="Edit" />`;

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
  // An action your own code should make: an email to send, a payment to take.
  handlers: { 'email-customer': (changes, { key }) => sendEmail(changes, key) },
});

createAppHandler(server);                            // /api/app   the pages and the cards
createChatHandler({ app: server, system, models });  // /api/chat  the assistant, its voice and its model
createAppMcpHandler(server);                         // /api/mcp   outside agents`;

const FOLLOWS = [
  { id: "page", gets: "A page", how: "A table of its records and a button for each action, with its form already filled in. Replace it with your own design when you are ready." },
  { id: "context", gets: "The chat’s context", how: "It knows the page you are on and the record you have open, so “raise this to $20” needs nothing more." },
  { id: "chat", gets: "The chat’s actions", how: "It finds the records and proposes the actions on cards." },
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

const LEVELS = [
  { id: "components", want: "Only the components", use: `${PACKAGE_NAME}`, get: "Buttons, tables, the chat’s cards. No chat and no server." },
  { id: "widget", want: "The chat, on your own backend", use: `${PACKAGE_NAME}/chat`, get: "The whole widget. You give it a transport and wire the rest as you like." },
  { id: "server", want: "Our chat server, with your own tools", use: `${PACKAGE_NAME}/chat/server`, get: "Streaming, model choice, limits and logging. You write the tools." },
  { id: "app", want: "All of it, from your features", use: `${PACKAGE_NAME}/app`, get: "Everything on this page." },
];

export default function AiActionsPage() {
  return (
    <div className={s.dsContent}>
      <PageBreadcrumb />

      <div className={`${s.pageHeader} animate-in`}>
        <h1 className={s.pageTitle}>AI actions</h1>
      </div>

      <div className={`${s.introSection} animate-in animate-delay-1`}>
        <p className={s.subDisplay}>Build the feature. The rest comes with it.</p>
        <p className={s.introBody}>
          Say you are adding a Products page. You decide what a product holds and what can be done
          to one. That is the whole job: the chat can already find products and propose those
          changes, an outside agent can too, each action has its permission, and every change is in
          the activity log.
        </p>
        <p className={s.introBody}>
          Only want a chat in an app you have? Go to{" "}
          <Link href="/docs/chat" className={s.inlineLink}>Add AI chat</Link>.
        </p>
      </div>

      <section id="start" className={`${s.section} animate-in animate-delay-2`}>
        <SectionTitle title="Start an app" />
        <p className={s.sectionNote}>
          In a Next.js app router project, the first command writes a working app and the second
          adds a feature to it. Both run with no key and no database, on sample records and a
          scripted chat, so you can see everything work before you connect anything.
        </p>
        <CodeBlock code={START_SNIPPET} language="bash" showCopy />
      </section>

      <section id="feature" className={s.section}>
        <SectionTitle title="Write a feature" />
        <p className={s.sectionNote}>
          A feature is one file: its records, and the actions on them. An action says what it needs
          and what it writes. Anything a person leaves out of an edit stays as it was. An input that picks from a list
          can take an answer of the person&apos;s own too (<code>other</code> on a{" "}
          <code>choice</code>), for a list that is only where people start.
        </p>
        <CodeBlock code={FEATURE_SNIPPET} language="ts" showCopy />
        <p className={s.sectionNote}>The app is the list of them:</p>
        <CodeBlock code={APP_SNIPPET} language="ts" showCopy />
        <p className={s.sectionNote}>Nothing else is registered. From that file, the feature has:</p>
        <Table
          bordered
          caption="What a feature comes with"
          captionHidden
          columns={[
            { key: "gets", header: "It has", rowHeader: true },
            { key: "how", header: "What that means" },
          ]}
          rows={FOLLOWS.map(({ id, gets, how }) => ({ id, cells: { gets, how } }))}
        />
        <p className={s.sectionNote}>
          A page of your own reads the records with one hook, and runs an action with one button:
        </p>
        <CodeBlock code={PAGE_SNIPPET} language="tsx" showCopy />
        <p className={s.sectionNote}>
          An action can also create a record, find the ones it applies to (everything past due), or
          change several kinds at once as one change with one undo.
        </p>
      </section>

      <section id="permission" className={s.section}>
        <SectionTitle title="One permission for each action" />
        <p className={s.sectionNote}>
          Think of a new employee. Some work they never touch, some they show you before it goes out,
          and some they do and tell you about. Each action has one setting that says which: Blocked is
          never, Ask first shows you every change and asks you to allow it, and Always allow makes it at once.
          Whichever it is, every change made leaves a card that says what changed, with Undo. Asked
          for something Blocked, the chat says so and links to your Permissions page, the only place
          it can be allowed. Name that page in <code>defineApp</code> as <code>permissionsPath</code>.
        </p>
        <p className={s.sectionNote}>
          Give an action an <code>impact</code>, the most harm it can do: <code>none</code>,{" "}
          <code>low</code>, <code>medium</code> or <code>high</code>. Only <code>high</code>, or an
          action with no impact given, starts on Ask first: money that moves, a record deleted,
          anything that cannot be undone. The rest start on Always allow. You can change any of them.
        </p>
        <ActionPath />
      </section>

      <section id="try-it" className={s.section}>
        <SectionTitle title="Try it" />
        <p className={s.sectionNote}>
          This is a whole app running in your browser, with only its model scripted. Ask for a change
          and answer its cards. Permissions follows your answers, and each change joins Activity.
          Set an action to Always allow, or to Blocked, then ask for it again.
        </p>
        <ActionRecipeLive />
      </section>

      <section id="agents" className={s.section}>
        <SectionTitle title="Outside agents" />
        <p className={s.sectionNote}>
          An agent connects over MCP with a key you make on the Permissions page. It is listed there
          with its logo, when it was connected and when it was last used, and Disconnect, on
          its own page, ends its access at once. It stays listed as disconnected until you reconnect or
          remove it. MCP has no permissions this fine of its own, so your app keeps them: the server
          checks the setting for that one action on every call. Ask first shows you the change on your
          page while the agent waits. Blocked is refused at once, with nothing shown to you. Your own
          assistant and each agent have permissions of their own, and a new agent starts with only the most harmful actions on Ask first,
          so Claude can edit products while another agent can only read them.
        </p>
        <ActionSteps />
        <p className={s.sectionNote}>
          The agent’s own app may ask you as well. That is its setting, and it never stands in for
          yours.
        </p>
      </section>

      <section id="promises" className={s.section}>
        <SectionTitle title="What it holds to" />
        <Table
          bordered
          caption="What every change keeps to"
          captionHidden
          columns={[
            { key: "promise", header: "Promise", rowHeader: true },
            { key: "how", header: "How" },
          ]}
          rows={PROMISES.map(({ id, promise, how }) => ({ id, cells: { promise, how } }))}
        />
      </section>

      <section id="real" className={s.section}>
        <SectionTitle title="Make it real" />
        <p className={s.sectionNote}>
          One file, <code>server/app.ts</code>, joins the app to yours: who is signed in, where
          records live, and where it remembers. Until you say who is signed in, a deployed app
          refuses everyone.
        </p>
        <CodeBlock code={SERVER_SNIPPET} language="ts" showCopy />
        <p className={s.sectionNote}>
          <code>read</code> decides what exists for a person: leave a record out and neither the
          assistant nor an agent acting for them can see it. A store is five small functions, so your
          own database can be one.
        </p>
      </section>

      <section id="permissions-page" className={s.section}>
        <SectionTitle title="The Permissions page" />
        <p className={s.sectionNote}>
          A list of agents: your own, under the name you give it, and each one you connect. Open one to
          see every action and its setting. An action can add <code>details</code> when its name
          is not enough to decide by; with none, there is no column for them.
        </p>
        <BlockPreview pages={[{ key: "permissions", label: "AI permissions", src: blockPreviewPath("permissions") }]} title="AI permissions" />
        <CodeBlock code={`npx ${PACKAGE_NAME} init block permissions`} language="bash" showCopy />
      </section>

      <section id="activity-page" className={s.section}>
        <SectionTitle title="The Activity page" />
        <p className={s.sectionNote}>
          Changes are listed under Today, Yesterday, This week, Last week and so on, the same words
          the Date filter uses. A line opens with who made the change: initials
          for a person, the assistant&apos;s mark, or an outside agent&apos;s own logo. The log is
          read only, and an undo is a line of its own. Press a line to open its facts in a panel beside
          the page.
        </p>
        <BlockPreview pages={[{ key: "activity", label: "Activity log", src: blockPreviewPath("activity") }]} title="Activity log" />
        <CodeBlock code={`npx ${PACKAGE_NAME} init block activity`} language="bash" showCopy />
      </section>

      <section id="rules" className={s.section}>
        <SectionTitle title="Rules to build by" />
        <p className={s.sectionNote}>
          An app stays usable by an assistant when each new part keeps the same few rules:
          everything on screen can be reached, every change is shown with a way back, and a check
          fails when a part is left out. They are one file, written for your coding agent.{" "}
          <code>{`npx ${PACKAGE_NAME} init`}</code> installs it as the <code>{RULES_SKILL}</code> skill.
        </p>
        <p className={s.sectionNote}>
          <Link href="/demo/how-it-works/build-rules" className={s.inlineLink}>The build rules</Link> explains
          each one with the demo it came from, and shows the whole file.
        </p>
      </section>

      <section id="levels" className={s.section}>
        <SectionTitle title="Take only what you want" />
        <p className={s.sectionNote}>
          None of this is required. Each level works without the ones under it, and a chat with no
          features never loads this code.
        </p>
        <Table
          bordered
          caption="Four ways to use it"
          captionHidden
          columns={[
            { key: "want", header: "You want", rowHeader: true },
            { key: "use", header: "Import" },
            { key: "get", header: "You get" },
          ]}
          rows={LEVELS.map(({ id, want, use, get }) => ({ id, cells: { want, use: <code>{use}</code>, get } }))}
        />
        <p className={s.sectionNote}>
          <Link href="/docs/chat" className={s.inlineLink}>Add AI chat</Link> covers the middle two.
        </p>
      </section>
    </div>
  );
}
