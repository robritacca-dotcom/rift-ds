# Gaps found building the family demo

A second demo beside the Rift demo: a household's money across every bank, with the parents' controls over the children's accounts. Each gap is something the Rift recipe (`new-demo`, `new-demo-page`, `new-demo-action`) did not carry, found while building. Newest last. A gap is closed in the engine or the library, never worked around in the demo.

Branch `feat/family-demo`, started 2026-12-26 from `origin/main` at `3d4757be9`.

## Open

### 1. The engine serves one demo

**Found:** before the first row. **Size:** large; it decides how everything else is built.

`new-demo` says a demo is a registry row, a catalogue row, an app row and pages. The two seams are there (`CATALOGUES` in `website/src/lib/demos/catalogues.ts`, `APPS` in `website/src/lib/demos/apps.ts`), but everything behind them was cut to the Rift demo when Fernwork Studio was removed (`09e597e7a`, 182 files, about 12,700 lines out). What a second demo has to bring back or write:

- **The chat route** (`website/src/app/api/merchant-chat/route.ts`) lost 583 lines of serving a demo by name, and its context (`website/src/lib/merchant-chat-context.ts`) 110. Both now name the Rift demo's tables, tools and reports directly. The skill says so itself: "where one of them names its tables or actions, a second demo's app row is where that moves to first."
- **The store.** Closed 2026-12-28: `DemoAppStore` and its one implementation are gone. A demo keeps its records through `rift-ds/app` (`website/src/lib/demos/app-store.ts`), as the Shop, Family and Hospital do, and `website/src/lib/demos/apps.ts` holds only the Shop's reads.
- **The tables.** `website/src/lib/demos/tables.ts` and `website/src/lib/model-tables.ts` list the Rift demo's tables; `ModelTableId` is a closed union of them.
- **The frame.** `RiftDemoProviders` and `RiftDemoFrame` (`website/src/components/demos/RiftDemo.tsx`) are the Rift demo's own: its place, its reports, its storefronts and its order edits are in the frame. Studio's frame was a second file of 2,100 lines. Nothing shared draws "a demo's shell from its registry row".
- **The record pages.** `RECORDS` in `RiftRecords.tsx`, `rift-catalogue.ts` and `rift-record-actions.ts` hold the Rift demo's kinds in closed tables (`CATALOGUE_KINDS`, `FEATURE_OF`), so a new demo's kinds cannot be rows there.
- **The checks.** `validate-demo-reach.mjs`, `validate-template-density.mjs`, `validate-chat-starters.mjs`, the evals and `smoke-assistants.mjs` each lost their second-demo half.
- **Its assistant's name** is the literal type `"Rift AI"` on `DemoApp`.

**Decided 2026-12-26:** the demo lives on its own, on `rift-ds/app`, so more than one demo can run at once and one can be deleted or folded into another later. The Rift engine's seams stay as they are. What the Rift demo has that the framework does not (Describe, charts drawn in chat, the shared `demo_*` MCP tools; `use_control` came to the framework 2026-12-26) is each a gap below when the family app needs it.

### 2. The master plan freezes this

`plans/master-plan.md`: "Frozen until the post: new pages, actions and tables on the demo, new framework pieces and library gaps." A second demo is all of those. The owner asked for it on 2026-12-26, which lifts the freeze for this branch; the plan needs a line saying so, and where this sits against steps 6 and 8 (the live test and the post).

### 3. The recipes still describe two demos in places

`new-demo`'s check ends "two people on two different demos at once never see each other's changes", and `website/src/lib/demos/apps.test.ts` is said to fail "a registry row without its catalogue and app row", but nothing tests a second row since Studio's tests went. `CLAUDE.md` and `agent-ready.md` on `origin/main` are current; the local `main` checkout was 74 commits behind and still described Studio.

### 4. Invented banks: three marks

`website/src/components/templates/InstitutionMarks/InstitutionMarks.tsx` has three invented institutions (`regal`, `albion`, `wealthclear`). A household that banks in four or five places needs more, and a credit union and a card issuer among them.

### 5. A demo on `rift-ds/app` has nowhere to keep a visitor's records (closed in the framework 2026-12-28: `createOverlayData`, which this demo now uses)

