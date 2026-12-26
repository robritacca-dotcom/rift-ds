# rift-ds component catalog

Generated from the component registry at version 1.67.0. One entry per public component; each Contract link is the component's full prop table as markdown. A component marked deprecated still works in existing code; its Deprecated line names what to use instead.

## Actions (11)

Buttons, button groups, and toggles for triggering actions and switching modes.

### Action bar

A bar docked to the bottom of a long list or form, with a summary line and the primary actions over a progressive blur.

- Import: `import { ActionBar } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/action-bar.md

### Button

Primary, secondary and tertiary emphasis, each in a default, neutral or destructive tone, with icons, loading, and default and compact sizes.

- Import: `import { Button } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/button.md

### Button group

Horizontal and vertical button group layouts for related actions and navigation patterns.

- Import: `import { ButtonGroup } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/button-group.md

### Command palette trigger

The entry point to a command palette: a button dressed as a search field, with the shortcut's keycaps, at the row-control height.

- Import: `import { CommandPaletteTrigger } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/command-palette-trigger.md

### Copy button

A button that puts a value on the clipboard and confirms it, with text or as an icon alone.

- Import: `import { CopyButton } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/copy-button.md

### Icon button

Icon-only button in primary, secondary and tertiary emphasis and a default, neutral or destructive tone, in default and compact sizes.

- Import: `import { IconButton } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/icon-button.md

### Segmented control

Pill-style toggle between related views with keyboard navigation and icon support.

- Import: `import { SegmentedControl } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/segmented-control.md

### Split button

Primary action with an attached menu of alternatives, composing Button and DropdownMenu in one pill, in primary or secondary emphasis and any tone.

- Import: `import { SplitButton } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/split-button.md

### Theme picker

A circular trigger wearing the active theme's swatch, opening a menu of every theme on offer with its colour, corner and faces.

- Import: `import { ThemePicker } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/theme-picker.md

### Theme toggle

The colour-mode control: System, Light and Dark over a stored setting, with the script that applies it before first paint.

- Import: `import { ThemeToggle } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/theme-toggle.md

### Toggle group

A set of two-state buttons that can be toggled on or off, supporting text and icon items.

- Import: `import { ToggleGroup } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/toggle-group.md

## AI (36)

Chat, agent, and model surfaces for building AI products, from the composer to the reasoning trace and the diff an agent proposes.

### Action card

A change an assistant proposes and the reader confirms, then the record of what happened, with Undo while it can be reversed.

- Import: `import { ActionCard } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/action-card.md

### Action readout

What a confirmed change did: a title over a list of facts, worked out from the records as they were just before it.

- Import: `import { ActionReadout } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/action-readout.md

### Agent plan

A collapsible checklist of an agent's task, with live step states and a progress readout.

- Import: `import { AgentPlan } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/agent-plan.md

### Agent rail

The companion rail of an agent product: the agent's portrait over tabbed panes for activity, approvals, automations, and personalization.

- Import: `import { AgentRail } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/agent-rail.md

### Agent status

What an agent is doing right now, as a dot matrix and status line, a floating pill, a square mark for icon slots, or a ring around any element.

- Import: `import { AgentStatus } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/agent-status.md

### AI button

The AI entry point: a turning gradient ring that reports the agent's status, with a hover-summoned summary and a panel for what the agent asks of you.

- Import: `import { AiButton } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/ai-button.md

### Artifact card

The tile a chat leaves in the thread for something it made, a toggle that opens the artifact in its panel.

- Import: `import { ArtifactCard } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/artifact-card.md

### Artifact panel

A preview with its source a switch away: the panel a chat opens beside the conversation, or an inline live example on a page.

- Import: `import { ArtifactPanel } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/artifact-panel.md

### Attachment drop zone

A wrapper that makes a whole surface a file drop target, with an outlined overlay while files hover over it.

- Import: `import { AttachmentDropZone } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/attachment-drop-zone.md

### Attachment group

The files on a sent message: one picture at its own shape, or a grid of tiles that collapses behind a count.

- Import: `import { AttachmentGroup } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/attachment-group.md

### Attachment tile

One file as a square: a picture, a coloured mark for well-known formats, or a neutral badge, with upload states.

- Import: `import { AttachmentTile } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/attachment-tile.md

### Attachment viewer

A preview dialog for a message's files, with download, stepping, and plain states for files it cannot show.

- Import: `import { AttachmentViewer } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/attachment-viewer.md

### Chat header

The top row of a chat surface, with the conversation title and its controls.

- Import: `import { ChatHeader } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/chat-header.md

