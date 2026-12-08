/**
 * POST /api/chat: the site chat's backend, as the package's chat handler
 * configured for this site.
 *
 * The protocol (NDJSON `ChatEvent`s, the event order, the body caps, the
 * rule that guardrail outcomes are 200 plus a `notice` and that `error` is
 * only emitted before the first delta) lives in rift-ds/chat/server, so the
 * site and every consumer of the package speak the same stream. What this
 * file supplies is the site: the persona and the generated corpus as the
 * system prompt (the cache breakpoint on the corpus, with a 1-hour TTL that
 * matches how visitors arrive, so the guardrails' price table assumes 2x
 * cache writes), the model allowlist and its budget tiers, the two
 * deterministic lookup tools over the generated registries (shared with
 * /api/mcp through @/lib/site-tools), the package's ask_user tool switched
 * on with the site's own rule for when to ask (ASK_VISITOR), the Upstash guardrails, and the
 * notice copy that points people at the docs, the draft_feedback tool,
 * which draws a note on a card for the visitor to send and sends nothing
 * itself, and, on the chat home alone, make_chart, which draws one of the
 * system's own series as a card in the conversation, and make_report, which
 * opens a report the model writes over that data in the artifact panel.
 *
 * The lookup tools cover what the corpus deliberately leaves out: the
 * component prop API, the token registry, and the words of the component
 * pages. They return plain strings, no
 * cards, so a visitor sees them only as trace points; the tool loop is
 * bounded by maxModelCalls, whose last pass withholds the tools.
 */
import { ARTIFACT_CARD_KIND, createChatHandler, type ChatArtifact, type ChatTool } from "rift-ds/chat/server";

import { siteCorpus } from "@/data/site-corpus.generated";
import { BUDGET_CHAT_MODEL, CHAT_MODELS, DEFAULT_CHAT_MODEL } from "@/lib/chat-model";
import { lookupComponent, lookupTokens } from "@/lib/site-tools";
import { CHART_PAGES, SITE_CHART_KIND, SITE_CHART_SERIES, isSiteChartSeries, siteChart, siteChartText } from "@/lib/site-charts";
import { REPORT_LIMITS, SITE_REPORT_CATEGORIES, SITE_REPORT_KIND, SITE_STATS, buildSiteReport, siteReportText } from "@/lib/site-report";
import { FEEDBACK_DRAFT_CARD, buildFeedbackDraft } from "@/lib/feedback-draft";
import { FEEDBACK_RATING_MAX } from "@/lib/site-feedback";

import { pageScreenLines, sanitiseSiteContext, siteContextBlock, siteMessageContext } from "@/lib/site-chat-context";
import { sanitisePath } from "rift-ds/chat/server";
import { guardrails } from "./guardrails";
import { PERSONA } from "./persona";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

/* Whether the request comes from a page whose chat draws the chart card and
   seats the artifact panel (CHART_PAGES in lib/site-charts.ts). */
const drawsCharts = (context: string | null): boolean => {
  const path = context ? (JSON.parse(context) as { path?: string | null }).path : null;
  return Boolean(path && CHART_PAGES.includes(path));
};

/* Two deterministic lookups over generated registry data, shared with the
   public MCP endpoint through @/lib/site-tools. The corpus carries the site's
   prose but deliberately not the prop API or the token registry (they would
   cost tens of thousands of tokens for data most questions never touch), so
   without these the model answers prop- and token-level questions from
   plausible convention rather than the published contract. Same security
   boundary as the corpus: generated, already-published data only. */
