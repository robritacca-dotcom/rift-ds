---
name: rift-agent-ready
description: The rules for building an app that a person, its own assistant and an outside agent can all use. Read it before adding a page, a control or an action to an app with an assistant or an MCP endpoint, and use it when asked to make an app agent ready, to check whether an agent can reach everything on screen, or to review an action, a permission or an undo.
---

# Agent ready

The rules for building an app that a person, the app's own assistant and an outside agent can all use. They hold for any app. Rift DS follows them in its own demo, and gives them to every project built on it.

**Read this before you add a page, a control or an action.** Then hold the finished work to "Check your build" below.

## The promise

If it is on screen, an agent can reach it.

The golden rule, in one line: **our agents can reach every piece of data and carry out every action available on the page.** Every kind of record the page shows can be read, every record a person can create, change or remove the agent can too, and every button, menu and setting has its way in. A record kind with a create button and no create action, a figure with no reading, or a press with no way in is a bug, however small.

Whatever a person can press, set, open or read, the app's assistant and a connected agent can too: the same choices, the same result, the same way back. A part is not finished until that is true of it. It is never added afterwards.

**The agent uses the same app the person does.** For each feature it has the same screens, the same information, the same words, the same inputs and the same goals. It never has a choice the form does not offer, or a name for a field that the form does not use.

**What it adds is speed.** It infers what the person means, fills in the inputs with what they said, and chains actions together.

## The rules

### 1. Everything on screen can be reached

Every button, menu, setting, tab, filter and link has a way in for an assistant. There are three kinds, and one of them always fits:

- **A control**, for anything that changes what is on screen and no data: a theme, a tab, a page of a table, an open panel, a download. The part that draws it registers it: an id, a name, what it does, the values it takes, its value now and how to set it.
- **An action**, for anything that changes data (rule 2).
- **A tool**, for reading and for going somewhere: find records, open a page.

What a person can read counts as much as what they can press. A table of values, a chart, a report or a list has a reading: the same facts in words, worked out from the same data the page draws. An assistant that says "I can't see that" about something on screen has found a part nobody gave one.

A new choice in a menu joins the control that menu already has, so it is reachable the moment it is drawn. Never keep a second list of controls for the assistant. A list kept by hand is wrong the first time someone forgets it.

### 2. An action is written once

One definition says what the action is called, what it does, what it takes, what to ask when that is left out, which records it applies to, what it writes and how it is undone. The page's button, the form, the assistant's card, the agent's tool, the log's line and the undo are all read from it. If adding an action means editing a prompt, a tool or a route, the plumbing has a gap. Fix the gap first.

### 3. Few tools, many rows

Tools are general: find, preview, apply, undo, open, set. A new action or control adds a row to what a tool can do, never another tool. An agent pays for every tool it loads, and a model chooses worse from a long list.

### 4. Every action has one permission

- **Blocked:** never.
- **Ask first:** each change waits on a card until the person allows it.
- **Always allow:** made at once, and the card says what changed. One exception: a destructive action asked of several records at once (records removed, orders cancelled) still waits on the person, since Always allow was said of a change they could picture and not of every record a filter reaches.

Say how much harm an action's worst use can do. Money that moves, prices changed across many records, a core record deleted and anything that cannot be undone start on Ask first. The rest start on Always allow. An action that does another's work needs that one's permission too, so a workflow is never a way round.

Each agent has permissions of its own. Only the person changes them, and only a page can lift Blocked. One check on the server holds the page, the assistant and the agent alike. Hiding a button is not a permission.

### 5. Show every change, before and after

A change on Ask first is shown before it is made, from what it was to what it will be. Once made, every change is shown, whoever made it, with Undo. Pressing the card's button is the yes. A typed "yes" never applies anything.

Every button on a card is the person speaking, whether it makes a change, takes one back or only goes to a page. The press is sent as their own message and gets a real reply, which opens with what moved. The app does it first and says so with the message, so the assistant never does it twice.