### Chat marker

An inline conversation separator for date breaks and system notes.

- Import: `import { ChatMarker } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/chat-marker.md

### Chat message

A single chat turn with avatar, author, timestamp, and bubble or plain content aligned by role.

- Import: `import { ChatMessage } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/chat-message.md

### Chat thread

A scrollable conversation column with edge fades, send anchoring, and a subtle scrollbar.

- Import: `import { ChatThread } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/chat-thread.md

### Code diff

Unified diff view for code changes, with added, removed, and context lines.

- Import: `import { CodeDiff } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/code-diff.md

### Composer

An auto-growing message input with send and stop states, a page-context note, a file tray fed by picker, paste and drop, and Enter-to-send.

- Import: `import { Composer } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/composer.md

### Interrupt card

A human-in-the-loop checkpoint with a question from the agent and option buttons to decide.

- Import: `import { InterruptCard } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/interrupt-card.md

### Mention

An inline reference to an entity or a skill, with the menu that @ or / opens while typing or from a composer button and the tag it leaves in the message.

- Import: `import { Mention } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/mention.md

### Message actions

An icon-button row for message-level actions like copy, retry, and feedback.

- Import: `import { MessageActions } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/message-actions.md

### Message card

A structured rich-content card embedded in a chat message, with media, title, body, and actions.

- Import: `import { MessageCard } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/message-card.md

### Model picker

A model selector for chat surfaces, with per-model descriptions and an optional effort row.

- Import: `import { ModelPicker } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/model-picker.md

### Prompt suggestions

Tappable prompt suggestions to start or steer a conversation, as a scrolling or wrapping row, a stack, tiles, cards or a numbered list.

- Import: `import { PromptSuggestions } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/prompt-suggestions.md

### Prose

Token-styled typography for rendered markdown and rich agent output.

- Import: `import { Prose } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/prose.md

### Question card

An agent's question with answers to pick or type: one or several, a set asked a step at a time, kept as a record once answered.

- Import: `import { QuestionCard } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/question-card.md

### Reasoning

A model's thinking, disclosed behind a one-line summary and collapsed once it finishes.

- Import: `import { Reasoning } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/reasoning.md

### Source chip

A numbered citation pill linking a claim to its source.

- Import: `import { SourceChip } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/source-chip.md

### Source trail

The sources an agent opened while answering, as a collapsible list with per-item status.

- Import: `import { SourceTrail } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/source-trail.md

### Streaming text

Progressive reveal for text arriving in chunks, with a blinking cursor while more is coming.

- Import: `import { StreamingText } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/streaming-text.md

### Thread history

A chat’s grouped thread rows with status dots, row menus and inline rename, for a history rail or an app sidebar section.

- Import: `import { ThreadHistory } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/thread-history.md

### Thread panel

The session-history rail for chat products: brand header, new-thread action, standing controls, projects, grouped detail-rich threads, and a profile footer.

- Import: `import { ThreadPanel } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/thread-panel.md

### Thread tabs

The strip of open chat sessions: pill tabs with status dots and hover-revealed close buttons, a new-tab action, and animated enter and exit.

- Import: `import { ThreadTabs } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/thread-tabs.md

### Tool call

The record of one tool invocation, with its arguments and result behind a disclosure.

- Import: `import { ToolCall } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/tool-call.md

### Usage card

An agent's budgets at a glance: context window and plan limits as meter rows with reset captions.

- Import: `import { UsageCard } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/usage-card.md

### Waveform

Voice made visible: a row of bars dancing on the shared twelve-slot cycle, or tracking a live analyser level by level.

- Import: `import { Waveform } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/waveform.md

## Charts (16)

Data visualisation components for plotting series and activity over time.

### Area chart

Filled area chart for showing volume over time, with stacked and single-series variants.

- Import: `import { AreaChart } from 'rift-ds/charts';` (needs the optional recharts peer)
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/area-chart.md

### Bar chart

Bars for comparing values across categories or time, in columns or in rows, with summary stats and tooltips.

- Import: `import { BarChart } from 'rift-ds/charts';` (needs the optional recharts peer)
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/bar-chart.md

### Combo chart

Bar and line series in one chart, with an optional second y-axis for pairs in different units, like spend and ROAS.

- Import: `import { ComboChart } from 'rift-ds/charts';` (needs the optional recharts peer)
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/combo-chart.md

### Contribution graph

A year of activity, one cell per day.

- Import: `import { ContributionGraph } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/contribution-graph.md

### Funnel chart