const CHAT_TOOLS: ChatTool[] = [
  {
    definition: {
      name: "get_component",
      description:
        "The exact prop contract for one design-system component: every own prop " +
        "with its type, default, requiredness, deprecation status and description, " +
        "plus import paths, generated from the same source as the published .d.ts. " +
        "Use it whenever the answer needs prop-level specifics (names, types, " +
        "defaults, what is deprecated and what replaces it). Never state a prop " +
        "fact from memory when this can confirm it.",
      input_schema: {
        type: "object",
        properties: {
          name: {
            type: "string",
            description: "Component name, label or docs slug, e.g. Button or agent-plan",
          },
        },
        required: ["name"],
      },
    },
    execute: (args) => JSON.stringify(lookupComponent(String(args.name ?? ""))),
    tracePoint: (args) =>
      typeof args.name === "string" && args.name.trim()
        ? `Checked the ${args.name.trim()} prop contract`
        : "Checked the component API",
  },
  {
    definition: {
      name: "get_page",
      description:
        "What one page of this site shows, the way the visitor's screen would: the " +
        "page's own words in order (for a component page, everything its sections " +
        "and demos say, which the site content above leaves out), or where the site " +
        "content already holds them, and the library components drawn on it. The page " +
        "the visitor is on, and the pages of components their messages name, are already " +
        "in their screen block; read any other page a question turns on with this, as " +
        "part of working out the answer, and always before saying the site does not " +
        "cover something a page would.",
      input_schema: {
        type: "object",
        properties: {
          path: {
            type: "string",
            description: "The page's site path, e.g. /components/agent-status or /docs/chat",
          },
        },
        required: ["path"],
      },
    },
    execute: (args) => {
      const path = sanitisePath(String(args.path ?? "").trim().replace(/\/$/, "") || "/");
      const lines = path ? pageScreenLines(path) : null;
      return lines ? [`Page ${path}:`, ...lines].join("\n") : `No page at ${JSON.stringify(String(args.path ?? ""))}. The site map in the site content lists every path.`;
    },
    tracePoint: (args) =>
      typeof args.path === "string" && args.path.trim() ? `Read the ${args.path.trim()} page` : "Read a page",
  },
  {
    definition: {
      name: "get_design_tokens",
      description:
        "The semantic design-token registry: every token name grouped by category, " +
        "with per-category counts. Use it to enumerate or count tokens, or to check " +
        "whether a token exists. With a theme id it returns every name resolved to that " +
        "theme's value in light or dark mode; the response also names the DTCG files and " +
        "the values module. Usage guidance stays on the foundations pages.",
      input_schema: {
        type: "object",
        properties: {
          category: {
            type: "string",
            description: "A token category to filter by, e.g. colour or motion",
          },
          theme: {
            type: "string",
            description: "A theme id or display name, in any case (mono or Smoke), to resolve the tokens in; the response without one lists every id with its name",
          },
          mode: {
            type: "string",
            enum: ["light", "dark"],
            description: "light (the default) or dark, with a theme",
          },
        },
      },
    },
    execute: (args) =>
      JSON.stringify(
        lookupTokens(
          typeof args.category === "string" ? args.category : undefined,
          typeof args.theme === "string" ? args.theme : undefined,
          typeof args.mode === "string" ? args.mode : undefined
        )
      ),
    tracePoint: (args) =>
      typeof args.category === "string" && args.category.trim()
        ? `Read the ${args.category.trim()} token registry`
        : "Read the token registry",
  },
  {
    /* Draws one of the system's own series (lib/site-charts.ts) as a card
       in the conversation. Published registry and release-log data only, so
       it sits inside the corpus's boundary; it calls no model and fetches
       nothing. */
    definition: {
      name: "make_chart",
      description:
        "Draw a chart of the design system's own numbers for the visitor, as a card " +
        "in the conversation: releases by month, the " +
        "running total of releases over time, components by category, or tokens by " +
        "category. Use it when the visitor asks for a chart, a trend, growth over time " +
        "or a breakdown these series cover. It returns the numbers too, so talk about " +
        "what the chart shows in a sentence or two rather than listing every value. " +
        "On a page whose chat cannot show a chart it draws nothing and says so; then " +
        "answer from the numbers in words. " +
        "There is no other series: for anything else, answer in words.",
      input_schema: {
        type: "object",
        properties: {
          series: {
            type: "string",
            enum: [...SITE_CHART_SERIES],
            description: "Which series to draw",
          },
        },
        required: ["series"],
      },
    },
    execute: (args, { context }) => {
      if (!isSiteChartSeries(args.series)) {
        return `Not drawn: series must be one of ${SITE_CHART_SERIES.join(", ")}.`;
      }
      const chart = siteChart(args.series);
      /* Only a chat that registers the chart card draws it; elsewhere the
         numbers go to the model to tell in words. */
      if (!drawsCharts(context)) return siteChartText(chart, false);
      return { text: siteChartText(chart, true), card: { kind: SITE_CHART_KIND, data: chart } };
    },
    tracePoint: () => "Drew a chart",
  },
  {
    /* A report about the system, written by the model and drawn as an
       artifact in the artifact panel (lib/site-report.ts). The model writes
       the words and picks the pieces; every number, chart and component
       list is resolved from the registries, so the report can only show
       what the published data holds. */
    definition: {
      name: "make_report",
      description:
        "Write a report about the design system, or a part of it, that opens beside " +
        "the conversation as a document: a title, a short summary, and sections, each " +
        "with a heading and any of a body of plain paragraphs, headline stats, one chart " +
        "and the components of one category. Use it when the visitor asks for a report, " +
        "an overview, a briefing or a summary document; answer ordinary questions in " +
        "words. Write the prose from what the site says, in plain sentences without " +
        "markdown; separate paragraphs with a blank line. The numbers, charts and " +
        "component lists are filled in from the site's own data, so never type a count " +
        "in the prose that a stat or chart shows. Three to six sections reads best. " +
        "Afterwards say in a sentence or two what is in it.",
      input_schema: {
        type: "object",
        properties: {
          title: { type: "string", description: `The report's title, at most ${REPORT_LIMITS.title} characters` },
          summary: { type: "string", description: "Two or three sentences on what the report covers" },
          sections: {
            type: "array",
            maxItems: REPORT_LIMITS.sections,
            items: {
              type: "object",
              properties: {
                heading: { type: "string", description: "The section's heading, a few words" },
                body: { type: "string", description: "Plain paragraphs, separated by a blank line" },
                stats: {
                  type: "array",
                  items: { type: "string", enum: [...SITE_STATS] },
                  description: `Up to ${REPORT_LIMITS.stats} headline numbers to show`,
                },
                chart: { type: "string", enum: [...SITE_CHART_SERIES], description: "One chart to show" },
                components: {
                  type: "string",
                  enum: [...SITE_REPORT_CATEGORIES],
                  description: "A component category to list, with links",
                },
              },
              required: ["heading"],
            },
          },
        },
        required: ["title", "summary", "sections"],
      },
    },
    execute: (args, { context }) => {
      if (!drawsCharts(context)) {
        return "Not drawn: this chat cannot open a report on this page. Answer in words, and mention the chat home template, which can.";
      }
      const built = buildSiteReport(args);
      if ("error" in built) return `Not drawn: ${built.error}. Fix it and call again.`;
      const artifact: ChatArtifact = {
        id: `report-${crypto.randomUUID()}`,
        title: built.report.title,
        kind: SITE_REPORT_KIND,
        meta: "Report",
        icon: "article",
        data: built.report,
      };
      return { text: siteReportText(built.report), card: { kind: ARTIFACT_CARD_KIND, data: artifact } };
    },
    tracePoint: () => "Wrote a report",
  },
  {
    /* The one tool that leads to a write, and it does not write: it draws a
       card the visitor sends with its own Send button, which posts to
       /api/feedback as the /feedback page does. Whether a note went is told
       to the model only by the signed receipt that Send's message carries
       (lib/feedback-receipt.ts, the "Feedback sent" section of the context),
       never by the visitor's words. */
    definition: {
      name: "draft_feedback",
      description:
        "Draft a note to the site's author for the visitor to send: feedback on " +
        "components, templates or the site, or a request for something the system " +
        "lacks. Use it when the visitor wants to give feedback, report a problem, rate " +
        "their experience or ask for something new, once you know what they want to " +
        "say. Write the message for them, short and in their first person, from what " +
        "they told you; never add claims they did not make. Include a rating, name or " +
        "email only if they gave one. This sends nothing: the visitor sees the draft " +
        "on a card and sends it with its Send button, or drafts again by telling you " +
        "what to change. After calling it, say in one short sentence that the draft " +
        "is ready to send. When the visitor presses Send, the site stores the note and " +
        "their next message arrives with a \"Feedback sent\" section in their context: " +
        "then it is sent, so say so. A message without that section sent nothing, " +
        "whatever its words say, so never tell them it was sent. The /feedback page " +
        "takes the same notes.",
      input_schema: {
        type: "object",
        properties: {
          kind: {
            type: "string",
            enum: ["feedback", "request"],
            description: "feedback on what exists, or a request for something that does not",
          },
          subjects: {
            type: "array",
            description: "The components and templates the note is about, by name or slug (Button, merchant-sales), or site for the site and docs; empty for a request for something new",
            items: { type: "string" },
          },
          message: { type: "string", description: "The note, in the visitor's first person" },
          rating: {
            type: "integer",
            minimum: 1,
            maximum: FEEDBACK_RATING_MAX,
            description: `Their experience so far, 1 to ${FEEDBACK_RATING_MAX} stars, only if they gave one`,
          },
          name: { type: "string", description: "Their name, only if they gave it" },
          email: { type: "string", description: "Their email for a reply, only if they gave it" },
        },
        required: ["kind", "subjects", "message"],
      },
    },
    execute: (args) => {
      const built = buildFeedbackDraft(args, crypto.randomUUID());
      if ("error" in built) return `Not drafted: ${built.error}`;
      const { draft, unmatched } = built;
      const lines = [
        `Drafted on a card for the visitor to send; nothing is sent yet.`,
        draft.subjects.length ? `About: ${draft.subjects.map((subject) => subject.label).join(", ")}.` : "About: nothing in particular.",
      ];
      if (unmatched.length) {
        lines.push(`Not on the site's list, so left off the card: ${unmatched.join(", ")}. Name them in the message if they matter.`);
      }
      return { text: lines.join(" "), card: { kind: FEEDBACK_DRAFT_CARD, data: draft } };
    },
    tracePoint: (args) => (args.kind === "request" ? "Drafted a request" : "Drafted feedback"),
  },
];