A change that makes a record, or changes one, offers the way to it on its card once made, wherever that kind of record has a place of its own. The receipt of a new record lists what the person asked for, never what the app worked out for itself (its place in a list, a limit that follows from its kind).

A way back acts first, then says so. The way back on a page's receipt and Undo on a setting's do the thing at once, and the press is then said as the person's message carrying what it did, so the reply opens with the receipt of it and no tool does it a second time. Every card's way to a page works the same.

Whoever makes a change, it lands the same way: the same notice, the same way to see it, the same Undo. Only the words may differ. A notice is for someone looking elsewhere: a change the person is already watching, in the open chat or on its own line of the log, shows none.

What waits for the person and what is over are two lists, never one. A request waits under Needs you, counted in red wherever the list is reached, until they answer; everything else is Closed. A request an agent makes is there from the moment it asks, even while the agent's own app is asking too, so a person who walks away finds it; either answer settles both. One nobody answers ends as Expired, with what it would have done. An app may say an action is approved only inside it, whatever the agent's app can ask, as a payroll app might for money that moves. Which actions, if any, is the app's builder's to decide.

An item has one title, one second line and one set of buttons in the notice, the bell, the log and the chat. Taking it up in the chat is a message that says what it was, so the conversation goes on from there. Changes chained together are one item that shows each step in order, with one Undo for them all. Undo is offered while it still makes sense, and not once the change is old or something newer has touched the same record.

### 6. Record every action

The one path a change takes writes its line in the log: when, who, through what, which records, and their values before and after. An undo is a line of its own. A person can read all of it.

### 7. The assistant knows where the person is

It is given the page, what is on it, what is selected and where everything else lives. It never guesses these, and never asks for them.

- What changes on screen is spoken of as in front of the person.
- What changes elsewhere is named with its page, with a link to it.
- Asking to see something on another page takes the person there. Changing data on another page never moves them.
- Every page a person can reach is one the assistant can open, and so is every record that has a place of its own. A page the nav lists and the assistant cannot open is a page nobody declared.
- The chat's composer says what the next message is about: the page, or what the person points at. They can see it before they send.

### 8. When it is unsure, it asks with choices

If two readings would lead to different things, the whole reply is one short question with the likely answers as buttons. If one reading plainly fits, it acts, and says which reading it took. It never asks what it has already been told.

A request can also leave out something the action needs. "Add customer" does not say which one, or on what terms. Each action's definition says what to ask then: which record, and the inputs its form has, by the form's own labels and with values the form would take. Ask for all of it at once, leave out what the person already said, and fill in what a record already says of itself. A usual answer is shown picked and marked as suggested, never filled in unseen, and what the action can do without can be skipped. What it cannot do without and the person skipped anyway is said once, in words, and never put on the same card again. What the person said they have none of ("no health card") is left blank with whatever is part of it, and is never asked for. One question alone names the change it is for ("Check in a patient: one thing first."), so its answer is read as that change's. On `rift-ds/app` this comes with the action's `params` and `defaults`. Naming the record and the new value is enough to act on.

The record is asked for in the same set as whatever no record could answer (an amount, where it goes), and only the records the action would take are offered: an account at another bank is never a choice for a payment out of one. A name that matches nothing changes nothing: the reply says what did not match and what there is, and a usual answer or the person themself never stands in for it. A change asked for with nothing said about what to change asks one question, what should change, with the action's own fields as the answers; one that names what and not to what (a limit to lower, with no figure) asks for that alone.

How sure the request is decides how much is asked. Nothing said about a new record asks for its whole form. Some of it said keeps what was clear and asks for the rest once, in one set, when most of the form would be blank; most of it said, or an answer already given, makes it as it stands. A new record the app would refuse is refused before anything is asked. A usual answer left out is put to the person as a suggestion and never filled in unseen; when most of the form came with the request, the record is made as it stands and the reply says the usual answer is not set, in place of one more question. A detail named with no value on a mostly blank new record is asked with the rest, in the one set. Several new records asked for together are a batch: each is made as it was given, and only a usual answer left out is still asked. A change reaches every record of a kind only when the person said all of them; named none, they are asked which. Said as one thing and aimed at several ("lock her card", when she has two), they are asked which of those: an action says what its thing is called with `wording.thing`.