`createMemoryData` and `createMemoryStore` are one household for everyone on a server and are lost on a restart. Fine on a laptop; wrong on the live site, where the Rift demo gives each visitor a store (Upstash, a day). It read: Until there is a per-visitor data adapter the family demo is off in production, and its routes are not yet on /privacy. Now each visitor has a household of their own, the demo is on with the demos' own switch (`FAMILY_DEMO=off` turns it off by itself), and its five routes (`/api/demos/family/app`, `/chat`, `/mcp`, `/code`, `/table-command`) have their section on /privacy.

### 6. A change to two records of one kind is shown as a sum (closed, see below)

Moving $75 between two accounts draws "Accounts 2, Balance $3,601.95 → $3,601.95": `editFacts` in `src/app/define.ts` adds money across the records an action touches, so a move reads as nothing changing, and Rift AI itself warned the reader the card looked wrong. A change that edits a few records of one kind differently needs a line for each, named: "Family Account $3,110.75 → $3,035.75", "Mia’s Youth Savings $491.20 → $566.20". `changeFacts` is handed ids and no names, so it needs the records.

### 7. An action cannot ask which record it acts on

Mercury's Send asks for the source account. `AppActionButton` and `ActionForm` take the record ids up front, so the home page's Send, Transfer and Wire are fixed to the Family Account. A `single` action opened with no record should offer the records it does not skip.

### 8. A person is told of a change they are watching

With the chat open and the card saying "card locked", a toast says it again (`AppLive`). `agent-ready.md` rule 5: a change the person is already watching shows none.

### 9. The blocks' Connect an agent names one address (closed, see below)

`ConnectAgent.tsx` holds `MCP_PATH = '/api/mcp'`, so an app mounted anywhere else (this one, at `/api/demos/family/mcp`) prints a command for the wrong endpoint. `connectApp` takes its address; the block should take the MCP route's the same way.

### 10. The shell's bar cannot leave search out

`TemplateToolbar`'s `onSearch` defaults to the site's command palette, so the family app's bar offers "Search or ask anything" over the Rift site, not over the family's records. The framework has no search of its own records for a bar to open.

### 11. The demo's look belongs to the Rift demo's engine (the Appearance pages are shared now)

The Appearance pages are one shared component (`components/demos/AppearanceSettings.tsx`) that each demo draws under its own header, so the Family demo has Theme, Background, Mode and Layout, with Reset demo and the bar's MCP button beside them. What follows is what still reads the Rift demo's own context.

The Dashboard's composer over the prism (`HomeAssistant`), the figure cards (`PageFigures`, `StatBand`), a table with its toolbar and Describe (`DemoTableView`) and the docked record panel with its trail (`recordPanel.tsx`, `RiftRecords.tsx`) each read the Rift demo's own context, tables or record kinds. A second app that should look the same cannot mount them, and has to rebuild each from the library's parts. Each needs a half that takes its data as props.

### 12. One person signs in

The family has four members and a rule for what each sees (`accessOf`), and the server already reads through it, but there is no way to be Kurt or Mia: `person` is Vanessa. A "Viewing as" in the profile menu, kept in a cookie, is what would show a partner's view and a child's.

Since 2026-12-28 the actions themselves follow who is asking (see "The strict mock evaluation" below), so the rules are in place for the day a second person signs in. What is still open is the page: it signs Vanessa in, so its own words ("Joint with Kurt" and "Kurt can see it" in the Connect dialog, "(you)" beside Vanessa) are written for her.

### 13. No avatar fits the rail's icon seat