Ordered funnel stages as centred trapezoid bands, each sized by its share of the first stage.

- Import: `import { FunnelChart } from 'rift-ds/charts';` (needs the optional recharts peer)
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/funnel-chart.md

### Gantt chart

Phases and tasks as bars on a shared timeline, with milestones, progress, and a today rule.

- Import: `import { GanttChart } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/gantt-chart.md

### Gauge

A radial dial for a single bounded reading, recoloured through the status roles as it crosses thresholds.

- Import: `import { Gauge } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/gauge.md

### Legend tile

The labelled value tile under a chart: a series dot, the series name, and its reading, on a soft neutral fill.

- Import: `import { LegendTile } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/legend-tile.md

### Line chart

Multi-series line chart for trends over time, with per-series colours and a summary row.

- Import: `import { LineChart } from 'rift-ds/charts';` (needs the optional recharts peer)
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/line-chart.md

### Pie chart

Proportional share of a whole as a pie or donut, with per-slice colours.

- Import: `import { PieChart } from 'rift-ds/charts';` (needs the optional recharts peer)
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/pie-chart.md

### Radar chart

Multi-axis comparison of series across categories on a radial grid.

- Import: `import { RadarChart } from 'rift-ds/charts';` (needs the optional recharts peer)
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/radar-chart.md

### Radial chart

Concentric progress rings for completion and KPI readouts.

- Import: `import { RadialChart } from 'rift-ds/charts';` (needs the optional recharts peer)
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/radial-chart.md

### Scatter chart

Plots point clusters across two axes to show correlation and distribution.

- Import: `import { ScatterChart } from 'rift-ds/charts';` (needs the optional recharts peer)
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/scatter-chart.md

### Sparkline

Inline trend line for stats and table cells, drawn without axes or chrome.

- Import: `import { Sparkline } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/sparkline.md

### Stacked bar chart

Bars split into stacked segments to compare totals and their composition, or two or more measures as bars side by side.

- Import: `import { StackedBarChart } from 'rift-ds/charts';` (needs the optional recharts peer)
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/stacked-bar-chart.md

### Treemap

Nested rectangles sized by value for part-to-whole breakdowns.

- Import: `import { Treemap } from 'rift-ds/charts';` (needs the optional recharts peer)
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/treemap.md

## Data display (45)

Cards, tables, lists, and badges for presenting structured content.

### Accordion

Collapsible content sections for organising related information.

- Import: `import { Accordion } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/accordion.md

### Animated number

A number that counts to its value: count-up on mount, eased tweens on change, tabular digits that never jitter.

- Import: `import { AnimatedNumber } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/animated-number.md

### Avatar

A person's or an organisation's image, with initials and icon fallback, a status indicator, and multiple sizes.

- Import: `import { Avatar } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/avatar.md

### Avatar group

Overlapping avatar stack with a +N counter for the overflow.

- Import: `import { AvatarGroup } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/avatar-group.md

### Badge

Small inline status labels with info, positive, warning, error, and neutral variants.

- Import: `import { Badge } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/badge.md

### Bento tile

A feature tile for a bento grid, with a safe content area, a shader pair, solid or transparent background, and an overlay it opens into.

- Import: `import { BentoTile } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/bento-tile.md

### Board

A kanban board: cards in columns, moved by drag, keys or menu, with counts, limits and a card that opens.

- Import: `import { Board } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/board.md

### Card

A titled preview tile for index grids, with a case-study variant carrying a cover, company logo and dek.

- Import: `import { Card } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/card.md

### Card stack

A deck of cards showing one at a time, flipped through with a lift-and-settle animation.

- Import: `import { CardStack } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/card-stack.md

### Carousel

Sliding content viewer with navigation arrows, dot indicators, auto-play, and keyboard support.

- Import: `import { Carousel } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/carousel.md

### Checklist

Tasks with a done state each, an owner and an action, under a count done and a progress bar.

- Import: `import { Checklist } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/checklist.md

### Chip

Compact pills for attributes, filters, and inline metadata.

- Import: `import { Chip } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/chip.md

### Code block

Monospace code with a header and one-click copy, optional highlighting, line numbers and tabs.

- Import: `import { CodeBlock } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/code-block.md

### Contact card

Linked contact method with icon, label, and value.

- Import: `import { ContactCard } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/contact-card.md

### Data table

The wired table: typed columns, sorting, filters, editing, grouping with totals, row details, saved views, thousands of rows, and rows from a server.

- Import: `import { DataTable } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/data-table.md

### Deadline

A due date against now that turns from neutral to warning to error as it nears.

- Import: `import { Deadline } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/deadline.md

