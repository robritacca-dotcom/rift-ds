# Master plan

Status: 2026-12-25. This file is the one plan, and it holds only what is left before the demo is posted. Everything set aside for after the post was taken out, and is in this file's history (commit `5872a55a3`). Update it in the same change as the work.

**What to read:** the rules every change keeps are [`agent-ready.md`](../agent-ready.md); read it first. What Rift AI must do is [`spec.md`](../spec.md). [`ai-layer.md`](ai-layer.md) owns the design.

## The goal

1. **Show amazing UX in which first-party AI and MCP AI read and write consistently.** Rift AI in the app and any agent over MCP see the same app, take the same actions and get the same result, with the person confirming and able to undo.
2. **Make that true by the act of building.** Adding a page, control, action or workflow by the recipes is what makes both assistants know it. Nothing is fed by hand.
3. **Make the recipe consumable**, by the owner in a real app and by anyone through the package.

The MVP is the first of these, shown: a social post with the Rift demo (`/demo`) behind it, live and complete. The other two are already public in `rift-ds/app` and the build rules.

## What is left

In order:

1. [x] **A round trip for every table.** Done 2026-12-25: search, filter, sort, group, columns, pins, density and reset give the same view and the same rows through Rift AI's `set_table` and an agent's `demo_show`, and a bad request is refused in the same words by both (`website/src/lib/demos/table-round-trip.test.ts`). It found that an agent could not set columns, pins or density, or reset a table; now it can.
2. [x] **A test that the strict tools stay under the model API's limits.** Done 2026-12-25: `website/src/lib/model-limits.test.ts` runs every route that sends the model tools or a held answer, without calling it, and holds the request to the published limits, the schema keywords the API takes and a measured ceiling on compiled size. Rift AI is at 27 parameters of 32 and 13 nullable ones of 16, so a new tool there stays not strict unless one of those gives way.
3. [x] **One full `eval:demos` run.** Done 2026-12-25: 852 of 858 on Haiku, and each of the six misses read and run again, at least six times, until it passed every time. Three were wrong cases and one was chance. The other two, and running them again, showed three faults a person could meet:
   - A press on a card reads as typed words, so more than half the replies to a confirmed change said it was "already done". The message now says it was a press (`latestMessageNote`), and 30 replies of 30 open with "Done".
   - A tool call the model wrote out as text was shown to the reader. It is held back now, and the model makes it properly.
   - Adding a customer and planning something with them in one request stopped halfway about one time in eight. It is one change of two steps now.

   The full run is made once more before the ship, since the prompt changed after it.
4. [ ] **The home page's recording: one simple story.** It is the live demo played by a script with saved replies (`website/src/components/HomeDemoFrame/`). The owner's storyboard:
   1. On the home page, ask a question about something there; the chat goes full screen.
   2. Go to a domain page (Orders, say), tick some rows and tell Rift AI to do something to them.
   3. Press Allow once, see the confirmation, and see the page change.
   4. Back to home, and loop. No Undo.

   Today it makes no sense because its replies are one step out of place: a card's press now sends a message and gets a reply of its own, so "Show orders" uses up the answer meant for "Fulfil these". Rift AI asks to fulfil three orders before any is ticked, says they are Shipped while the rows say Placed, then says "Undone" while they say Shipped. Match each reply to the message it answers, never to its place in a list, and have a test fail when what is said and what the table shows disagree. Then watch a full loop, in light and dark.
5. [ ] **One set of install and AI docs: correct, short, and said once.** Before the live check, so the consumer loop follows pages that are true.
   - **Prove every way in.** Each command and snippet on Get started, AI actions, Add AI chat, the README, `AGENTS.md` and the demo's own Get started is run as written, in a fresh project against the package built from this branch: the three install tabs, single components by shadcn, `init` and its `app`, `app --ai`, `feature`, `chat`, `chat --actions`, `block` and `mcp`, and the skills. What it says it writes is what it writes, and the app builds and runs with no key.
   - **One home for agents.** AI actions and Add AI chat become one Agents page, which Get started links to in a line. It opens with one choice (a chat alone, or an app whose records the chat and outside agents can change), then covers the assistant, its actions and permissions, outside agents over MCP, and going live. The old addresses redirect to their part of it.
   - **What is said twice today:** the levels to take (a table on AI actions, "three ways" and Packages on Add AI chat, two more entries on Get started); permissions and the Permissions and Activity pages; confirming a change, taught once by hand and once through the framework; and connecting over MCP. Reference detail for the chat (its parts, hooks and stream) moves to the AI chat component page.
   - **Settle one overlap in the package:** `init chat --actions` and `init app --ai` both scaffold a chat that proposes changes. The page recommends one; the other stays working, since the published commands only grow.
   - **Two kinds of agent, kept apart in words:** the coding agent that builds with Rift stays on Get started; the agents inside or connected to the reader's own app are the Agents page.
6. [ ] **The owner tests the live site:** Rift AI, charts, changes with permission and Undo, and a real agent over MCP. Fix what that finds, and nothing else.
7. [ ] **A consumer loop.** After the live check, so it is built on everything fixed by then: what is live goes out in an npm release first. A throwaway app, outside this repository, built only from the published package and the consumer skills, with the whole AI layer the demo has. Each round:
   - add to its UI the way a consumer would: a table, an action, a control, a page;
   - test, with nothing wired by hand, that Rift AI and an agent over MCP both pick each one up: actions (preview, apply, undo), context (the page, what is ticked and open), MCP reads and changes, permissions (Blocked, Ask first, Always allow, each agent on its own) and the activity log;
   - check first that a confirmed change is told as news, in an app made by `init app --ai` and in a chat made by `init chat --actions`: neither marks a press on the message yet, as the demo now does;
   - log every gap, fix it in the library, never in the app, and run the round again.

   Done when a round finds no gap.
8. [ ] **The film and the post:** a change made in Rift AI, one made from Claude's side panel, then "what just changed?".

**Frozen until the post:** new pages, actions and tables on the demo, new framework pieces and library gaps, unless step 6 or 7 finds one is needed.

## Settled by the owner, and still in force

- **One permission for each action:** Blocked, Ask first or Always allow. There is no second setting for confirming, and only the Permissions page lifts a block.
- **Permissions are per connection.** There is no Sync.
- **The demo keeps few typed words**, each listed in `website/src/lib/demos/typed-text.ts`. Adding one is the owner's call and a change to /privacy.
- **Forms a real shop owner would recognise:** fewer fields rather than made-up ones; a service is connected, never invented.
- **A question can be skipped,** and what is skipped stays blank. A usual value is a visible suggestion, never a silent default.
- **An agent uses the same app the person does:** the same screens, words, inputs and goals.
- **An agent's request always reaches the page,** and expires after 30 minutes. Undo is offered for a day, while nothing newer touched the record.

## Rules that hold throughout

- **One shell, one engine, public API only.** The demo is built from the same `AppLayout` and public `rift-ds` exports as anyone's app. A gap is fixed in the library, never worked around in the site.
- **Lean and real:** every control does something, with no dead links.
- **CI stays lean:** new guards go outside rift's CI and `verify`.
- **Proved before it ships:** a change an assistant can feel runs the assistant probe and the evals it needs, through `send`. Work reaches `main` on the owner's word.
