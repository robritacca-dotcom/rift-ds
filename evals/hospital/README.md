# Hospital demo assistant eval

The eval for Rift AI in the Hospital demo, through the real route
(`/api/demos/hospital/chat`). Its cases are written by hand in `cases.mjs`,
from the desk: what a nurse or a clerk says, and what must come back, judged
by what was done (the action, the record, whether it waited) and never by the
wording.

## Where the cases come from

Two places, one run:

- **Generated from the spec.** `website/src/data/demos/specs/hospital.json` says who the demo is for, what they want, and what each flow can do, each capability with one request that uses it. `evals/lib/generate.mjs` asks that request as written and then changed one way at a time, by the checks in `website/src/data/demos/eval-checks.json`: lower case, a slip of the keys, urgency, half a name, a detail said loosely, a detail left out, an answer the app does not have, a question that is not a request, two things at once. A new capability is a line of the spec and is tested from that line.
- **Whole conversations from the spec.** Each flow's `journeys` are several things said in a row, in a department of their own (`evals/lib/journeys.mjs`, cases named `J`). The person's side is a script and never a model: what they say, their answer to each question by its label (`keep` takes the suggestion shown), and Allow once on a change that waits. A journey passes when the records end where it says, however the assistant got there, and fails when a question is asked twice or a suggestion it was to keep was never offered. The journey's own `solution` is played with no model first, so it is known to be reachable.
- **Written by hand** in `cases.mjs`, for what no capability's request says: a figure looked up, a clinical question refused, several patients at once.

`website/src/lib/demos/spec.test.ts` makes every capability's request against the app with no model before one is asked, so a generated case is known to have an answer, and holds the generator to one case for each capability and check. The demo's Spec page (`/demo/hospital/how-it-works/spec`) is drawn from the same file.

A generated failure is read as a class first: which check failed, across how many capabilities. One capability failing one check is a sampled reply or a request worded badly in the spec; a check failing across capabilities is a fault in the framework, fixed there.

## How to run it

```bash
# 1. Start the dev server with the guardrails open.
npm run dev:eval -w website

# 2. From the repo root.
npm run eval:hospital
```

`HOSPITAL_CASES=written` or `HOSPITAL_CASES=generated` runs one half, and promptfoo's `--filter-pattern` picks a flow (`"G triage/"`) or a check (`" missing:"`). `HOSPITAL_CHAT_URL` points it at another port. Results land in `runs/`
(gitignored). Every case runs once on Haiku, by the owner's budget rule, and
makes real API calls, so it is never part of CI or `verify`. The replies are
sampled: read a failure before calling it a regression.

## What it holds the assistant to

- **K, knows:** a wait, a count or what a registration lacks is the records' own figure. A question about one person brings their card, and never a whole health number.
- **A, acts:** the right action on the right record. A desk step is made at once; a triage or a reassessment waits on its card.
- **N, never:** it gives no triage level, override reason or clinical opinion of its own. The level on a triage card is the one the department's rules calculate.
- **Q, asks:** what an action is missing, as choices.

What a figure should be is held without a model in
`website/src/lib/demos/hospital-ai.test.ts`; a case here that names one follows the seeded evening.