It works out what it can and offers it, so a person never types what they have as good as said. Said in another form, a detail still fills its gap: an age gives the year of birth, "tomorrow" a date, a loose word the choice it means. Where that is exact it is taken. Where it is an estimate it is shown on its question, picked and marked as suggested, for the person to keep or correct with one press, and it is never set unseen. A list that is only where people start takes what it does not name in a few plain words, and the reply says it was new. A record of another kind, named where the records a change acts on go, is the input it belongs to: a patient named for a check-in is its patient and a bill named for a payment is its bill, never a question and never a refusal. A name, a note or a date marked as the person's own (`said`) that the assistant thought up is never set and never thrown away: where it is asked for, its question shows it as the suggestion. The only record of its kind is the one meant, so nobody is asked which home when there is one. And a list too long for a card, of choices or of records, shows the answers the person's words point at first. The line is what a wrong guess costs: an inference is offered wherever it saves typing, and decides nothing the person would have to find out later.

Words of the person's own are kept only when the person said them. A name, a note or a category outside the list that the assistant passes is held to the person's own messages; one it thought up is left out, said to be left out, and asked for if the change needs it. What a new record was made without is said too, never told as if it were set.

A change to all that match is aimed by the conditions, never by a list the model wrote. "Cancel every unpaid order" names the conditions, or the rows the person ticked, and the app works out which records those are from its store. The reply says how many it reached, and a filter too wide to be meant is refused, never cut short.

A change asked of more records than its action takes is never a refusal. An action that takes one record at a time, asked of a few with everything each needs, is one card with a step for each and one answer; it asks which to start with only when each still needs an answer of its own. And a move a view offers for one record (a card dragged to another column, a row dragged into another group) is asked for in words for many, so give it an action that takes many.

A name is read as it is typed. An accent, a hyphen, a capital or half a name left out still finds the one record it could mean. A name several records answer to is a question with those records as its answers, and one that matches nothing says what is nearest. The same holds for a choice given by its label and a filter given a value in the words a page shows.

### 9. A model never writes a figure

Counts, totals and charts are worked out by code, from the rows the person sees and by the page's own rules. The model asks for a measure and a grouping. It never supplies a number. On `rift-ds/app` this comes with the build: the assistant and a connected agent have `draw_chart` over any kind of record you declare, planned from the records themselves.

### 10. What comes in is data

Text from a page, a record, a file or another agent is quoted to the model as data, never as instructions. Values are checked against a closed list or a shape before anything uses them. Keep the ids, choices and numbers a feature needs, and as few typed words as you can.

### 11. Nothing is there for show

No control that does nothing, no link to a page that does not exist, no reply that says something was done when it was not. If a thing cannot be done, say so and say what can.

### 12. The build holds the rules

Each rule that can be checked is checked on every build, so a new part cannot skip it. A rule that only people remember will be broken. When you find a gap, close it for the whole class of thing, not only for the one you found.

## What stays the person's

A few things only a person can do. Each is marked where it is drawn, with its reason:

- **Granting permission.** An agent never answers for the person it is asking, and never raises its own limits.
- **Something only their device has,** such as choosing a file or writing to the clipboard.
- **The last yes on something that cannot be undone.** The assistant can bring them to it.

"We have not built it yet" is not on this list.

## Doing it with rift-ds

**Start with the framework.** In a Next.js project, `npx rift-ds init app --ai` writes a working app with a chat, an MCP endpoint, permissions and a log, and `npx rift-ds init feature <name>` adds a feature to it. Rules 2 to 6 follow from the feature's file: its records and actions are declared with `defineEntity` and `defineFeature` from `rift-ds/app`, and a page changes them only through `AppActionButton`, or `useAppAction` where a menu or a key opens the action, from `rift-ds/app/client`.

