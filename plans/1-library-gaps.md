# Plan 1: the library gaps a full app needs

Status: draft, 2026-12-09. Comes before plan 2 (`2-merchant-sales-app.md`), which needs most of what this one builds.

## Context

Plan 2 turns the Merchant Sales template into a full example app built only from the public package. A tour of a comparable demo (a studio operations app with about 25 screens) showed which patterns a full app uses over and over. This plan checks each one against Rift as it stands and lists what the library is missing.

Rift already covers more than expected. These are **not** gaps and need no work:

| Pattern | Already in Rift |
|---|---|
| A sticky totals row with a calculation picked per column | `DataTable` `totalsRow` and a column's `aggregate` |
| Saved views, grouping with totals, inline cell editing | `DataTable` with `TableToolbar` |
| A table that stacks rows as cards on a phone | `DataTable` `phoneLayout="stack"` |
| Quick filter chips | `FilterBar`, and the chips `TableToolbar` already has |
| A KPI band | `Stat`, with its sparkline slot |
| Calendar, Gantt and day-schedule views | `EventCalendar`, `GanttChart`, `ResourceTimeline` |
| Inbox | `NotificationCenter` |
| Presence ("people viewing") | `AvatarGroup` |
| Workspace or store switcher | `EntitySwitcher` |
| Tabs with counts | `Tabs` |
| Dashboard cards packed into columns | `Widget`'s board |
| Settings as a space of its own | the `settings` block |

Anything tied to one business (a time tracker, an invoice editor, "view as client") stays in the template, following the rule that components stay generic.

## The gaps, in order

### 1. The app shell is site-only (blocks plan 2 entirely)

Merchant Sales still lays out through `TemplateShell`, `TemplateToolbar` and `AppFrame` in `website/src/components/templates/`. None of these is in the package. The published route is `AppLayout`, `AppSidebar` and `AppToolbar`, through the `app-shell` block.

- List what `TemplateShell` does that the published parts cannot: the three layouts, the flush app bar band shared with a docked assistant, the entity switcher slot, and the room a docked chat takes.
- Move each missing piece into `AppLayout`, `AppSidebar` or `src/behaviors/shell.css`, or into the `app-shell` block where it is a composition rather than a component. Fixing the shell, not the template, also fixes the other templates that use it (analytics, roadmap planner, team calendar).
- Phone chrome: `AppFrame`'s iOS top bar, floating bottom nav and drill-down drawer are only a preview dressing today. Decide whether a phone app shell is a block (recommended: it is a composition of `TopAppBar`, `BottomNav`, `Drawer` and `DrillMenu`) or a mode of `AppLayout`.
- Done when: `TemplateShell` is a thin wrapper over published parts, and a consumer can rebuild the Merchant Sales shell from `npx rift-ds init block app-shell`.

### 2. Board: a new component

There is no kanban board in the library; the only "board" match in the code is in a `Tabs` story.

- `Board`: columns of cards, each column with a title, a count, an optional total and a collapse. Cards move between columns and within one.
- The drag follows the gesture rule: nothing renders until release, with an entry in `scripts/gestures.json`. Keyboard moves (pick up, arrow across columns, drop, Escape to cancel) are announced. Classify its keys in the registry. No WAI-ARIA pattern fits exactly, so it is likely `keys: { by: "component" }` with its own stories pressing them.
- Fully controlled data (`columns`, `onCardMove`), with the card's content as a render prop. The library draws the frame, not the card's fields.
- Name `alternatives` against `DataTable` (grouping by status) and `Widget`'s board (tiles of different heights, no columns of state).
- Done when it meets the full new-component checklist, including the focus contract and a size row.

### 3. One collection, several views

The demo's strongest pattern: one filtered dataset shown as a table, a board, a calendar or a gallery, picked from tabs over the page. Rift has every view, but its saved views know only the table.

- Recommended: **a pattern, not a component.** Write a design.md section and a `collection` block (see 5) in which the page owns the view choice, `Tabs` or `SegmentedControl` picks the view, and every view reads the same rows through the published filter model (`useDataTable` and its public filter subpath). Filters, search and the KPI band stay the same when the view changes.
- Extend `TableToolbar`'s saved views to carry the view's kind, so "Overdue as a board" can be saved.
- Check that `Board` and `EventCalendar` can take the toolbar's filter state without going through a `DataTable`.

### 4. Edit in place on a record's properties

A record page's side rail is a list of fields you click to edit. `DescriptionList` only displays. The `settings` block already edits rows in place, but as block code rather than a component.

- Decide: give `DescriptionList` an editable row, or add a new `PropertyList`. Recommended: extend `DescriptionList` (`editable`, `onValueChange` per item) so the read-only and editable forms stay one family.
- Reuse `DataTable`'s editor kinds (`editorKinds.ts`, `CellEditor.tsx`): text, number, money, date, single choice, person. A field then edits the same way in a table cell and in a rail.
- Enter or Save commits, Escape restores, an error stays on the field, and focus returns to the value. Every label is a prop.
- Move the `settings` block onto it, so that block stops carrying its own copy.

### 5. Two page recipes as blocks: collection and record

These are the two page shapes a full app repeats, so they should be blocks the CLI can scaffold, with their rules in design.md.

- **`collection`**: `PageHeader` with its primary action, a `Stat` band, `TableToolbar`, then the views from gap 3, with the totals row and phone stacking on. The existing `dashboard` block is close; reuse its shell.
- **`record`**: `PageHeader` with the identity (mark, name, status, key facts) and **previous and next record** controls; a property rail (gap 4); `Tabs` with counts over the related collections; an Overview of `Widget`s; and an activity `Timeline`.
- Small component change: `PageHeader` needs a place for record navigation (a slot or a `recordNav` prop). Check whether its actions slot already does the job before adding one.
- Both blocks list every page their links reach, as `validate-blocks.mjs` requires.

### 6. Command palette scopes and recents (medium)

`CommandPalette` has groups and filtering only. A full app wants:

- **Scopes**: a chip row (Orders, Customers, Products…) that narrows the groups, keyed from the keyboard.
- **Recents**: a group shown before anything is typed.
- Optionally, actions per result (open, copy link), in the same model as `DataTable`'s row actions.

### 7. Editing the dashboard's cards (low, may defer)

The demo lets you add, remove and reorder Home's cards. `Widget`'s board packs tiles but has no edit mode. Leave this out of plan 2's first cut unless Home needs it. If it does: an edit mode with remove and reorder (gesture rule again), and add from a list the host supplies.

## Order and how to run it

Gap 1 blocks plan 2 entirely and goes first. Gaps 2, 4 and 6 touch separate components and can run in parallel sessions. Gaps 3 and 5 compose the others and come last. Gap 7 waits until plan 2 asks for it.

Each gap is its own change through `send` (or `full-send` for gap 1, which is structural), with release notes in the next npm release. Nothing here changes a published prop's meaning; every addition is optional, so `validate-api-compat.mjs` stays green.

## Not in this plan

- Business-specific pieces (order timeline, refund flow, shopper order page): these are template code in plan 2.
- Figma frames for the new parts: the owner's call, through `new-figma-component` later.