### Decision row

One item waiting on a yes or a no, as a list row that settles to the decision taken, with Undo while it can be reversed.

- Import: `import { DecisionRow } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/decision-row.md

### Description list

Terms and their values for review screens, receipts, and account details, stacked, in two columns, or in a grid.

- Import: `import { DescriptionList } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/description-list.md

### Document viewer

A PDF, an image or a text file shown on the page, with download and a fallback where the browser will not embed it.

- Import: `import { DocumentViewer } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/document-viewer.md

### Entity card

Compact display-only card with a centred icon or image and a label, used in the Icons and Logos galleries.

- Import: `import { EntityCard } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/entity-card.md

### Figure

Images with captions, in the case-study frame, with a Do or Don't verdict for guidelines; with a press handler, the tile of a gallery that opens a Lightbox.

- Import: `import { Figure } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/figure.md

### File row

One file in a list: its type mark, its name as a link or a button, a line of detail and controls at the end.

- Import: `import { FileRow } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/file-row.md

### Image compare

Before-and-after image comparison with a draggable divider, keyboard control, and corner labels.

- Import: `import { ImageCompare } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/image-compare.md

### Instructions

Step-by-step guidance with numbered badges, connecting lines, and horizontal layout.

- Import: `import { Instructions } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/instructions.md

### Kbd

A keyboard key rendered as a keycap, for shortcut hints in menus and prose.

- Import: `import { Kbd } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/kbd.md

### Link list

Linked items with logo, label, and subtitle.

- Import: `import { LinkList } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/link-list.md

### Org chart

Who reports to whom: each person a card with their avatar, name and role, their reports in a row beneath.

- Import: `import { OrgChart } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/org-chart.md

### Payment card

The face of a payment card at a card’s aspect ratio, with the brand, last four digits, holder, expiry and a frozen state.

- Import: `import { PaymentCard } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/payment-card.md

### Pixel avatar

A generated character mark drawn from a name: the same name is always the same pixel creature in the same ink.

- Import: `import { PixelAvatar } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/pixel-avatar.md

### Quote

Blockquotes and pull-quotes with attribution.

- Import: `import { Quote } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/quote.md

### Schedule agenda

A schedule as a list: the days that have events, each event a row that opens its details, with week headings and an empty today.

- Import: `import { ScheduleAgenda } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/schedule-agenda.md

### Schedule event panel

One event’s details for a schedule popover: time, place, guests and replies, notes, calendar, the reader’s reply and the actions the host allows.

- Import: `import { ScheduleEventPanel } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/schedule-event-panel.md

### Schedule month

A schedule's month: weeks of days with events as pills and bars, dragged between days, and “+N more” past what a day holds.

- Import: `import { ScheduleMonth } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/schedule-month.md

### Schedule time grid

The hours of a day or a week: events side by side where they overlap, an all-day lane, a now line, and drags that move, resize and create.

- Import: `import { ScheduleTimeGrid } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/schedule-time-grid.md

### Schedule timeline

People as rows and time running across: who is busy when, their off hours, drags that move, hand over and create, and a row of times everyone chosen is free.

- Import: `import { ScheduleTimeline } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/schedule-timeline.md

### Schedule toolbar

The bar over a schedule: Today, the arrows, the range in view, the view picker and the primary action, folding by its own width.

- Import: `import { ScheduleToolbar } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/schedule-toolbar.md

### Schedule year

A schedule's year view: twelve small months with a dot on every busy day, each day and month a way into the schedule.

- Import: `import { ScheduleYear } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/schedule-year.md

### Scheduler

A calendar, composed: the schedule toolbar over a day, week, month, year, agenda or people view, with event panels, creating, a legend and a read-only mode.

- Import: `import { Scheduler } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/scheduler.md

### Selection card

Large option cards for high-visibility choices like settings and onboarding, with radio, checkbox or per-card toggle indicators.

- Import: `import { SelectionCard } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/selection-card.md

### Stat

Headline metrics with labels, trend deltas, an optional icon tile and caption, and a slot for a sparkline.

- Import: `import { Stat } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/stat.md

### Table

Data table with flexible cell content, striped rows, a frameless look, compact sizing, code columns, a held first column, and rows that follow their link.

- Import: `import { Table } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/table.md

### Table toolbar

The control bar over a table: search, filter chips, sort, group, columns, density, saved views and a bulk bar, wired to a DataTable in its toolbar slot.

- Import: `import { TableToolbar } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/table-toolbar.md

### Timeline

Ordered sequences: histories and steppers.