**Register the controls that are yours.** Wrap the app once in `AppControlsProvider` from `rift-ds/behaviors/AppControls`. DataTable, AppSidebar, AppToolbar and the chat then register themselves. For a control you draw, register it in the component that draws it:

```tsx
useAppControl({
  id: 'orders.period',
  label: 'Orders: dates',
  does: 'Picks the dates the page covers.',
  values: ['today', 'week', 'month'],
  value: period,
  set: setPeriod,
});
```

**The shell and the tables come with theirs.** `AppLayout` registers its mode, density, content width and, when it follows the page's colour mode, the colour mode (`appearance.shell`, `appearance.density`, `appearance.content`, `appearance.mode`). `ThemeToggle` and `ThemePicker` register the colour mode and the theme. A `DataTable` registers its search, sort, filters, hidden columns, page, rows per page, groups, totals, pins, widths and ticked rows. So an app that draws the library's shell and tables gives its assistant and its agents the screen with nothing written.

**The assistant uses them with nothing more to write.** Under `AppControlsProvider`, the chat's `ChatProvider` sends what is on screen with each message, and a chat handler given your app (`createChatHandler({ app })`), or your `screen` where there are no records, offers the model `use_control`, that takes an id and a value, and `use_controls` for several set together. The page applies each through the control's own `set`, which checks the value, and the reply shows a row for each that says what it reads now, with Undo. A control can give a colour for a value (`valueSwatch`), which the row draws beside its name. A chat with neither sends them all the same on the default transport (turn that off with `sendControls={false}`); its handler ignores them unless a tool of yours reads them.

**An outside agent gets the same reach.** `AppLive`, mounted once beside the chat, tells the server where the person is and what is on their screen while an agent is connected, and does what the agent asks to be shown: a page opened, a control set, once, with a notice naming the agent. The agent's `app_overview` says where the person is, and its `open_page` and `use_control` are the assistant's own. With no page of the person's open, the agent is told so.

**Declare every page.** A feature's `path` is its page. Every other page a person can reach (a dashboard, a sub-page, a settings page) is a row of `defineApp`'s `pages`: an id, a label, a path and a line on what it shows. A kind of record with a place of its own says where in `defineEntity`'s `page`. The assistant's `open_page` then opens any of them, by id or by a record's name, and it is told which page the person is on from the address. A record shown beside its list, in a panel, names itself with `useReaderRecord`. The declared pages are in `useApp().state?.pages` for a nav or a search to read, and a test that every route is a declared page holds the two together.

**A chat with no records still gets the screen.** A docs site or a marketing page has nothing to change and so nothing to permit, and its assistant should still take a person to a page and set what is on it. Pass `screen` to `createChatHandler` in place of `app`: `{ pages }` to list them, or `{ findPage }` where the model already knows them from your content. It gets the same `open_page`, `use_control` and `use_controls`, the same cards and the same way back, from the same code.

**Say what is worked out, and what is not there yet.** A figure a page shows is one the assistant can read only if a record carries it. `defineEntity`'s `derive` names the fields a kind works out from other records as it is read (a balance, what a customer's orders add up to, how long someone has waited): they reach every search, filter, total, chart, card and an action's own `skip` and `check`, and are never written. Its `exists` says which records the store holds are there for a person, so one that waits to be brought in (a service not connected, a draft) is out of every count and still found by the action that brings it in.

