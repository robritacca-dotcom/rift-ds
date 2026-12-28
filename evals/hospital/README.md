# Hospital demo assistant eval

The eval for Rift AI in the Hospital demo, through the real route
(`/api/demos/hospital/chat`). Its cases are written by hand in `cases.mjs`,
from the desk: what a nurse or a clerk says, and what must come back, judged
by what was done (the action, the record, whether it waited) and never by the
wording.

## How to run it

```bash
# 1. Start the dev server with the guardrails open.
npm run dev:eval -w website

# 2. From the repo root.
npm run eval:hospital
```

`HOSPITAL_CHAT_URL` points it at another port. Results land in `runs/`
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