- Import: `import { Timeline } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/timeline.md

### Tree view

Collapsible hierarchy for files, folders, and nested structures.

- Import: `import { TreeView } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/tree-view.md

### Widget

A titled section for a dashboard or settings, with rows, groups, a footer, an optional fold, and a board that packs tiles of different heights into columns.

- Import: `import { Widget } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/widget.md

## Deprecated (3)

Superseded components kept working for existing consumers. Each page names what replaces it, so new work starts there.

### Document chip (Deprecated) (deprecated)

A legacy one-row file reference, superseded by the attachment tile and kept for existing consumers.

- Deprecated: not for new code. Use `AttachmentTile` instead.
- Import: `import { DocumentChip } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/document-chip.md

### Event calendar (Deprecated) (deprecated)

A legacy month, week or day of event pills, superseded by the Scheduler and kept working for existing consumers.

- Deprecated: not for new code. Use `Scheduler` instead: `readOnly`, `views` and `legend` give it a read-only month, week or day, and ScheduleMonth is its month on its own.
- Import: `import { EventCalendar } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/event-calendar.md

### Resource timeline (Deprecated) (deprecated)

A legacy one-day row of bars per person or resource, superseded by the schedule timeline and kept working for existing consumers.

- Deprecated: not for new code. Use `ScheduleTimeline` instead, or `Scheduler` with its `timeline` view: rows of people over several days, with working hours, drags and a find-a-time row.
- Import: `import { ResourceTimeline } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/resource-timeline.md

## Effects (4)

Ambient and decorative surfaces that sit behind or around the interface.

### Bento tile art

The texture half of a bento tile's shader pair: six fine patterns in one vocabulary, fading in from a corner.

- Import: `import { BentoTileArt } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/bento-tile-art.md

### Progressive blur

A backdrop blur that dissolves along one edge, with an optional page tint that fades in.

- Import: `import { ProgressiveBlur } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/progressive-blur.md

### Shader field

An ambient WebGL2 field of soft light sources that sample colour tokens, with a reported fallback status.

- Import: `import { ShaderField } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/shader-field.md

### Shader scene

A WebGL2 scene, from a night horizon to a spiral galaxy or one of your own in GLSL, in the theme's field colours, with fades, vignette and grain.

- Import: `import { ShaderScene } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/shader-scene.md

## Feedback (11)

Alerts, toasts, progress, and empty states that tell people what is happening.

### Alert

Contextual feedback with status variants, optional dismiss, and compact sizing.

- Import: `import { Alert } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/alert.md

### Banner

Full-width status strip for page-level announcements, with an action slot and optional dismissal.

- Import: `import { Banner } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/banner.md

### Empty state

The placeholder for a list, table, or search with nothing to show, or the result at the end of a flow: icon, headline, guidance, and a next action.

- Import: `import { EmptyState } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/empty-state.md

### Error summary

Every error on a form at the top of it, each a link that moves focus to its field.

- Import: `import { ErrorSummary } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/error-summary.md

### Meter

Level indicator for a known quantity, with a status-coloured fill, or cut into shares of a whole, and an optional value readout.

- Import: `import { Meter } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/meter.md

### Notification centre

A persistent notification inbox with unread count, filter tabs, and per-item actions.

- Import: `import { NotificationCenter } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/notification-center.md

### Progress bar

Horizontal bar indicating completion progress, with an optional percentage label.

- Import: `import { ProgressBar } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/progress-bar.md

### Skeleton

Placeholder loading indicators with text, circular, and rectangular variants.

- Import: `import { Skeleton } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/skeleton.md

### Spinner

Animated circular loading indicator in three sizes and a default, neutral or inherit tone.

- Import: `import { Spinner } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/spinner.md

### Status dot

The bare status mark: a dot in the five status roles, with an optional label and a live pulse for recording and online-now states.

- Import: `import { StatusDot } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/status-dot.md

### Toast

Temporary notification with status variants, auto-dismiss, and stacking via ToastProvider.

- Import: `import { Toast } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/toast.md

## Forms (27)

Inputs, pickers, and selection controls for collecting and editing values.

### Checkbox

Custom checkbox with check and indeterminate states, keyboard accessible with animated transitions.

- Import: `import { Checkbox } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/checkbox.md

### Colour picker

Swatch trigger opening a saturation area, hue and alpha sliders, and a hex field; controlled or uncontrolled.

- Import: `import { ColorPicker } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/color-picker.md

### Combobox

A filterable select that narrows options as the user types, with multi-select chips, grouping, and async loading.

- Import: `import { Combobox } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/combobox.md