A person in the rail (the family's members, each a filter of Accounts) should wear their initials, as people do everywhere else. Avatar's smallest size is 32px and the seat is an icon's, so an Avatar passed as a row's `icon` sits high and crowds its label. The rail offers `pixelAvatar`, a generated mark, which is what the rows wear for now. Either Avatar gains an icon-seat size or `AppSidebarItem` gains `avatar`, drawn in the seat.

### 14. An action cannot be run from a menu

`AppActionButton` is the only way a page opens an action's form, and it is a button with its own dialog. A table's row menu, a toolbar's primary action and the last step of a dialog take a function, so the family app calls the connection itself (`components/demos/family/act.ts`: preview, then confirm) and draws its own Rename dialog. The framework needs the same thing as a hook, `useAppAction(id)`, that opens the action's form or makes the change when it takes nothing more.

### 15. An action cannot take a record away (closed with 24, see below)

`RecordChange` has `remove`, and undo uses it, but an action can only `apply` or `create`. So an account can be connected and not disconnected, and merging two that are one account (the ledger's `mergeAccounts`) has no action to be. Both were asked for.

### 16. The reach check knew one demo's actions

`scripts/validate-demo-reach.mjs` reads every file under `components/demos`, and looked actions up only in the Shop's catalogue, so `/* reach: action connect-account */` was "an action that does not exist". Closed for now in the script: it also reads `lib/demos/*/features.ts` for `entity.action({ id })`. The other checks that read the demos from the registry (density, starters, the evals, the smoke) still see only the Shop.

### 17. Real banks' marks are in a tracked folder

The owner asked for real Canadian bank logos (2026-12-26). `components/demos/family/banks/` holds ten, copied from the local-only set whose own note says not to publish them: each is its bank's trademark, taken from the bank's favicon. They name where an invented account is held, which is how any aggregator shows a bank, but the repository is public and the demo may go live, so this is a decision to make before it ships: keep them, or go back to invented banks (`InstitutionMarks`, three today).

### 18. A report is a page, not a thing the assistant can build (partly closed 2026-12-26)

Since 2026-12-26 the family can make and delete a report of their own (`create-report`, `delete-report`, the saved-reports records), by a button or through Rift AI. What is left: the five the app comes with are still pages, and a made report's settings cannot be changed after it is made.

As first written:

The Shop's reports are settings a person, Rift AI and an agent can each make and save (`report.open`, `build_report`). The family's five reports (year over year, month to month, investments, mortgage, car loan) are pages that read the app's records; Rift AI can answer from the same records and open a report's page, but cannot build one, change its dates or save it. The framework has no notion of a report.

### 19. History before the ledger is monthly totals

Transactions run from September 1, 2026. The two years the reports cover are month rows (`MONTHS`, `MONTH_SPENDING`) generated from the autumn's averages with a season, a few one-off months and the childcare that ended in September, then walked back from today's balances so they end where the ledger stands. They add up to each other and to today; they are not two years of transactions, so a question about one purchase in 2025 has no answer.

### 20. A wide table at a narrow page

At the contained width with the side panel open, a DataTable with a long last column (Expenses' Worth a look, with its reason under it) runs past the page's edge instead of wrapping or stacking. Fixed widths on the other columns got Accounts and Reports to fit; the bills table still clips.

### 21. A chart cannot mark a point

The mortgage's charts had to show where today is. No chart takes a marked point or a reference line, so the page splits each series in two (paid, still to come) and fades the second. It reads, but it doubles the legend, and a line chart draws two lines that meet. **Fix:** a `markers` prop on the cartesian charts (a value on the category axis, a label), drawn once by the chart.

### 22. A record with no page has no address of its own

A transaction, a bill and a mortgage payment open beside their list and have no full page, so the panel's address is the list with `?open=<id>` (`components/demos/family/beside.tsx`). The record panel hook only opens a record on a press; arriving at that address from outside shows the list with the panel shut. **Fix:** `useRecordPanel` reads the address it is given on arrival, so a link to a panel opens it.

### 23. The Accounts row grip has no gesture entry

Accounts rows can now be dragged by their grip. Every drag grip on the site is meant to have a row in `scripts/gestures.json`, but that check runs against the production build, where the demos' routes answer only with `DEMOS_ENABLED` set (gap 5 itself is closed), so an entry may fail there. **Fix:** add the entry once the check's build has the demos on.

### 24. An action cannot remove a record (closed, see below)

Opening an account, a card and a holding are all actions; closing an account or deleting a saved report is not possible, because an action can create and edit a record and never remove one. A report the family builds would have no way out, so the report builder is not built. **Fix:** a `remove` on an action, undone by putting the record back, as an undo of a create already does in reverse.

### 25. A row's menu cannot run an action that asks for something

Pay now, Change category and Limits need a form, so they sit in the record's panel and on its page; a table row's menu only holds what needs no input. **Fix:** the same as gap 14: a menu item that opens the action's own dialog.

### 26. An action's check cannot read another record (closed, see below)

A limit on what an account sends in a day would need the day's transactions, and a check sees only the record it acts on and the params. So the account limit is per payment, which a check can hold. **Fix:** give `check` the same `all()` that `also` has.

### 27. Checked against a real bank's demo: what is still missing

Measured against a business bank's public demo (2026-12-26). Scheduled transfers and documents were built the same day. Still open: **a wire's recipient** is a typed name, where an e-Transfer goes to a saved recipient. **A scheduled transfer never runs**: the demo's clock holds at its own day, so a schedule's next date is shown and never reached. **A statement downloads as a spreadsheet of its transactions**, not a PDF. **A credit card's due date** is a rule (the 24th), not a field of the card.

### 28. Still open in the library, by size

Real gaps the demo composed around and that are not yet closed: **no toast for a change the person is watching in chat** (8); **a shell bar without the site's search** (10); The new framework props below are not yet in `/docs/agents`, and the size budget has not been re-measured.

### 29. What the AI evals left open

`website/src/lib/demos/family-ai.test.ts` runs the assistant's and the agent's own tools with no model, so it holds everything after the choice of call and nothing about the choice. Whether Haiku picks the right call from a parent's words is a live run, not yet made. A bound on an amount is still written bare by the framework ("Amount must be at most 3110.75."). A transaction filed under another category moves its month's spending, and does not move the month's `spending` total, which is a seeded figure.

### 30. Growth by person is an estimate, by the owner's call

The Dashboard's growth chart draws a line a member from today's shares of the family's cash and investments, applied to each month's household total (`memberGrowth` in `components/demos/family/figures.ts`), since the ledger holds no balance by account for a past month. The owner chose to keep it (2026-12-26), then had the note under the chart taken out, so nothing on the page says it is an estimate. Real lines would need month-end balances by account in the ledger.

### 31. Left open by the strict mock evaluation (2026-12-28)

- A bill cannot be scheduled, and "the same again next month" for a one-off payment has no action: a dated transfer goes to an account or a recipient, never to a biller.
- A connected account at another bank is still read-only, by the owner's call of 2026-12-26: money is not pulled in from it. The refusal now says the way that works (send it from that bank to a Rift account's direct deposit details). The ledger's `RAILS` still lists a bank transfer "to and from" a connected account, which nothing uses.
- A scheduled transfer keeps the names of its two ends, as a transaction and a bill keep their account's name: renaming an account does not rename them.
- Nothing runs a schedule: the demo's day stands still, so a transfer dated "Once" for next Friday is a row that waits.
- `reorder-account` is open to anyone who sees the account, a child included: it moves a row in the family's one list.
- Whether cancel-bill and its like should start on Ask first (F23) is the owner's to decide; nothing changed.
- In the framework, noted and not worked around: a `check` that returns `ask` for an optional param is never reached when the action makes a record, because the question card asks every unsaid optional param first (schedule-transfer's "To account" and "To recipient" are both asked, with Name); and an amount's own bound (`max`, the source account's balance) is checked before the action's `check`, so paying more than a loan owes from an account that holds less reads "Amount must be at most" the balance, not what the loan owes.

## Removing this demo

It stands alone. Delete `website/src/app/demo/family/`, `website/src/app/api/demos/family/`, `website/src/components/demos/family/`, `website/src/lib/demos/family/`, `website/src/lib/demos/family-ledger.test.ts` and `website/src/data/family-ledger.ts`; take its row out of `website/src/lib/model-limits.test.ts`; take the Family row out of `website/src/components/demos/demoSwitcher.ts` (with one row left, drop the switcher from `RiftDemo.tsx`); and rebuild the generated files. Nothing else names it.

## Closed

### An outside agent could not reach the person's page, and a refused control read as set (closed 2026-12-26)

Found by a mock dogfood of a fresh app built from the packed package. Over MCP an agent had every record and action but no way to open a page or set a control. Closed in the framework: the agent's `open_page` and `use_control`, with `AppLive` reporting the screen while an agent is connected and doing what is asked once, with a notice. The same round found `use_control` telling the assistant a control was set when the page had refused the value; the control's accepted values now travel with it and the server refuses a bad one in words. Also noted, not changed: an entity field's format is `money` while an action's param kind is `amount`, which a builder trips on once.

### The framework's assistant could not open most pages, set a control or name the page (closed 2026-12-26)

Found by the owner on the live Family demo: Rift AI there could open only the four features with a path, could not set anything on screen, had no context note in its composer, and could not make a report. The Shop's assistant does all of it from tools written in its own route, which never reached `rift-ds/app`. Closed in the framework: `defineApp`'s `pages` and `defineEntity`'s `page` (open_page opens any of them, by id or by a record's name), `use_control` over whatever `AppControlsProvider` holds, sent by `ChatProvider` with each message, `useAppChatContext` for the composer, and firmer rules against saying a change was made without the tool. Family declares its pages and gains `create-report` and `delete-report`. Still owed to the framework, listed in `website/src/data/demos/assistant-parity.json`: charts, a sequence of changes on one card, undo in words, a whole table view in one call, and moving the Shop itself onto the framework.

### An agent could only connect with a key in a header (closed 2026-12-26)

The app's own MCP route wants a bearer key, which Claude Code can send and the Claude app's connectors cannot, so the owner's own agent could not join. The Family demo is now joined by a short code through the site's shared demo tools, as the Shop is (`lib/demos/family/bridge.ts`): the code names the visitor's household, each agent is connected in the app under its name, and every call is the app's own agent tool. `demo_show`, grouped figures, charts and an agent opening a household by itself are not offered. The key route stays for Claude Code. The framework itself still has only the key: a code or OAuth for `rift-ds/app` is open.

### A demo on `rift-ds/app` had nowhere to keep a visitor's records (gap 5, closed for this demo 2026-12-26)

Each visitor has a household of their own: a random id in a cookie (`lib/demos/family/visitor.ts`), their changes kept as an overlay on the seed and the app's memory kept beside it, in Redis, for a day after its last use (`lib/demos/family/store.ts`). The app route sits behind the demos' guardrails and switch. It is the demo's own code, not the library's: `rift-ds/app` still ships only a memory data adapter, and its Redis store has no expiry. Its section is on /privacy.

### A chart could not mark a point (gap 21, closed 2026-12-26, in the library)

`markers` on LineChart, AreaChart, BarChart, StackedBarChart and ComboChart (`src/components/Chart/markers.tsx`): a dashed line at a category with a label over it. The mortgage's chart is two series and a Today marker, where it was four series with two of them faded. Stories `WithMarker` on LineChart and StackedBarChart.

### No avatar fit the rail's icon seat (gap 13, closed 2026-12-26, in the library)

`AppSidebarItem` takes `avatar`: a person drawn in the icon seat, held to the glyph's own box at either size and clipped round. The family's members use it, each with a colour of their own. Story `WithPeople` holds the box to a glyph's.

### An action could not be run from a menu (gaps 14 and 25, closed 2026-12-26, in the library)

`useAppAction(id)` in `src/app/useAppAction.tsx` is the action's form, preview and change with no button of its own: `run({ records, startWith })` opens it and `dialog` is rendered once. `AppActionButton` is a button over it. The family's row menus use it (Rename and Limits on Accounts, Pay now on Bills, Change on Scheduled, Change category on Transactions), and the hand-written Rename dialog is gone. Found on the way: **a field that picks a record listed ids** wherever the record's name is worked out and not a `name` field (a bill, by its payee); a page's records now carry the name the app gives each.


### Found by the AI evals and closed (2026-12-26)

In the library: **a name typed with a plain apostrophe found nothing** ("Mia's Youth Savings" against "Mia’s"), in an action's records, a record param and every find; `plainWords` in `src/app/define.ts` now compares names as people type them. **Money moved between two records read as an unchanged sum** (gap 6): up to four records that each move differently get a line each, by name. **A check could not read another record** (gap 26): `check` is handed `all`. **An action could not remove a record** (gaps 15 and 24): `remove: true` on an action, and `{ remove: true }` among its `also` changes; Undo puts them back. The family's Close account is the first to use it. **The Connect an agent block named one address** (gap 9): `mcpPath` on `ConnectAgent` and `usePermissionsPage`. `undoFor` has its test. All five are held in `src/app/app.test.ts`.

In the demo: **a child could see every account opened or connected since the seed** (the fallback gave anyone not an owner a view); access now follows the household's rule for every account. **A child read her parents' pay and the household's books**; she now reads her own accounts and what belongs to them. **Unreachable from a chat**: a credit card's due date and least payment, the mortgage's renewal, a Rift account's deposit details, a parent's next payday, and who an account's admins and viewers are; each is a field now, read by the page too. **The month's spending by category did not follow a transaction filed elsewhere**; the months the transactions cover are worked out from them. **A transfer could only be scheduled from three seeded accounts**; any Rift chequing or savings account the person controls can be its source. Refusals write money as money.


### An action could not ask which record (gap 7, closed 2026-12-26, in the library)

`AppActionButton` takes `recordChoice`, a first field that picks the record the action acts on (the account money leaves), and `startWith`, values the form opens with.

### Undo had no age (closed 2026-12-26, in the library)

The owner's settled rule is that Undo is offered for a day. `rift-ds/app` offered it for as long as nothing newer touched the record, so a log seeded with months of history showed Undo on every line. `createAppServer` now takes `undoFor`, in milliseconds: past it a line stays in the log, is not `undoable`, and `undo` refuses it. Left out, nothing changes. It is a new option of a published subpath, so it ships with the next minor, and it has no test of its own in `src/app/app.test.ts` yet.

### The chat, every action run through it (2026-12-27)

Each of the 31 actions was asked for in the chat in clear and in vague words, with questions, charts, navigation, undo and several changes at once beside them. What fell short was in the framework, and is fixed there: a wire asked for with no account named failed inside the tool (a bound worked out from a record that was not there yet); a vague request asked only for the account and never the amount or where it goes; the accounts offered included ones the action cannot use; a name that matched nobody was replaced by the person asking; and a card read "Family Account moved". An action can now word its own card (`wording`). Still open: asked to lower a limit for a child with two cards, it picks one and asks only for the figures.

### The strict mock evaluation (F13 to F26, closed 2026-12-28, in this demo)

A strict run of personas over the chat found figures that disagreed and rules that assumed one person. Each is held, with no model, by a test in `website/src/lib/demos/family-ai.test.ts` under "holds".

- [x] Who is asking (F26): a child cannot open or connect an account, save a recipient, change, pause, resume or cancel a scheduled transfer, or change someone else's avatar, and each refusal says what they can do. A parent's new or connected account is that parent's. Access follows the asker: an owner is made a viewer but never taken off, and the last admin cannot step back. Buying into and selling from the Rift Invest TFSA is its owner's.
- [x] One net worth (F13): the month still running is worked out as it is read, from the accounts, the transactions and the home. An account's facts, a member's next payday, a month's spending and whose account a transaction is on are the kinds' own `derive` now, and the server's hand-written filter on writes is gone: it only decides who sees what.
- [x] A cancelled bill is not paid and can be resumed (F18, `resume-bill`, on the bill's row and its panel); a card or a loan is not paid more than it owes (F21); a second recipient, report, account or connection of the same name is refused, naming the one there is (F22).
- [x] Paying the mortgage's or the car loan's bill makes that loan's next payment, and a lump sum goes on its last payment made: a loan's schedule from the ledger's first day is worked out as it is read, so the account, what is owed after the last payment, the payments to come and the day it ends move together (F17).
- [x] A scheduled transfer's next date, source, destination and name can be changed; a new one never starts today or leaves the Family Account unasked; it can be sent once on a date, and to a saved recipient (F15, F16).
- [x] Card limits are bounded by whose card it is, so an adult's card can be set; access is given to and taken from the people named and nobody else (F19, F20).
- [x] The refusal to move money out of a connected account says what does work (F14); a month carries a real date, so net worth groups and charts over time (F24); a transaction says whose account it is on (F25).