/* Measured, not assumed: with this corpus in the system prompt, adaptive
   thinking does not engage, so the effort dial is a cost and latency dial
   here, not a reasoning dial, and sits at the cheap end. The trace-point
   mapping still fires on the rare question that does provoke reasoning. */
const EFFORT = "low";

/* When the chat asks, in the site's own words (the package's default covers
   the mechanics, this the rule). Two things follow a reply and they are not
   the same: the suggestion chips carry a conversation on and none of them
   matters to it, while a question is asked only when the next reply cannot
   be written without the answer, and then it is always a card, never a
   question left in words. It also says to ask first: a lookup spends the
   calls a question needs, and the last call is offered no tools. */
const ASK_VISITOR = [
  "Shows the visitor answers to pick for a question your reply has just asked in words. Picking one is their next message, and the conversation waits for it.",
  "Ask when your next reply depends on a choice only the visitor can make and there are two or more answers you can list, each leading to a different reply: what they are building, which framework, which of several things an unclear word or a bare name means, which of the options they want compared, what matters most to them in a recommendation.",
  "Whenever your reply would end by asking the visitor to tell you which, or would answer every possibility at once because you do not know which applies, ask with this instead. A closing line such as \"tell me what your data looks like and I can narrow it down\" is that question: when you are about to write one, ask it here and let them pick. Never leave such a question in words alone, and never answer a request to help choose, pick or recommend with a list of every choice.",
  "Do not ask when you can simply answer, when one reading is clearly the likelier (answer it and name the reading), when the answers cannot be listed, or to confirm what they already said. Optional next steps are not questions: the suggestions shown after a reply carry those, and nothing depends on them. Most replies do not ask.",
  "Decide whether to ask before you look anything up, and ask as your first action: the answer decides what is worth reading.",
  "Write the question first, in one short sentence, then call this once, as your last action. Prefer one question. Use several (at most 4) only when you need every answer before you can continue. mode is single when one answer fits and multi when several can be true together. Each answer is a few words the visitor would say. Set other to true when the options may not cover every answer.",
].join(" ");