### Currency input

An amount of money as a decimal string, read in the locale's marks and grouped once the field is left.

- Import: `import { CurrencyInput } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/currency-input.md

### Date input

Date input with the browser’s native picker or, with calendar, the library’s own in a popover, plus a label and validation states.

- Import: `import { DateInput } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/date-input.md

### Date picker

Inline calendar with month navigation, day selection, and today indicator.

- Import: `import { DatePicker } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/date-picker.md

### Date range picker

An inline calendar for choosing a range of days, one or two months wide, with presets.

- Import: `import { DateRangePicker } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/date-range-picker.md

### Dropdown

Custom select dropdown with keyboard navigation, disabled options, and error states.

- Import: `import { Dropdown } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/dropdown.md

### Field

The shared scaffolding for labelled form controls: label, required marker, helper and error text, and the ARIA wiring that ties them together.

- Import: `import { Field } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/field.md

### File input

A click-or-drop upload zone paired with a file list showing size, progress, and per-file errors.

- Import: `import { FileInput } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/file-input.md

### Filter bar

A row of filter chips for narrowing a collection, each opening a popover of options, with per-filter and clear-all resets.

- Import: `import { FilterBar } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/filter-bar.md

### Form section

A part of a form or a settings page: a heading and its sentence, the fields in a grid, and the section’s own actions.

- Import: `import { FormSection } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/form-section.md

### Input

Text input with label, placeholder, icons, a prefix or suffix, a clear button, helper text, and error states.

- Import: `import { Input } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/input.md

### Masked input

A field that writes its value into a shape as it is typed, with a sensitive mode that hides it.

- Import: `import { MaskedInput } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/masked-input.md

### Number input

Numeric field with increment and decrement steppers and min/max clamping.

- Import: `import { NumberInput } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/number-input.md

### Pin input

Segmented one-time-code input with auto-advance, paste support, and completion callback.

- Import: `import { PinInput } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/pin-input.md

### Radio button

Radio button and radio group with vertical and horizontal layouts, animated dot indicator.

- Import: `import { RadioButton } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/radio-button.md

### Rating

Star-scale rating or a thumbs up and down verdict, with keyboard selection and a read-only mode.

- Import: `import { Rating } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/rating.md

### Rich dropdown

Dropdown's rich sibling: options preview their own heading face, body face, and key colour.

- Import: `import { RichDropdown } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/rich-dropdown.md

### Schedule event form

The form an event is made and edited with: title, all day, date and times, place, calendar and notes, or a quick title-only form for a drawn draft.

- Import: `import { ScheduleEventForm } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/schedule-event-form.md

### Signature pad

A signature drawn with a pointer or typed, kept as SVG with a PNG on demand.

- Import: `import { SignaturePad } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/signature-pad.md

### Slider

Range input for selecting a value between a minimum and maximum, in default and compact sizes.

- Import: `import { Slider } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/slider.md

### Swatch

Clickable colour tile for preset palettes and picker triggers, with a theme-aware selection ring.

- Import: `import { Swatch } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/swatch.md

### Tag input

Multi-value text input with entries held as removable tags.

- Import: `import { TagInput } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/tag-input.md

### Textarea

Multi-line text input with character counter, resize control, helper text, and error states.

- Import: `import { Textarea } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/textarea.md

### Time picker

Time-of-day field with a dropdown list of selectable times.

- Import: `import { TimePicker } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/time-picker.md

### Toggle switch

Binary on/off toggle control with sliding thumb and check indicator, for settings that take effect immediately.

- Import: `import { ToggleSwitch } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/toggle-switch.md

## Inspector (7)

One-row controls for tool panels and settings rails, each carrying its name inside the control and sized to match Button.

### Inspector colour picker

One-row colour setting for inspector panels, with the hex and a round swatch at the bar's end and ColorPicker's own panel.

- Import: `import { InspectorColorPicker } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/inspector-color-picker.md

### Inspector dropdown

One-row select for inspector panels, with the name inside the bar and the library Dropdown's menu and font previews.

- Import: `import { InspectorDropdown } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/inspector-dropdown.md

### Inspector input

One-row text field for inspector panels, with the name on the left and the value right-aligned in the bar.

- Import: `import { InspectorInput } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/inspector-input.md

### Inspector section

Collapsible, titled run of inspector controls whose open body lets a dropdown menu open past its edge.

- Import: `import { InspectorSection } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/inspector-section.md

### Inspector segments

One-row choice for inspector panels, as native radios under a sliding pill. It fills its row: the label at one end, the choices at the other.

