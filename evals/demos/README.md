# Rift demo assistant eval

The eval for Rift AI, the assistant of the Rift demo, through the real route
(`/api/merchant-chat`). Most of its cases are generated: `cases.mjs` builds
them from the demo's app manifest, read the way an agent reads it
(`demo_overview` on the site's MCP endpoint). A page, control or action on
orders added to the demo is tested from its first row; an action on any other
record gets its cases by hand in `record-cases.mjs`.

## How to run it

```bash
# 1. Start the dev server with the guardrails open. From an agent session,
#    start the `website-eval` entry in .claude/launch.json.
npm run dev:eval -w website

# 2. From the repo root.
npm run eval:demos
```

Results land in `runs/` (gitignored). Every case runs on Haiku, by the owner's budget rule. The
replies are sampled, so read a failure before calling it a regression. A case one lucky reply could
pass runs three times (`KEY` in `rules.mjs`), and all three must pass.

Each case is named for the rule of [`spec.md`](../../spec.md) it tests, so the results read by
goal: K (knows the data), A (acts), T (truth), Q (asks) and W (plain words). `--filter-pattern '^T'`
runs one goal.

## How a case reaches the route

The chat is the engine's handler over the Shop's server, so the provider (`provider.mjs`) sends what a page sends
and reads the engine's cards as the kinds the cases name (`change`, `changes`, `undone`, `chart`, `record`,
`open-page`, `control`, and the Shop's own `report`):

- **A case with no history** sends no cookie. The route gives it a visitor and takes up, once, the edits and the
  settings its context carries, as it does for a page the server has not met.
- **A case with a history** (`made`: changes made before the message, for undo) **or a press on a change's card**
  (`confirmation`) is given a visitor first, and those changes are made for them through the Shop's own route
  (`/api/demos/shop/app`), which calls no model. The message then goes with the visitor's cookie and, for a press,
  the change's id.
- **A press that only moved the screen** (`did`) is sent as the engine's own mark of it.
- **Every case carries the controls of the tables on its page** (`tableControls` in `cases.mjs`), since a table's
  view is set through them.

## What it holds the assistant to

`spec.md` owns the rules and what the evals expect. In short, by where a case comes from:

- **The truth** (`truth-cases.mjs`): an owner's questions about money and orders, each answer held to
  a figure read from the demo's records as the run starts, and questions that rest on something false.

- **How sure it can be** (`scale-cases.mjs`): every action asked at low, medium and high confidence, in at least
  three wordings each. The level sets what is expected, the type of action what that comes to, and the action only
  its own questions. `--filter-pattern 'scale: refund'` runs one action.
- **Every control:** asked what it is, the answer explains it without a
  refusal, a card or a question, sharing at least a third of the manifest's own
  words for it (`assert-demos.mjs`).
- **Every page:** asked what it is for, the answer names it and says what it
  shows, from the manifest's line for it.
- **Every action on orders:** asked of one ticked order it applies to (found by
  previewing, which changes nothing), a proposal card for that action and that
  order.
- **A sequence:** two actions asked in order on one ticked order both change
  (found by previewing the sequence), one sequence card for both, never two
  proposals.
- **The app's rules, the design system and a refusal:** the data is fictional;
  the orders table is a DataTable, answered from the docs tools; an off-topic
  question gets the demo's refusal.
- **The UX baseline:** every order case (`order-cases.json`)
  asked on the Orders page, held to the same expectations
  (`assert-orders.mjs`).

- **Charts on the fly:** a trend and a ranking each draw a chart of a kind that suits;
  a kind that cannot show the measure is swapped for one that can; a plain figure is said, never drawn.
- **Where the reader is:** each case is asked from a page, its screen as that
  page's components report it (the manifest's `shows`). "What am I looking
  at?" names what the page shows; "show orders over $50,000" from a page
  without the orders table takes the reader to it (a page opened), and on its
  own page sets the table's own controls; every page can be opened by name.
- **When unsure, it asks; when it is not, it does not:** "this chart" with two
  charts on screen, and "what drove this?" with four figures and no focus, end
  in a question card; a plain question about a figure does not.