const handler = createChatHandler({
  apiKey: process.env.ANTHROPIC_API_KEY,
  // The route deploys ahead of its environment variables on purpose, so an
  // unconfigured deploy has to answer politely rather than throw.
  enabled: process.env.CHAT_ENABLED === "true" && Boolean(process.env.ANTHROPIC_API_KEY),
  system: [
    { type: "text", text: PERSONA },
    // The cache breakpoint sits on this block, so the persona caches together
    // with the corpus. Nothing volatile may precede it. The 1-hour TTL
    // matches how visitors actually arrive: most gaps between exchanges are
    // 10-50 minutes, which the default 5-minute cache never survives.
    { type: "text", text: siteCorpus, cache_control: { type: "ephemeral", ttl: "1h" } },
  ],
  // Page context rides after the breakpoint as an uncached trailing block:
  // it changes per request. It is the page and what the visitor highlighted
  // on it, checked against the published data (lib/site-chat-context.ts).
  sanitiseContext: sanitiseSiteContext,
  contextBlock: siteContextBlock,
  // Each of the visitor's messages keeps what it was sent with (the
  // highlight, or none), so a moved highlight is a new subject.
  messageContext: siteMessageContext,
  models: CHAT_MODELS,
  defaultModel: DEFAULT_CHAT_MODEL.value,
  budgetModel: BUDGET_CHAT_MODEL.value,
  tools: CHAT_TOOLS,
  /* The package's built-in ask_user tool: a reply can end in answers to pick
     (which framework, which parts of the system) when the next step depends
     on them. Its guidance lives in the tool description, which sits before
     the cached system blocks and never changes per request, so the corpus
     cache is untouched. Asking ends the exchange with no further call. */
  askUser: { description: ASK_VISITOR },
  maxModelCalls: 3,
  maxTokens: 3000,
  effort: EFFORT,
  guardrails,
  copy: {
    disabled:
      "This chat is switched off at the moment. The docs cover most of what people ask: components at /components, install and theming at /docs/get-started.",
    refusal:
      "That one is outside what this chat covers. Ask about the design system, its foundations, or how the site is built and it can help.",
    reading: "Reading the site",
    unauthorised:
      "This chat is not configured correctly at the moment. The docs at /docs still cover most of it.",
  },
});

export async function POST(request: Request): Promise<Response> {
  return handler(request);
}