- Import: `import { InspectorSegmentedControl } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/inspector-segmented-control.md

### Inspector slider

One-row slider for inspector panels, where the whole bar is the control and its fill is the value.

- Import: `import { InspectorSlider } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/inspector-slider.md

### Inspector toggle switch

One-row switch for inspector panels, where the whole bar toggles and the track sits at its end.

- Import: `import { InspectorToggleSwitch } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/inspector-toggle-switch.md

## Layout (14)

Page scaffolding: app shells, sidebars, dividers, and section headings.

### App layout

Full-page shell pairing the collapsible App sidebar with a content area, in flush, floating or inset mode, at either width and either density.

- Import: `import { AppLayout } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/app-layout.md

### App sidebar

Collapsible navigation rail with optional top tabs that swap the nav; sub-items open in a side panel, an accordion under their row, or a dropdown.

- Import: `import { AppSidebar } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/app-sidebar.md

### App toolbar

The bar along the top of an app’s page: its trail, the search, icon controls, a secondary action, the AI button and a primary action, folding as it narrows.

- Import: `import { AppToolbar } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/app-toolbar.md

### Divider

A thin rule separating stacked content, with optional inline label and vertical orientation.

- Import: `import { Divider } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/divider.md

### Grid

Equal columns that fold by their own width, with a gap from the scale and cells that share a row’s height.

- Import: `import { Grid } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/grid.md

### Page backdrop

A live scene behind the opening of a page, such as a map, that can dissolve into the page and drift away as it scrolls.

- Import: `import { PageBackdrop } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/page-backdrop.md

### Page header

The top of a page: its breadcrumb, mark, title, description and actions, folding the actions under the text when narrow.

- Import: `import { PageHeader } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/page-header.md

### Panel

The plain dashboard surface: a rounded container with padding and a gap, borderless unless it needs an edge.

- Import: `import { Panel } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/panel.md

### Section title

Heading with a divider line and optional trailing content for organising page sections.

- Import: `import { SectionTitle } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/section-title.md

### Site layout

The frame of a docs or marketing site: header, sidebar, content, aside and footer, with the page's width and the sidebar's dock set apart.

- Import: `import { SiteLayout } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/site-layout.md

### Split pane

Two resizable regions with a draggable, keyboard-operable divider between them.

- Import: `import { SplitPane } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/split-pane.md

### Stack

Children in one direction, a column or a row, with a gap from the scale between them.

- Import: `import { Stack } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/stack.md

### Sub-nav panel

Secondary navigation column listing one section's pages, with group headings and one level of accordion nesting.

- Import: `import { SubNavPanel } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/sub-nav-panel.md

### Toolbar

A grouped strip of controls in one pill shell: clusters, separators, arrow-key focus, and a glass floating variant.

- Import: `import { Toolbar } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/toolbar.md

## Maps (4)

Geographic surfaces for showing where things are and what connects them: a globe, a flat world map, and the callout and key that explain them.

### Globe

An orthographic globe with markers and great-circle arcs, rotated by drag, keys, or a slow spin.

- Import: `import { Globe } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/globe.md

### Map callout

The annotation beside a map point: a name in capitals over monospace readout lines.

- Import: `import { MapCallout } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/map-callout.md

### Map legend

The corner block of a map: its name, what it shows, and the key to its markers.

- Import: `import { MapLegend } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/map-legend.md

### World map

A flat world map from Natural Earth land shapes: token-coloured continents, framed bounds, and colour-carrying markers.

- Import: `import { WorldMap } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/world-map.md

## Navigation (16)

Top bars, breadcrumbs, tabs, steppers, and pagination for moving through a product.

### Anchor nav

An on-page list of anchor links that tracks the reader's position, listed by hand or read from the page's headings.

- Import: `import { AnchorNav } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/anchor-nav.md

### Back to top

A round button in the page's corner that appears on a long scroll and takes the reader back to the top.

- Import: `import { BackToTop } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/back-to-top.md

### Bottom nav

Mobile tab bar for three to five destinations, in the Rift style or as iOS Liquid Glass or Material 3 Expressive.

- Import: `import { BottomNav } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/bottom-nav.md

### Breadcrumb

Hierarchical navigation trail showing the user's location within the site, folding its middle levels behind a button when the row is narrow.

- Import: `import { Breadcrumb } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/breadcrumb.md

### Drill menu

A drill-in menu for a phone: one level at a time, thumb-tall rows with a second line, a current value or a chosen mark, and a back row naming its way out.

- Import: `import { DrillMenu } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/drill-menu.md

