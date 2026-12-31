# Shop assistant eval, from its spec

The cases generated from the Shop's spec,
`website/src/data/demos/specs/shop.json`, asked of Rift AI through the real
route (`/api/merchant-chat`), the way [the Hospital eval](../hospital/README.md)
generates its own.

- **`G` cases** ask each capability's request as written and then changed one
  way at a time, by the checks in `website/src/data/demos/eval-checks.json`.
- **`J` cases** are whole conversations in a Shop of their own, the owner's
  side a script, judged by where the records end.

It runs beside [`eval:demos`](../demos/README.md) and does not replace it:
that one holds Rift AI to the rules of `spec.md` (a true figure, a refusal, a
question asked or not asked), with every case naming its rule. This one holds
every action to the ways a person really asks for it.

`website/src/lib/demos/spec.test.ts` proves every request and every journey
has an answer with no model before one is asked. The Shop's Spec page
(`/demo/how-it-works/spec`) is drawn from the same file.

## How to run it

```bash
# 1. Start the dev server with the guardrails open.
npm run dev:eval -w website

# 2. From the repo root.
npm run eval:shop
```

`MERCHANT_CHAT_URL` points it at another port, and promptfoo's
`--filter-pattern` picks a flow (`"G orders/"`), a check (`" missing:"`) or
the journeys (`"^J "`). Results land in `runs/` (gitignored). Every case runs
once on Haiku, by the owner's budget rule, and makes real API calls, so it is
never part of CI or `verify`.
