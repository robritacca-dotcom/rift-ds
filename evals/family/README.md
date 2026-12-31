# Family demo assistant eval

The eval for Rift AI in the Family demo, through the real route
(`/api/demos/family/chat`). It has no case written by hand: every one is
generated from the demo's spec, `website/src/data/demos/specs/family.json`,
the way [the Hospital eval](../hospital/README.md) generates its own.

- **`G` cases** ask each capability's request as written and then changed one
  way at a time, by the checks in `website/src/data/demos/eval-checks.json`.
- **`J` cases** are whole conversations in a household of their own, the
  parent's side a script, judged by where the records end: a balance to the
  cent, a card unlocked, a bill active again.

`website/src/lib/demos/spec.test.ts` proves every request and every journey
has an answer with no model before one is asked. The demo's Spec page
(`/demo/family/how-it-works/spec`) is drawn from the same file.

## How to run it

```bash
# 1. Start the dev server with the guardrails open.
npm run dev:eval -w website

# 2. From the repo root.
npm run eval:family
```

`FAMILY_CHAT_URL` points it at another port, and promptfoo's
`--filter-pattern` picks a flow (`"G money/"`), a check (`" missing:"`) or the
journeys (`"^J "`). Results land in `runs/` (gitignored). Every case runs once
on Haiku, by the owner's budget rule, and makes real API calls, so it is never
part of CI or `verify`. The replies are sampled: read a failure as a class
first (which check, across how many capabilities) before calling it a
regression.