### Entity switcher

Switcher for the company, team, or account a screen is scoped to, with a logo, icon, or initials mark and levels that drill in.

- Import: `import { EntitySwitcher } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/entity-switcher.md

### Mega menu

A wide navigation panel of icon rows with descriptions, beside an optional featured card.

- Import: `import { MegaMenu } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/mega-menu.md

### Menu bar

A persistent row of menus, like an app's File, Edit and View, with arrow keys along the bar.

- Import: `import { Menubar } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/menubar.md

### Pagination

Numbered page navigation with ellipses and a compact readout, or links to the previous and next page of a sequence.

- Import: `import { Pagination } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/pagination.md

### Side nav

Vertical navigation links for drawers and long sidebars: sections, three indent levels, expand toggles, a compact size and its own scroll.

- Import: `import { SideNav } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/side-nav.md

### Site footer

The bottom of a site: brand, columns of links, and a row of small print and social links.

- Import: `import { SiteFooter } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/site-footer.md

### Site header

A site's sticky top bar of section pills and mega menus, folding to a drawer when the pills no longer fit or below a set breakpoint.

- Import: `import { SiteHeader } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/site-header.md

### Stepper

Step-by-step progress indicator for wizards and multi-stage flows.

- Import: `import { Stepper } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/stepper.md

### Tabs

Tabs with an underline indicator, icons and counts, compact and full-width modes, and panels it can render itself.

- Import: `import { Tabs } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/tabs.md

### Top app bar

Mobile screen header with a menu or back button, title, and actions, in Rift, iOS, or Android style, collapsing on scroll.

- Import: `import { TopAppBar } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/top-app-bar.md

### Wizard

A task in steps: the stepper, the step under its heading, and Back and Continue with a running summary.

- Import: `import { Wizard } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/wizard.md

## Overlays (10)

Dialogs, drawers, menus, and tooltips that float above the page.

### Alert dialog

Modal confirmation overlay with title, description, and confirm / cancel actions.

- Import: `import { AlertDialog } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/alert-dialog.md

### Command palette

A modal Cmd+K launcher that searches a grouped command list, with keyboard navigation and shortcut hints.

- Import: `import { CommandPalette } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/command-palette.md

### Context menu

Right-click menu at the pointer with groups, sub-menus, and shortcut hints.

- Import: `import { ContextMenu } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/context-menu.md

### Dialog

A general-purpose modal for focused tasks, with sizes, an optional footer, and full focus management.

- Import: `import { Dialog } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/dialog.md

### Drawer

An edge-anchored panel, modal by default, beside a live page, or docked in an app shell, for filters, detail views, and mobile navigation.

- Import: `import { Drawer } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/drawer.md

### Dropdown menu

Action menu opened from a trigger, with groups, sub-menus, shortcuts, radio and checkbox items, placed to stay on screen.

- Import: `import { DropdownMenu } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/dropdown-menu.md

### Hover card

Rich preview panel that opens from hover or focus, with interactive content and position options.

- Import: `import { HoverCard } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/hover-card.md

### Lightbox

Fullscreen media viewer on the shared overlay stack: deep scrim, caption chip, gallery stepping, trapped and restored focus.

- Import: `import { Lightbox } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/lightbox.md

### Popover

Contextual overlay panel with click and hover triggers, positioned relative to its anchor.

- Import: `import { Popover } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/popover.md

### Tooltip

Contextual text label that appears on hover or focus with position and delay options.

- Import: `import { Tooltip } from 'rift-ds';`
- Rendering: client component (declares 'use client')
- Contract: https://rift-ds.com/components/tooltip.md

## Typography (5)

Headings, running text, links, and lists, each drawn from a tier of the type scale.

### Heading

A heading whose outline level and type tier are chosen apart, with an optional link to itself.

- Import: `import { Heading } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/heading.md

### Icon

One Material Symbol or logo on the icon scale, decorative or named: plain, on a round tile, on an accent tile, or as a small inline tile beside a name.

- Import: `import { Icon } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/icon.md

### Link

A text link inside a sentence, on its own, or skipping to the content, routed through the app's link component.

- Import: `import { Link } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/link.md

### List

Ordered and unordered lists marked with a disc, a number, a check, or an icon.

- Import: `import { List } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/list.md

### Text

Running text in a tier of the type scale, with tones, truncation, and tabular figures.

- Import: `import { Text } from 'rift-ds';`
- Rendering: server-renderable (no 'use client')
- Contract: https://rift-ds.com/components/text.md
