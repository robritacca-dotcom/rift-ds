# Schedule toolbar

The bar over a schedule: Today, the arrows, the range in view, the view picker and the primary action, folding by its own width.

Generated from the rift-ds registry and prop JSDoc, version 1.48.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: data-display
- Import: `import { ScheduleToolbar } from 'rift-ds';`
- Deep import: `import { ScheduleToolbar } from 'rift-ds/components/ScheduleToolbar/ScheduleToolbar';`
- Rendering: client component (declares 'use client')
- Size: 16.7 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/schedule-toolbar
- Schema: https://rift-ds.com/schema/components/schedule-toolbar.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Table toolbar](https://rift-ds.com/components/table-toolbar.md) instead when the bar sits over a table and holds its search, filters and view settings.
- Use [App toolbar](https://rift-ds.com/components/app-toolbar.md) instead when the bar runs along the top of the whole page, holding the app’s search, icon controls and AI chat.

## ScheduleToolbar props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| title | `ReactNode` | yes |  | The range in view, as the bar's heading: "Dec 6 – 12, 2026". Announced politely when it changes. Replaces the native `title` attribute. |
| foldedTitle | `ReactNode` | no |  | The title the folded bar shows instead, shorter (the month alone: "December"). Defaults to `title`. |
| titleAs | `"h1" \| "h2" \| "h3"` | no | `'h2'` | The heading level the title takes. |
| onToday | `() => void` | yes |  | Goes to today. |
| onStep | `(direction: 1 \| -1) => void` | yes |  | Steps the range back (-1) or forward (1). |
| todayLabel | `string` | no | `'Today'` | Today's label, and the folded icon's name and tooltip. |
| previousLabel | `string` | no | `'Previous'` | The back arrow's name, saying what it steps by ("Previous week"). |
| nextLabel | `string` | no | `'Next'` | The forward arrow's name, saying what it steps by ("Next week"). |
| views | `ScheduleToolbarView[]` | no | `[]` | The views the picker offers. With none, the bar draws no picker. |
| view | `string` | no |  | The view in force (controlled). |
| defaultView | `string` | no |  | The view first in force when uncontrolled. Defaults to the first of `views`. |
| onViewChange | `((view: string) => void)` | no |  | Called with the view's value when the reader picks one. |
| viewLabel | `string` | no | `'View'` | The picker's accessible name. |
| viewMenuLabel | `((label: string) => string)` | no | `` (label) => `View: ${label}` `` | The folded picker's name, from the current view's label. Defaults to "View: Week". |
| primaryAction | `ScheduleToolbarAction` | no |  | The primary action, at the bar's end: labelled at full width, its icon alone when folded. |
| actions | `ReactNode` | no |  | Any other controls at the bar's end, before the primary action. Give them the bar's size. |
| sidebarOpen | `boolean` | no | `false` | Whether the sidebar the toggle shows and hides is showing. With `onSidebarOpenChange`, the bar draws the toggle. |
| onSidebarOpenChange | `((open: boolean) => void)` | no |  | Called when the reader shows or hides the sidebar. |
| sidebarLabel | `string` | no | `'Sidebar'` | The sidebar toggle's name and tooltip. |
| onTitlePress | `(() => void)` | no |  | Makes the folded title a button, for a month to pick a day from (the host shows and hides it). |
| titleExpanded | `boolean` | no | `false` | Whether what the title button opens is showing. |
| titlePressLabel | `string` | no | `'Pick a day'` | What the title button does, after the title in its name ("December, Pick a day"). |
| shortcutScope | `RefObject<HTMLElement \| null>` | no |  | Where the bar's keys listen: T goes to today, J or N steps forward and K or P back, while focus is inside this element (the schedule the bar drives). Without it the bar binds no keys. |
| shortcutGroup | `string` | no | `'Calendar'` | The group the keys are listed under in the shortcut help. |
| size | `"default" \| "compact"` | no | `'default'` | The size of every control in the bar, as TableToolbar's. |
| fold | `ScheduleToolbarFold` | no | `undefined` | Holds the bar at one step rather than measuring (a story, a bar whose room is known). Unset, the bar measures its width. |
| onFoldChange | `((fold: ScheduleToolbarFold) => void)` | no |  | Called when the bar folds or unfolds a step, so a host can follow it (draw a month picker only when folded). |

## Keyboard

T goes to today, and J or N steps forward and K or P back, while focus is inside the schedule the bar drives. The component's own stories test these keys.

## Types

### ScheduleToolbarAction

The bar's primary action: TableToolbar's action, less the id and menu a single action does not need.

```ts
interface ScheduleToolbarAction {
  /** What the action does: the button's label, and its name and tooltip when the bar folds it to an icon. */
  label: string;
  /** Material Symbol name (string) or custom element, beside the label and alone when folded. Defaults to `add`. */
  icon?: React.ReactNode;
  /** Runs the action. */
  onSelect: () => void;
  /** Whether the action is unavailable. */
  disabled?: boolean;
}
```

### ScheduleToolbarFold

How much room the bar has: the full row, the views as a dropdown, or the folded phone bar.

```ts
type ScheduleToolbarFold = 'full' | 'select' | 'folded';
```

### ScheduleToolbarView

One view the bar offers: Day, Week, Month.

```ts
interface ScheduleToolbarView {
  /** The view's value, handed to `onViewChange`. */
  value: string;
  /** Its name in the picker. */
  label: string;
}
```

Types from other packages: `HTMLElement` (typescript), `ReactNode` (react), `RefObject` (react).