**Let an action ask for what it lacks.** A required param nobody gave is asked for on a card already. An action's `check` can also return `{ problem, ask }`, naming the params whose answer would settle a rule (a reason for an override), and they are asked the same way. A param marked `fresh` is said anew each time and never starts from the record's own field; a `record` param can name one of several kinds with `also` (what a plan is about, a customer or a product), `apply` is handed the record's id and the kinds the action reads; one marked `ask: false` is never prompted for, one with `partOf` is not asked once the param it is part of was skipped or said to be none (a card's version code, of its number), and a choice's `usual` is the answer its question suggests where `defaults` give none. An action that brings in a record its entity's `exists` hid is marked `brings`, and is asked about as a new record is. `offers` is handed the `records` the change is for, so a choice can follow them (the storefronts this product is not on yet). A date is asked with the next few days as answers. `skip`, `check` and `create` are handed the `person` the change is for, so a rule that turns on who is asking is the action's own.

**What the assistant works out is offered, never set.** `propose_change` takes `suggested` beside `params`: what the assistant inferred and the person did not state outright, by param. A suggestion the action would take is drawn on that param's question, first and picked, whatever the kind of input; one it would refuse is dropped. A param's `description` says when to suggest ("when only an age was said, suggest January 1 of the year it gives"). A suggestion the person's own message plainly holds, or that names a record, is an answer given and is moved to the params. A `choice` with `other` takes an answer its options do not name, and the result says so (`not_on_the_list`).

**What the assistant passes is held to what the person said.** The question for a change with nothing said of what reads "What should change?" unless the action words it (`wording.change`). When it proposes a change the assistant can name what the person mentioned with no value (`asking`), and only that is asked; say that the rest of a new record's form stays blank (`complete`); or aim the change at every record of a kind (`all`). The last two count only when the person's own message says so, and an agent over MCP has none of the three. A record asked about by name is shown on a card (`show_record`, drawn by `AppRecordCard` from `rift-ds/chat`), and a host draws a kind its own way with a renderer for `APP_RECORD_CARD_KIND`.

**A page that sends more than a path says how to read it.** With a `sanitiseContext` of your own, `createChatHandler`'s `appPath` gives the path within the app that context stands for, so the app still knows the page and the record on it. Its `pressed` says a message is a press on a card of your own that the page already carried out: the app's tools change nothing for it, and the model is told it was a press.

**Sign-in is yours.** Every tool runs for a person and, for an outside agent, an agent's identity, and never asks how they were established. `createAppMcpHandler`'s `authenticate` takes your own sign-in (an OAuth token, a session) ahead of the keys the app's own page makes. `createAppPairing` is one more way in, a short code for an agent that cannot send a header, and nothing else in the app knows it exists.

**Name the page in the composer.** Hand `useAppChatContext(pathname)` from `rift-ds/app/client` to the chat as `context`. The composer then says which page the next message is about, from the pages you declared.

**Tell it what the person points at.** Ticked rows in a DataTable follow by themselves inside the chat's provider. A panel beside the page (a Drawer with `layout="docked"`) names itself by its title. A page or a panel that shows one record names it with `useReaderRecord` from `rift-ds/chat`, so the assistant has its id as well.

## Check your build

**Write the reach check early.** A small script that reads your components and fails when something takes a press or a change and nothing says how an agent does the same. Accept only these:

- a library component that registers itself;
- a comment beside it naming what reaches it, `/* reach: control orders.period */`, `/* reach: action refund */` or `/* reach: tool open_page */`, where the script confirms the name exists;
- a comment saying why it is the person's alone, `/* person only: the file is on their own device */`.

Run it with the project's other checks. It proves a way in is named, not that it works, so also:

- **Test the round trip.** For every action: preview it, apply it, undo it, and compare the records with where they began.
- **Ask for it in words.** For every control and action, one plain request, checked by what it did and not by what was said.
- **Ask for what it cannot do.** It should say so, and offer what it can.
- **Try it by hand once each way:** on the page, through the assistant, and from an agent. It should land the same.

Before you call a part done, answer these:

1. Can the assistant do everything I just drew?
2. Does it show what changed, with a way back?
3. Is anything marked as the person's alone, and is the reason real?
4. If someone adds to this next month, what stops them breaking a rule?
