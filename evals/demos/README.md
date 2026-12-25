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
- **The UX baseline:** every merchant eval case (`../merchant-chat/cases.json`)
  run as Rift AI on the Orders page, held to the same expectations
  (`../merchant-chat/assert-merchant.mjs`).

- **Charts on the fly:** a trend and a ranking each draw a chart of a kind that suits;
  a kind that cannot show the measure is swapped for one that can; a plain figure is said, never drawn.
- **Where the reader is:** each case is asked from a page, its screen as that
  page's components report it (the manifest's `shows`). "What am I looking
  at?" names what the page shows; "show orders over $50,000" from a page
  without the orders table takes the reader to it (a table card pointing at its
  page), and on its own page changes it in place; a change proposed off the
  table's page links there; every page can be opened by name.
- **When unsure, it asks; when it is not, it does not:** "this chart" with two
  charts on screen, and "what drove this?" with four figures and no focus, end
  in a question card; a plain question about a figure does not.
