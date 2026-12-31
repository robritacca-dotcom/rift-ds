# AI chat

The whole AI chat, as a panel or as the page itself: streaming replies, history, cards and questions in a reply, and the server handlers, set up with props.

Generated from the rift-ds registry and prop JSDoc, version 1.72.1. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: widget
- Import: `import { ChatWidget, ChatProvider, ChatLauncher, ChatThreads, ChatTabs, ChatWelcome, ChatAgentPane, ChatArtifactPane, ChatArtifactCard, ScreenReceipt, PageOpenedCard } from 'rift-ds/chat';`
- Subpath `rift-ds/chat`: The widget, the provider, the launcher and the engine under them, with the provider that makes it follow what the reader ticks, highlights and opens, and the hooks that write starters for what they picked. Optional peers: react-markdown, remark-gfm.
- Subpath `rift-ds/chat/server`: The streaming chat handler, with an opt-in tool for asking the visitor questions, the cards a reply opens with, the page actions a tool returns, its follow-ups, starters and feedback siblings, the checks for what a reader points at, the pages and controls a chat with no app behind it can open and set, and web search over the open web or only the sources you name, for any web-standard route. Optional peers: @anthropic-ai/sdk.
- Subpath `rift-ds/chat/actions`: The action definitions a page and its route share, their dry run alone or in a sequence, the mark that says a change was confirmed on its card, and the declared shape of a page's context, and the one decision of what an assistant may do: its permissions, whether to refuse, ask, confirm or make it at once, and the activity log's line. It has no dependencies.
- Subpath `rift-ds/chat/upstash`: Rate limits, a daily budget and the exchange log over Upstash Redis, as the handlers' guardrails. Optional peers: @upstash/ratelimit, @upstash/redis.
- Subpath `rift-ds/chat/demo`: A scripted conversation with rich cards and fixtures, for a preview that needs no key. Optional peers: recharts.
- Subpath `rift-ds/chat/charts`: The drawing of the charts an app's assistant makes, as renderers for the provider, and the chart card for a host that adds to its foot. Optional peers: recharts.
- Subpath `rift-ds/chat/chat.css`: The widget's stylesheet.
- Scaffold: `npx rift-ds init chat`
- Composes: ActionCard, ActionReadout, AgentPlan, AgentRail, AgentStatus, AiButton, AppSidebar, AreaChart, ArtifactCard, ArtifactPanel, AttachmentDropZone, AttachmentGroup, BarChart, Button, ChatHeader, ChatMessage, ChatThread, CodeBlock, ComboChart, Composer, ContributionGraph, DescriptionList, DocumentChip, DrillMenu, DropdownMenu, EmptyState, EntitySwitcher, FunnelChart, Gauge, IconButton, InterruptCard, LineChart, Link, Mention, MessageCard, ModelPicker, PieChart, PixelAvatar, PromptSuggestions, Prose, QuestionCard, RadarChart, RadialChart, Reasoning, ScatterChart, Skeleton, SourceTrail, Spinner, StackedBarChart, Table, ThreadHistory, ThreadPanel, ThreadTabs, ToolCall, Treemap, UsageCard
- Rendering: client component (declares 'use client')
- Live docs: https://rift-ds.com/components/ai-chat
- Schema: https://rift-ds.com/schema/components/ai-chat.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## ChatWidget props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| fullscreenEnabled | `boolean` | no | `true` | Show the expand toggle. A host whose stage is always a takeover hides it. |
| closeEnabled | `boolean` | no | `true` | Show the header's close button. A host that seats the chat as the page itself rather than as a panel over one has nothing to close back to, so it turns this off. |
| placementEnabled | `boolean` | no | `false` | Show the header's Chat position menu, listing the seats ChatProvider's `placements` offers. Off by default: a host turns it on only when it implements those seats, as ChatLauncher does. |
| compact | `boolean` | no | `false` | Narrow insets for phone-width hosts. |
| size | `AppShellSize` | no | `'default'` | The app shell's density: `compact` draws the header's controls at 32px, `default` at 40px. Left out, the nearest AppShellSizeProvider's (AppLayout mounts one). Unrelated to `compact`, the phone insets. |
| layout | `ChatLayout` | no |  | Seat the widget as a page in one of AppLayout's shell modes, for a host where the chat is the page: `flush` (the rail on the shell colour), `floating` (the rail in a card) or `inset` (the conversation and panels raised). Left out, it draws no shell, as a panel does. Narrow hosts fall back to flush, and phones to the plain full-screen chat. |
| backdrop | `ChatBackdrop` | no | `'blur'` | What the flush layout lies on: `blur` (the default) frosts whatever is behind the widget, for a chat resting above something; `solid` sets the rail on the shell colour, for a chat that is its own page. Ignored without `layout`, and by the other modes. |
| phone | `boolean` | no | `false` | The host is a phone viewport: the welcome stacks over the composer, which settles on the soft keyboard while it has focus. |
| title | `string` | no | `'Assistant'` | The header brand name, which also seeds the agent's PixelAvatar. Note: not the native `title` tooltip attribute; ChatWidget spreads no native attributes. |
| flow | `"top-down" \| "bottom-up"` | no | `'top-down'` | Which way the conversation reads. `top-down` (the default) floats each new turn to the top of the thread and streams the answer in below it. `bottom-up` is the classic message thread: turns stack from the bottom, the newest just above the composer, and the view follows the answer. |
| placeholder | `string` | no | `'Ask anything'` | The composer's placeholder text. |
| questionsPlaceholder | `string` | no | `'Answer the questions above, or skip them'` | The composer's placeholder while a set of questions holds it: the answer goes in the card, or the card is skipped. |
| showStarters | `boolean` | no | `true` | Show the conversation starters on the welcome screen. |
| logo | `string \| ReactNode \| null` | no | `null` | The header mark: an image src, or a node drawn as given, such as an inline SVG that reads the theme's tokens. Null (the default) shows the name alone. |
| tagline | `string \| ((greeting: string) => string)` | no | `'How can I help you today?'` | The welcome screen's large line, ChatWelcome's `tagline`: a string (empty leaves it out) or a function of the greeting. Defaults to "How can I help you today?". |
| showGreeting | `boolean` | no | `true` | Show the welcome screen's time-of-day greeting. On by default. |
| welcomeLogo | `string \| ReactNode \| null` | no | `null` | A mark over the welcome heading, ChatWelcome's `logo`. None by default. |
| welcomeDescription | `ReactNode` | no |  | A paragraph under the welcome tagline, ChatWelcome's `description`. None by default. |
| welcomeAlign | `"center" \| "start"` | no | `'start'` | The welcome heading's alignment over the composer, ChatWelcome's `align`. |
| starters | `Starter[]` | no |  | The conversation starters: a few pre-written questions. One over the chip budget (SUGGESTION_MAX_CHARS) is dropped, never clipped. |
| startersLayout | `"list" \| "stack"` | no | `'stack'` | The starters' PromptSuggestions layout: `stack` (the default) or `list`. Both stage the same reveal. |
| startersNumbered | `boolean` | no | `false` | Number a `list` of starters, as PromptSuggestions' `numbered`. Off by default. |
| startersTitle | `string` | no |  | A title over a `list` of starters; it names the list in place of `startersLabel`. |
| startersKey | `string` | no | `''` | Keys the starters' staged reveal: a new key replays it, the same key shows the set standing. Pass the pathname when starters follow the page. |
| startersPending | `boolean` | no | `false` | Holds the starters' shimmer while a model writes them: the set reveals the moment this turns false, without the staged beat. Off by default. |
| startersPreview | `boolean` | no | `false` | Rolls the hovered or focused starter into the empty composer's placeholder, and back. Off by default. |
| composerActions | `ReactNode` | no |  | Replaces the composer's leading actions (the model picker). |
| composerGlow | `boolean \| "streaming"` | no | `'streaming'` | The composer's gradient ring, Composer's `aiGlow`: `'streaming'` (the default) lights it only while a reply is in flight, `true` also on focus, `false` never. |
| composerGlass | `boolean` | no | `false` | Composer's `glass`, for a chat on a picture or shader. Off by default. |
| models | `ChatModelOption[]` | no |  | The models the picker offers. The pick rides on each send as a wire value; the server resolves it. Omit for no picker. |
| defaultModel | `string` | no |  | The picker's selection before the server has reported its default. Defaults to the first model. |
| lockedModelDescription | `string` | no | `'Paused for today to stay in budget.'` | The one line a locked model shows in place of its description. |
| fileAttachments | `boolean` | no | `false` | Let the visitor attach files: an attach button, paste, drop anywhere on the chat, and long pastes folded into a tile. Files are read in the browser for previews; what reaches the transport is names and kinds. |
| maxAttachments | `number` | no | `10` | Most files the visitor may queue on one message. |
| maxAttachmentBytes | `number` | no | `50 * 1024 * 1024` | Largest file the visitor may queue, in bytes. |
| mentions | `MentionSource[]` | no |  | What the visitor can reference while typing: one source per trigger character, drawn as tags in the composer and in the sent bubble. |
| threads | `RailSlot` | no |  | A session-history rail. `true` seats the built-in ChatThreads, an AppSidebar: inline when wide, its drawer from the header when narrow. A render prop seats your own, inline or as a slide-over sheet. |
| threadsProps | `Omit<ChatThreadsProps, "close" \| "overlay">` | no |  | Props for the built-in threads rail when `threads` is `true`. |
| tabs | `boolean \| ReactNode` | no |  | An open-sessions tab strip as its own row under the header. `true` seats the built-in ChatTabs; a node seats your own. |
| tabsProps | `ChatTabsProps` | no |  | Props for the built-in tab strip when `tabs` is `true`: its name, its close buttons' names and its spoken statuses. |
| aside | `((ctx: { overlay: boolean; close: () => void; }) => ReactNode)` | no |  | A companion rail on the trailing edge, the mirror of `threads`: a render prop for your own pane, seated inline on a wide host and raised as a bottom sheet from a header button on a narrow one. For the built-in pane pass `agent` instead. |
| agent | `ChatAgentOptions` | no |  | The built-in agent pane: who the agent is and what it has been doing. Seated like `aside`. |
| artifacts | `boolean` | no | `false` | Seat the artifact panel: a reply's artifact draws a tile that opens it beside the conversation (a bottom sheet on a narrow host), in the trailing seat the agent pane shares. Off, there is no button, tile or panel. |
| context | `ChatContext \| null` | no |  | What the chat is looking at, named on the composer's context note: a page, a selection, a passage. Omit for none. Under a ReaderFocusProvider, what the reader points at stands in its place. |
| contextClearLabel | `string` | no | `'Clear context'` | The accessible name of the context note's clear button, shown when `context.onClear` is set. Defaults to "Clear context". |
| contextRowsLabel | `((count: number, table: string) => string)` | no |  | Words the note for ticked rows, under a ReaderFocusProvider. Defaults to "3 rows of Orders". |
| contextLabel | `string \| null` | no |  | The composer's context note, naming what the chat is looking at. Deprecated: Use `context` with its `label`. |
| contextPlacement | `"inside" \| "above"` | no | `'inside'` | Where the context note sits: `inside` the composer, at the top of the shell, or `above` it as a bar of its own. Defaults to `inside`, the Composer's own default. A note alone never brings the composer's footer: with nothing else to seat there, it sits over the one-row composer. |
| contextNote | `((title: string) => string)` | no | `` (title: string) => `Looking at “${title}”` `` | Writes the context note from `contextLabel`. Deprecated: Use `context` with its `note`. |
| attachHint | `((maxSize: string, maxFiles: number, maxBytes: number) => string)` | no | `` (maxSize: string, maxFiles: number) => `Up to ${maxSize} each · ${maxFiles} files max` `` | The second line of the drop overlay with attachments on, written from the limits: the largest file as text ("50 MB"), the most files per message, and the largest file in bytes for a host that formats sizes itself. Defaults to `Up to <maxSize> each · <maxFiles> files max`, which reads the first two and leaves `maxBytes` to a custom hint. |
| greetings | `Partial<GreetingCopy>` | no |  | The welcome greeting for each part of the visitor's day; a key left out keeps its English. Defaults to "Good morning", "Good afternoon" and "Good evening". |
| placementLabels | `Partial<Record<ChatPlacement, string>>` | no |  | The Chat position menu's rows, one per seat; a key left out keeps its English. Defaults to "Dock right", "Dock left" and "Floating". |
| agentStatus | `string` | no | `'Connected'` | The status line under the agent's name in the agent pane, where `agent` brings no `profile` of its own. Defaults to "Connected". |
| artifactPanelTitle | `string` | no | `'Artifacts'` | The artifact panel's title while nothing is on stage. Defaults to "Artifacts". |
| artifactEmptyTitle | `string` | no | `'Nothing here yet'` | The artifact panel's empty-state heading. Defaults to "Nothing here yet". |
| artifactEmptyDescription | `string` | no | `'What the chat makes for you, like a dashboard or a page, opens in this panel.'` | The artifact panel's empty-state description. Defaults to "What the chat makes for you, like a dashboard or a page, opens in this panel." |
| widgets | `ReactNode` | no |  | Any content on the welcome screen, under the composer and its starters, laid out by `widgetsLayout`. It leaves with the first message. |
| widgetsLayout | `"fit" \| "scroll"` | no | `'fit'` | How the widget slot takes its room: `fit` keeps the welcome to one viewport, the composer centred and the widgets below it (scrolling if taller than the widget); `scroll` makes the welcome a page whose widgets run on below the fold. |
| widgetsWidth | `"wide" \| "column"` | no | `'column'` | How wide the widget slot runs. `column` holds it to the composer's bounding box; `wide` lets it run past them, for a dashboard. |
| disclaimer | `ReactNode` | no | `'Answers may be wrong.'` | The quiet line pinned to the widget's floor: what the chat is and where its policy lives. `false` drops it. |
| startersLabel | `string` | no | `'Conversation starters'` | Accessible name of the welcome screen's conversation starters. Defaults to "Conversation starters". |
| newChatLabel | `string` | no | `'New chat'` | Accessible name of the header's new-chat button. Defaults to "New chat". |
| showAgentLabel | `string` | no | `'Show the agent panel'` | Accessible name of the agent-pane toggle while the pane is closed. Defaults to "Show the agent panel". |
| hideAgentLabel | `string` | no | `'Hide the agent panel'` | Accessible name of the agent-pane toggle while the pane is open. Defaults to "Hide the agent panel". |
| closeAgentLabel | `string` | no | `'Close the agent panel'` | Accessible name of the agent pane's own close button, and of the scrim that closes the pane's bottom sheet. Defaults to "Close the agent panel". |
| showArtifactLabel | `string` | no | `'Show the artifact panel'` | Accessible name of the artifact-panel toggle while the panel is closed. Defaults to "Show the artifact panel". |
| hideArtifactLabel | `string` | no | `'Hide the artifact panel'` | Accessible name of the artifact-panel toggle while the panel is open. Defaults to "Hide the artifact panel". |
| closeArtifactLabel | `string` | no | `'Close the artifact panel'` | Accessible name of the scrim that closes the artifact panel's bottom sheet. Defaults to "Close the artifact panel". |
| placementLabel | `string` | no | `'Chat position'` | Accessible name of the Chat position menu's button, and the heading of its group. Defaults to "Chat position". |
| enterFullscreenLabel | `string` | no | `'Enter full screen'` | Accessible name of the expand toggle in panel view. Defaults to "Enter full screen". |
| exitFullscreenLabel | `string` | no | `'Exit full screen'` | Accessible name of the expand toggle in full-screen view. Defaults to "Exit full screen". |
| closeLabel | `string` | no | `'Close chat'` | Accessible name of the header's close button. Defaults to "Close chat". |
| openThreadsLabel | `string` | no | `'Open the chat history'` | Accessible name of the header button that opens the chat-history sheet on a narrow host. Defaults to "Open the chat history". |
| closeThreadsLabel | `string` | no | `'Close the chat history'` | Accessible name of the scrim that closes the chat-history sheet. Defaults to "Close the chat history". |
| modelPickerLabel | `string` | no | `'Choose a model'` | Accessible name of the composer's model picker. Defaults to "Choose a model". |
| sendLabel | `string` | no | `'Send'` | Accessible name of the composer's send button. Defaults to "Send". |
| copyResponseLabel | `string` | no | `'Copy response'` | Accessible name of a reply's copy button. Defaults to "Copy response". |
| copiedResponseLabel | `string` | no | `'Copied'` | Accessible name of a reply's copy button once the copy has landed. Defaults to "Copied". |
| copiedAnnouncementLabel | `string` | no | `'Copied to clipboard'` | What screen readers hear once a reply has been copied. Defaults to "Copied to clipboard". |
| goodResponseLabel | `string` | no | `'Good response'` | Accessible name of a reply's thumbs-up button. Defaults to "Good response". |
| badResponseLabel | `string` | no | `'Bad response'` | Accessible name of a reply's thumbs-down button. Defaults to "Bad response". |
| followupsLabel | `string` | no | `'Follow-up questions'` | Accessible name of the follow-up question row under a finished answer. Defaults to "Follow-up questions". |
| pastedTextLabel | `string` | no |  | The name a long paste's tile wears in the composer and the sent message. Defaults to "Pasted text". |
| reasoningLabel | `((durationSeconds: number) => string)` | no |  | The reasoning disclosure's summary once the thinking is over, given the seconds it took when known. Defaults to "Thought for <n>s", or "Thought process" with no duration. |
| awaitingApprovalLabel | `string` | no |  | A reply's status line while a card in it waits on the reader's Confirm. Defaults to "Waiting for approval". |
| composerLabels | `Pick<ComposerProps, "aria-label" \| "attachmentTileLabels" \| "attachLabel" \| "dropLabel" \| "filesLabel" \| "formatFileAnnouncement" \| "formatMentionAnnouncement" \| "stopLabel">` | no |  | The composer's words, over Composer's English defaults (its `*Label` props, `attachmentTileLabels` included). The send button's name is `sendLabel`. |
| attachmentDropZoneLabels | `Pick<AttachmentDropZoneProps, "label">` | no |  | The drop overlay's headline when a file is dragged over the chat with attachments on, over AttachmentDropZone's "Drop files to attach". Its second line is `attachHint`. |
| renderAttachmentPreview | `((item: AttachmentItem) => ReactNode)` | no |  | Draws a sent file in the viewer its tile opens, in place of the built-in view: a document renderer of the host's own, a spreadsheet. Return nothing to keep the built-in view, which shows pictures, pasted text, and a PDF or a text file that carries a `fileUrl`. |
| onAttachmentDownload | `((item: AttachmentItem) => void)` | no |  | Called with a sent file when the viewer's Download is pressed. Its presence renders the button. |
| attachmentGroupLabels | `Pick<AttachmentGroupProps, "label" \| "showMoreLabel" \| "showLessLabel" \| "attachmentTileLabels" \| "attachmentViewerLabels">` | no |  | The words of the files on a sent message, over AttachmentGroup's English defaults: the list's name ("Attachments"), the overflow buttons ("Show 3 more", "Show fewer"), the tiles' status lines (`attachmentTileLabels`) and the viewer a pressed file opens in (`attachmentViewerLabels`). |
| chatThreadLabels | `Pick<ChatThreadProps, "aria-label" \| "ariaLabel" \| "jumpLabel">` | no |  | The conversation's names, over ChatThread's English defaults: the scrolling region ("Conversation", as `aria-label`; the deprecated `ariaLabel` still works) and the scroll-to-latest control ("Scroll to the latest message"). |
| modelPickerLabels | `Pick<ModelPickerProps, "placeholder" \| "listLabel">` | no |  | The model picker's words, over ModelPicker's English defaults: the open list's name ("Model") and the trigger's text when nothing is selected ("Choose a model"). The trigger's own name is `modelPickerLabel`. |
| artifactPanelLabels | `Pick<ArtifactPanelProps, "collapseLabel" \| "closeLabel" \| "expandLabel" \| "previewLabel" \| "codeLabel" \| "viewLabel" \| "codeBlockLabels">` | no |  | The artifact panel's words, over ArtifactPanel's English defaults: the view switch ("Preview", "Code", "Artifact view"), the expand and close buttons ("Expand the artifact", "Collapse the artifact", "Close the artifact") and the code view's CodeBlock (`codeBlockLabels`). |
| agentRailLabels | `Pick<AgentRailProps, "tabsLabel">` | no |  | The agent pane's words, over AgentRail's English defaults: the tab strip's name ("Agent views"). The pane's close is `closeAgentLabel`. |
| questionCardLabels | `Partial<QuestionCardLabels>` | no |  | The words of a question card a reply ends in, over QuestionCard's English defaults: the step count ("1 of 3"), the buttons ("Back", "Next", "Send", "Skip"), the records ("Skipped", "Not answered", "(chosen)"), the pick lines ("Choose one") and the "Something else" row. |
| questionSummaryLabels | `Pick<QuestionSummaryProps, "missingLabel">` | no |  | The words of a sent set of answers, over QuestionSummary's English default: what stands in for a question left without an answer ("No answer"). |
| codeBlockLabels | `(Pick<CodeBlockProps, "copyLabel" \| "copyText" \| "copiedLabel"> & { codeLabel?: ((language: string) => string); })` | no |  | The words of a reply's fenced code, over CodeBlock's English defaults: the copy button ("Copy code", "Copy", "Copied"), and the code region's name, given the fence's language ("Code: bash", or "Code" with none). |
| promptSuggestionsLabels | `Pick<PromptSuggestionsProps, "chosenLabel">` | no |  | The follow-up row's words, over PromptSuggestions' English default: the hidden text read after the sent suggestion ("(chosen)"). The row's name is `followupsLabel`. |

## ChatProvider props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| transport | `ChatTransport` | no |  | Where the conversation goes. Defaults to the fetch transport against `endpoint`, carrying the visitor's model pick. A script from `scriptChat()` runs the widget with no backend at all. |
| wrapTransport | `((base: ChatTransport) => ChatTransport)` | no |  | Wraps the default transport instead of replacing it: handed the fetch transport, which carries the reader's model pick and `getContext`, it returns the transport the chat uses, so a host can add to the stream (a card the reply opens with, a log) and keep that wiring. Pass a stable function, declared outside the component or memoised, that reads what it needs when it runs rather than from render. Ignored with a `transport`. |
| pageActions | `Record<string, (input: unknown, action: ChatPageAction) => void>` | no |  | What the page does when a reply sends an `action` event, by the action's `name`: go to a page, set a table's view, open a tab. Each runs once, as the event arrives, never again on a redraw. The input came from the model, so a handler checks it before acting on it. A name with no handler is ignored, with a warning in development. |
| endpoint | `string` | no | `'/api/chat'` | The endpoint the default transport posts to. |
| getContext | `(() => string \| null)` | no |  | What the default transport sends as the request's context, read at each send: the page by default (`window.location.pathname`). A host whose chat follows more than the page (a highlight, a selection) returns its own string, which its handler's `sanitiseContext` checks. Pass a stable function (one that reads the latest state itself), since a new one makes a new transport. A `transport` carries its own; the follow-ups still read this one. While the widget's `context` is set, each message keeps the value read at its send, for the handler's `messageContext`. |
| sendControls | `boolean` | no | `true` | Send the controls on the reader's screen with each message, so the assistant of a handler given an `app` or a `screen` can set any of them: a table's filters, the look, a panel. They are the ones registered under an `AppControlsProvider`; with none there is nothing to send. They go with the default transport only: a host that passes its own `transport` sends what it chooses. A handler with neither ignores them. Defaults to true; a host that sends them in its own `getContext` turns it off. |
| followReader | `boolean` | no | `true` | Under a ReaderFocusProvider, send what the reader points at (ticked rows, a highlight, the open record) with each request and name it on the composer. On by default; turn it off for a host that words and sends the focus itself. A `transport` of the host's own carries none. |
| defaultPlacement | `ChatPlacement` | no | `'right'` | The seat the panel opens in. |
| placements | `ChatPlacement[]` | no |  | The seats the panel may take, which the position menu offers in the roster's order; a panel in a seat left out moves to the first seat in this list. Empty or left out, all three. |
| followups | `string \| false \| FollowupsSource` | no | `'/api/chat/followups'` | Where follow-up questions come from after an answer commits: a source function, an endpoint for the built-in fetcher, or `false` for none: with `false` no chips show under an answer at all, not even the written `fallbackFollowups`. Defaults to the fetcher against `/api/chat/followups`. |
| fallbackFollowups | `readonly string[]` | no | `[ 'Can you say more about that?', 'What should I do next?', 'Where can I read more?', 'Can you give an example?', 'What are the alternatives?', ]` | The written questions offered when the source returns none or fails. Unused when `followups` is `false`. |
| feedback | `string \| false \| FeedbackSink` | no | `'/api/chat/feedback'` | Where a thumbs verdict goes: a sink function, an endpoint for the built-in poster, or `false` to hide the thumbs. Defaults to the poster against `/api/chat/feedback`. Thumbs only ever show on a turn the server logged (one with an exchange id). |
| renderers | `ChatCardRenderers` | no |  | Draws `card` events by kind. |
| changeCopy | `Partial<AppChangeCardCopy>` | no |  | Replacement words for the cards an app's changes are drawn on (rift-ds/app), merged over the English defaults. Pass a stable object. |
| artifactRenderers | `ChatArtifactRenderers` | no |  | Draws an artifact's preview by kind, for artifacts that are live React content rather than a document or a URL. |
| renderLink | `ChatLinkRenderer` | no | `(props) => <DefaultChatLink {...props} />` | Renders a same-site link in an answer. The default renders through the nearest LinkProvider's link component, else a plain anchor; passing this wins over both. |
| isInternalHref | `((href: string) => boolean)` | no | `(href: string) => INTERNAL_PATH.test(href)` | Which hrefs in an answer become links. Everything else renders as text. |
| threads | `ThreadsOptions` | no |  | Seeds the thread lifecycle behind the `threads` and `tabs` slots. |
| placeholders | `Partial<ChatPlaceholderCopy>` | no |  | Replacement copy for the words the hook writes itself, merged over the English defaults: the status line of a reply that has not started ("Thinking") and the placeholder replies for an empty, stopped or failed turn. |

## ChatLauncher props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| label | `string` | no | `'Ask'` | The floating button's text. |
| icon | `string \| ReactNode` | no | `'forum'` | The button's icon: a Material Symbol name, or a custom element (a brand mark) drawn in the icon slot. |
| summary | `(AiButtonSummary & { chips?: { id: string; label: string; prompt: string; }[]; })` | no |  | A TLDR panel the button summons on hover: a pre-written summary and prompt chips. A tapped chip opens the chat and sends the chip's `prompt`. The launcher hands it to the closed button's AiButton, which opens the panel on pointer hover; it does no device or hydration gating of its own, so a host that wants the panel on hover-capable devices only, or kept out of server HTML, passes `summary` only there. |
| hidden | `boolean` | no | `false` | Render nothing at all: for routes that carry no chrome. Note: not the native `hidden` attribute, which keeps an element mounted and only hides it; the launcher unmounts its button and panel, and spreads no native attributes. |
| fab | `boolean` | no | `true` | Whether the closed launcher shows its floating button. Defaults to true. `false` keeps the panel and drops only the button, for a host that opens the chat from a control of its own, such as an AiButton in its top bar: that control calls `setOpen(true)` from `useChatWidget()` and sets `returnFocusRef.current` to itself, so closing the panel hands focus back. It also calls `preloadChatWidget` on hover and focus, as the floating button does. |
| reserveSpace | `boolean` | no | `false` | Keeps room at the end of the page for the floating button, so nothing is left under it once the page is scrolled to its end. Inside an AppLayout, or after one, the layout keeps the room at the foot of its own content; anywhere else the launcher takes it where it is mounted, after the page. There is none while the button is not showing. Defaults to false, for a host that makes its own room or hides the button itself. |
| panelId | `string` | no | `'ds-chat-panel'` | The panel's DOM id, for a host control's `aria-controls`. |
| hostAttribute | `string \| false` | no | `'data-chat'` | The attribute the launcher writes on `<html>` to say how the panel sits (`docked`, `docked-left`, `takeover`), so the host's stylesheet can pad the page beside it. On a phone the launcher hides the page behind the panel itself. `false` writes none and leaves the page alone at every width, but for the room `reserveSpace` asks for. |
| panelLabel | `string` | no | `'Chat'` | Accessible name for the panel. |
| aiButtonLabels | `Pick<AiButtonProps, "dismissLabel" \| "summaryRegionLabel" \| "suggestionsLabel">` | no |  | The words of the floating button's summary panel, over AiButton's English defaults: the panel's name, given the summary's title ("Summary: <title>"), its dismiss button ("Dismiss summary") and its chips' group ("Suggested prompts"). |
| loadingLabel | `string` | no | `'Loading chat'` | Accessible name of the spinner the panel shows while the chat's code is still arriving: the panel was opened before the preload finished, or the visitor asked to save data and nothing was preloaded. |
| widget | `Omit<ChatWidgetProps, "compact" \| "fullscreenEnabled" \| "placementEnabled" \| "phone">` | no |  | Everything the widget takes. The launcher sets the responsive ones itself. |
| children | `ReactNode` | no |  | Rendered inside the panel after the widget: for a host's extra chrome. |
| surface | `"flush" \| "inset" \| "raised"` | no | `'raised'` | How the docked panel sits on the page. `raised` (the default) is a glass card with the floating shadow, inset by `--ds-chat-inset`. `inset` is AppLayout's `inset` content surface beside it, solid on the app surface colour with the same raised edge (the hairline and the floating shadow), no blur, and the `--ds-shell-inset` gap. The overlay below the dock threshold takes the same gap but keeps its shadow, since it still covers the page; the floating card and the takeover keep their own look. `flush` is the flush shell's dock: full height and edge to edge on the content's crisp surface, a hairline on its inner edge and nothing raised, with the page's room the panel's width alone (no gap); beside AppLayout's flush app bar its header row sits on the bar's line. Only the dock is flush: the overlay, the floating card and the takeover keep the raised card. |

## ChatThreads props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| overlay | `boolean` | yes |  | Set when a custom `threads` slot seats this rail in the widget's slide-over sheet, where it draws itself expanded; the built-in rail takes its form from the widget. |
| close | `() => void` | yes |  | Closes that sheet; a no-op elsewhere. |
| logo | `ReactNode` | no |  | The brand row's mark. Defaults to a generated pixel avatar seeded by `logoText`. |
| logoText | `string` | no |  | The brand row's text, beside the mark while the rail is expanded. |
| profile | `ChatThreadsProfile` | no |  | The signed-in person, shown at the rail's foot; with `actions`, an account card that opens the account's menu. |
| footerSlot | `ReactNode` | no |  | Rendered in the rail's footer above the profile row: a theme toggle, a link out. Fades out while the rail is collapsed. |
| collapsibleSections | `boolean` | no | `false` | Let the reader fold the projects, each labelled history group and the host's `sections` under their headings. Every section starts open. |
| collapsedSections | `string[]` | no |  | Controlled list of folded sections: `projects`, then each group or section by `id` (else its heading). |
| defaultCollapsedSections | `string[]` | no |  | Sections folded at first (uncontrolled), keyed as `collapsedSections` is. |
| onCollapsedSectionsChange | `((collapsedSections: string[]) => void)` | no |  | Fires with the new list of folded sections. |
| footerAction | `ReactNode` | no |  | Rendered below the profile row, such as a full-width Button back to an index. It fades out while the rail is collapsed. |
| footerButton | `AppSidebarFooterButton` | no |  | A button at the rail's foot, below the profile: full width when expanded, icon-only with a tooltip when collapsed (AppSidebar's `footerButton`). |
| collapsedFooterSlot | `ReactNode` | no |  | Rendered in the rail's footer while it is collapsed, in `footerSlot`'s place: the same controls at their smallest, stacked on the rail's axis, crossfading with the full form. |
| sections | `AppSidebarSection[]` | no |  | The host's own sections after the history, in AppSidebar's shape, as the app rail takes them: a section of setting rows (Appearance) seated at the rail's foot with `placement: 'end'`, whose rows open their choices as a dropdown from the row with an item's `subNav: 'menu'` (or in the side panel beside the rail without it) and drill in on the drawer. |
| drawerTopEntries | `DrillMenuEntry[]` | no |  | Rows above the sections in the drawer, in DrillMenu's shape, such as a workspace switcher that drills into its choices. |
| drawerBottomEntries | `DrillMenuEntry[]` | no |  | Rows after the sections in the drawer, in DrillMenu's shape. |
| collapsible | `boolean` | no | `true` | Whether the rail can collapse to its icon strip. |
| defaultExpanded | `boolean` | no | `false` | Whether the rail starts expanded. Defaults to `false`: it starts collapsed to its icon strip. The drawer, and a rail that is not `collapsible`, always show expanded. |
| historyLabel | `string` | no | `'Chat history'` | Accessible name of the history inside the rail. |
| railLabel | `string` | no | `'Chats'` | Accessible name of the rail's navigation landmark. |
| threadPanelLabels | `Pick<ThreadPanelProps, "statusLabels" \| "collapseLabel" \| "expandLabel" \| "pinnedLabel" \| "threadMenuLabel" \| "renameLabel" \| "projectsLabel" \| "newProjectLabel">` | no |  | The words the rail writes, merged over their English defaults: the spoken pin and status text ("Pinned", "Working"…), each row's menu trigger ("Thread options"), the rename field ("Rename thread"), the projects heading and its add button ("Projects", "New project"), and the collapse toggle ("Collapse the panel", "Expand the panel", which reach the rail; `railLabels` wins over them). The history's own name is `historyLabel`. |
| railLabels | `Pick<AppSidebarProps, "collapseLabel" \| "closeLabel" \| "expandLabel" \| "profileMoreLabel" \| "menuLabel" \| "drawerBackLabel" \| "drawerOverviewLabel">` | no |  | The words the rail's shell writes, merged over AppSidebar's English defaults: the collapse toggle, the drawer's close button ("Close navigation"), its menu and back rows ("Menu", "Back to …", "… overview") and the profile's more button ("Profile options"). |
| actionLabels | `Partial<Record<"pin" \| "unpin" \| "rename" \| "delete", string>>` | no |  | The rows of each thread's menu, by action; a key left out keeps its English. Defaults to "Pin", "Unpin", "Rename" and "Delete". |

## ChatTabs props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| ariaLabel | `string` | no | `'Open chats'` | Accessible name for the tab strip. |
| closeLabel | `string \| ((title: string) => string)` | no | `'Close chat'` | Accessible name of each tab's close button. A string is followed by a colon and the tab's title; a function is given the title and returns the whole name. Defaults to "Close chat". |
| statusLabels | `Partial<Record<ThreadTabStatus, string>>` | no |  | Spoken text for each tab's status, merged over ThreadTabs' English defaults (Working, Unread, Needs input, Failed). |

## ChatWelcome props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| logo | `string \| ReactNode \| null` | no | `null` | A mark over the greeting: an image src, or a node drawn as given, such as an inline SVG that reads the theme's tokens. Null (the default) shows none. |
| showGreeting | `boolean` | no | `true` | Show the time-of-day greeting over the tagline. On by default. |
| greetings | `Partial<GreetingCopy>` | no |  | The greeting for each part of the visitor's day; a key left out keeps its English. Defaults to "Good morning", "Good afternoon" and "Good evening". |
| tagline | `string \| ((greeting: string) => string)` | no | `'How can I help you today?'` | The large line under the greeting. An empty string leaves the line out. A function is handed the time-of-day greeting and returns the line, so the greeting can be the large line (`(greeting) => greeting`) or part of it; pair it with `showGreeting={false}` so the greeting is not said twice. Defaults to "How can I help you today?". |
| description | `ReactNode` | no |  | A paragraph under the tagline, in the body face: what the assistant can do, in a sentence or two. None by default. |
| align | `"center" \| "start"` | no | `'start'` | How the mark, greeting, tagline and paragraph align: `start` (the default) holds them to the leading edge, `center` centres them. |

## ChatAgentPane props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| profile | `AgentRailProfile` | yes |  | The agent this pane belongs to: the portrait block at the top. |
| tabs | `AgentRailTab[]` | yes |  | The panes, in display order: activity, approvals, automations, personalisation, or whatever the agent has. |
| value | `string` | no |  | The tab on stage, when the host owns the state; otherwise the pane keeps its own, seeded from `defaultValue`. |
| defaultValue | `string` | no |  | The tab on stage first when the pane keeps its own state. Defaults to the first tab. |
| onValueChange | `((id: string) => void)` | no |  | Fires with the chosen tab's id. |
| activeTab | `string` | no |  | Legacy name for `value`. Deprecated: Use `value` instead. |
| onTabChange | `((id: string) => void)` | no |  | Legacy change callback; fires alongside `onValueChange`. Deprecated: Use `onValueChange` instead. |
| overlay | `boolean` | yes |  | The widget seated the pane as a bottom sheet, where it fills the width instead of holding its own column. |
| onClose | `(() => void)` | no |  | Fires from the pane's own close button, a cross in its top trailing corner. Omit for a pane with no close of its own. |
| closeLabel | `string` | no | `'Close the agent panel'` | Accessible name of the pane's own close button. Defaults to "Close the agent panel". |
| agentRailLabels | `Pick<AgentRailProps, "tabsLabel">` | no |  | The words the AgentRail writes, merged over its English defaults: the tab strip's name ("Agent views"). |

## ChatArtifactPane props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| artifact | `ChatArtifact \| null` | yes |  | The artifact on stage, or null for the empty state: the panel opened before the conversation has made anything. |
| expanded | `boolean` | no |  | Whether the widget is showing the pane at its expanded size. |
| onExpandedChange | `((expanded: boolean) => void)` | no |  | Fires with the next state from the expand toggle; omit where the seat has one size. |
| onClose | `(() => void)` | no |  | Fires from the pane's close button; omit where another control closes the seat. |
| emptyPanelTitle | `string` | no | `'Artifacts'` | The panel's title while nothing is on stage. Defaults to "Artifacts". |
| emptyTitle | `string` | no | `'Nothing here yet'` | The empty state's heading. Defaults to "Nothing here yet". |
| emptyDescription | `string` | no | `'What the chat makes for you, like a dashboard or a page, opens in this panel.'` | The empty state's description. Defaults to "What the chat makes for you, like a dashboard or a page, opens in this panel." |
| artifactPanelLabels | `Pick<ArtifactPanelProps, "collapseLabel" \| "closeLabel" \| "expandLabel" \| "previewLabel" \| "codeLabel" \| "viewLabel" \| "codeBlockLabels">` | no |  | The words the ArtifactPanel writes, merged over its English defaults: the view switch's segments and name ("Preview", "Code", "Artifact view"), the expand toggle and close button's names ("Expand the artifact", "Collapse the artifact", "Close the artifact"), and the code view's copy button and region (`codeBlockLabels`). |

## ChatArtifactCard props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| artifact | `ChatArtifact` | yes |  | The artifact this tile stands for. |

## ScreenReceipt props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| line | `ReactNode` | yes |  | What was done, on one line: "Navigated to Accounts", "Theme changed to Signal". It takes a second line when the row is short of room, so the name it ends on is never cut. |
| label | `string` | yes |  | The same in plain words, the row's name for a screen reader. |
| swatch | `string` | no |  | A colour that stands for the value named, as a CSS colour: drawn as a swatch after the line. A theme's own, say. |
| action | `ReactNode` | no |  | The one way back, at the row's end: a compact tertiary Button (the page they left, Undo) whose press acts at once and is then sent as the person's message. |

## PageOpenedCard props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| title | `string` | yes |  | The page they were taken to, as a person reads it. Replaces the native `title` attribute. |
| path | `string` | yes |  | Its path, which the title links to through the app's own router (LinkProvider). |
| back | `ReactNode` | no |  | The way back, at the row's end: a compact tertiary Button reading the page they left, behind a back arrow (`back` in AppChangeCardCopy). Leave it out when there is nowhere to return to. |
| copy | `Partial<Pick<AppChangeCardCopy, "opened">>` | no |  | Replacement words, over the English ones: `opened` is the line, and the page's name inside it becomes the link. |

## Types

### AgentRailProfile

```ts
interface AgentRailProfile {
  /** The agent's display name, shown under the portrait; also seeds the Avatar's initials. */
  name: string;
  /** The portrait's image src, handed to an `lg` Avatar. Without one the rail draws its own agent mark instead, since initials would claim a person. Ignored when `avatar` is given. */
  avatarSrc?: string;
  /** Replaces the default portrait with a custom element — a hero portrait, an illustrated mark. */
  avatar?: React.ReactNode;
  /** A short line under the name, e.g. "Connected". Renders with a leading status dot. */
  status?: React.ReactNode;
  /** Which status role the dot under the name takes. */
  statusTone?: 'positive' | 'info' | 'warning' | 'error' | 'neutral';
  /** Fires when the portrait's edit affordance is pressed. The pencil renders only when this is given. */
  onEdit?: () => void;
  /** Accessible name for the portrait's edit affordance. */
  editLabel?: string;
}
```

### AgentRailProps

The props of AgentRail: `get_component("AgentRail")`.

### AgentRailTab

```ts
interface AgentRailTab {
  /** Stable identifier: `value` matches against it and `onValueChange` reports it. */
  id: string;
  /** The tab's label, shown beside its icon and used as the pane's accessible name. */
  label: string;
  /** Leading icon on the tab — Material Symbol name (string) or custom element (ReactNode). Give every tab one and a squeezed rail can fall back to icons alone; give none and it keeps the labels. */
  icon?: string | React.ReactNode;
  /** The pane rendered while this tab is active. */
  content?: React.ReactNode;
  /** Whether the tab is selectable. */
  disabled?: boolean;
}
```

### AiButtonProps

The props of AiButton: `get_component("AiButton")`.

### AiButtonSummary

The content of AiButton's summary panel.

```ts
interface AiButtonSummary {
  /** Overline label above the title. */
  overline?: string;
  /** Title line — usually the page or subject being summarized. */
  title: string;
  /** Small caption beside the overline, e.g. a reading time. */
  caption?: string;
  /** The pre-written summary the panel reveals. */
  text: string;
  /** Prompt chips under the summary; a tap reports through `onSummarySuggestion`. */
  suggestions?: PromptSuggestion[];
}
```

### AppChangeCardCopy

The words the cards use, each with an English default. A button's words are
the destination or the action alone, behind its icon, with no verb in front:
"Orders" and "Permissions", never "Go to Orders" or "Open Permissions". What
a press says as the person's message is a sentence of its own (`sayOpen`,
`sayOpenPermissions`, `sayBack`), so the button stays short.

```ts
interface AppChangeCardCopy {
  /**
   * The question an action on Ask first used to open with, on a card of its own.
   * @deprecated Not shown: an action on Ask first goes straight to the change's own card.
   */
  askTitle: (assistant: string, action: string) => string;
  /**
   * The words under that question.
   * @deprecated Not shown, as `askTitle`.
   */
  askDetail: string;
  /** The title of the card that stands in for a change the person blocked. */
  blockedTitle: (action: string) => string;
  /** Under it: nothing changed, and where the setting is. */
  blockedDetail: string;
  /** Blocked because it does the work of another action that is. */
  blockedByDetail: (other: string) => string;
  /** Its status, on the badge at its title's end. */
  blocked: string;
  /** The way to the Permissions page (`permissionsPath` in `defineApp`), as its button reads: the page's name. */
  openPermissions: string;
  /** What that press says, as the person's message. */
  sayOpenPermissions: string;
  /** What the status badge says on the card of a change made with nothing asked. */
  made: string;
  /** The question on a change that waits on its permission, about the change itself. Allowing it is the confirm. */
  askChange: (title: string) => string;
  /** The same question where the action says what it would do in its own words (`wording.ask` on the action): given the assistant's name and those words, "Allow Rift AI to refund ORD-1019956?". */
  askChangeAs: (assistant: string, what: string) => string;
  /** Under it, beside what the change does: what Always allow would stop. */
  askChangeDetail: (action: string) => string;
  /** The answer that makes this one, and leaves the next to ask again. */
  once: string;
  /** The answer that makes this one, and the next ones at once. */
  always: string;
  /** The answer that turns this one down. The next still asks. */
  refuse: string;
  /**
   * The answer that left a block as it was.
   * @deprecated Not shown: a block is lifted on the Permissions page alone.
   */
  keepBlocked: string;
  /** What each answer leaves on its card. `keepBlocked` is no longer shown. */
  answered: { once: string; always: string; refuse: string; keepBlocked: string };
  /** What each press says, as the person's message. `once` and `refuse` are no longer sent: allowing a change says `confirm`, and Don't allow says `dismiss`. */
  say: { once: (action: string) => string; always: (action: string) => string; refuse: (action: string) => string; confirm: (title: string) => string; dismiss: string; undo: string; };
  /** A change that can never be undone says so before it is allowed. */
  irreversible: (reason: string) => string;
  /** The question on several changes that wait on one answer. */
  askChanges: (count: number) => string;
  /** The title of the card for several changes of which some are blocked. */
  blockedSteps: (blocked: number, count: number) => string;
  /** The page receipt's one line: "Navigated to Orders". The page's name inside it becomes the link. */
  opened: (title: string) => string;
  /**
   * The label of the page receipt's from and to.
   * @deprecated Not shown: the page receipt is one row, with no from and to.
   */
  page: string;
  /** The page receipt's way back, as its button reads: the page they left, behind a back arrow. */
  back: (title: string) => string;
  /** What that press says, as the person's message. */
  sayBack: (title: string) => string;
  /**
   * The title of a control's receipt when it named no value.
   * @deprecated The receipt is one row that says the value: `controlSetTo`.
   */
  controlSet: (label: string) => string;
  /** The receipt for one control the assistant set, on its one row: the control and what it reads now. */
  controlSetTo: (label: string, value: string) => string;
  /** A control asked to be set to what it already reads, given its name and the value: "Density is already Compact". Nothing changed, so the row has no Undo. */
  controlAlready: (label: string, value: string) => string;
  /** The control receipt's title when the page would not take the value. */
  controlNotSet: (label: string) => string;
  /** What several controls set together are called as a group, for a screen reader: each is its own row. */
  controlsSet: (count: number) => string;
  /** The control receipt's Undo. */
  undo: string;
  /** What Undo says for a control that goes back to a value, as the person's message. */
  sayUndoControl: (label: string, before: string) => string;
  /** What Undo says for a control that goes back to empty. */
  sayClearControl: (label: string) => string;
  /** How an empty value reads on a control's receipt. */
  empty: string;
  /** The receipt for several controls of one thing set together (a table's filter and sort), given what they are parts of: "Orders table updated". */
  viewChanged: (group: string) => string;
  /** What its one Undo says, as the person's message. */
  sayUndoView: (group: string) => string;
  /** The way from a chart to the rows it counts, given what they are called: its button, which reads as their name ("Orders"), and what the press says. */
  showRows: (noun: string) => string;
  /** What that press says, as the person's message. */
  sayShowRows: (noun: string) => string;
  /**
   * What joined the settings one Undo named when several went back in one message.
   * @deprecated Not used: each control set has its own row and its own Undo.
   */
  sayJoin: string;
  /** The receipt for a change the assistant took back when asked in words: its title, and its status. */
  undoneTitle: (title: string) => string;
  /** What that receipt's status badge says. */
  undone: string;
  /** The way from a change's card to the record it made or changed, as its button reads: the record's own name. */
  open: (title: string) => string;
  /** What that press says, as the person's message. */
  sayOpen: (title: string) => string;
  /** The way from a made change's card to its line on the Activity page, as its button reads. */
  activity: string;
  /** What that press says, as the person's message. */
  sayActivity: string;
}
```

### AppShellSize

The row-control scale an app shell's chrome is drawn at: `default` is 40px, `compact` 32px.

```ts
type AppShellSize = 'default' | 'compact';
```

### AppSidebarFooterButton

The rail's optional bottom button (`footerButton`), such as a way back out of the app.

```ts
interface AppSidebarFooterButton {
  /** Its text on the expanded rail and in the drawer, and its accessible name and tooltip on the collapsed rail. */
  label: string;
  /** A Material Symbol name, beside the label when expanded and the whole button when collapsed. */
  icon: string;
  /** Where it goes: renders a link through the rail's link component. */
  href?: string;
  /** What pressing it does. */
  onClick?: () => void;
}
```

### AppSidebarItem

Declared by AppSidebar: `get_component("AppSidebar")`.

### AppSidebarProps

The props of AppSidebar: `get_component("AppSidebar")`.

### AppSidebarSection

```ts
interface AppSidebarSection {
  /** The heading above the group. Optional for a single section and for the first; with more than one, give the rest their heading, so every group the gaps set apart is named. A section with `content` may name its own groups instead */
  category?: string;
  /** Nav items in this section. Pass an empty list for a section that is all `content` */
  items: AppSidebarItem[];
  /** Stable identity for the section's fold state, the key `collapsedSections` lists. Defaults to `category`; set it when the heading is translated or may change, or two headings share their text */
  id?: string;
  /**
   * The section's own content after its rows, for a rail whose content is
   * more than destinations (a chat's history). On the expanded rail it sits
   * under the section's fold, at the rail's expanded width; the collapsed
   * rail, which has no room for it, folds it away; in the drawer it follows
   * the section's rows on the first level. A function is told where it is
   * drawn, so its rows can close the drawer.
   */
  content?: React.ReactNode | ((context: AppSidebarSectionContext) => React.ReactNode);
  /** A button in the section's heading on the expanded rail, and a row after the section's rows in the drawer, such as a project list's add */
  action?: AppSidebarSectionAction;
  /**
   * Where the section sits on the rail: `start` stacks it under the ones before
   * it, from the top; `end` seats it at the foot of the rail, above the footer,
   * so controls (an Appearance group, say) stand apart from the pages. List end
   * sections last: they keep their order and stack upward from the foot. On a
   * rail too short for both, the gap closes and the rail's rows scroll as one list,
   * and the phone drawer lists every section in order.
   * @default 'start'
   */
  placement?: 'start' | 'end';
}
```

### AppSidebarSectionAction

Declared by AppSidebar: `get_component("AppSidebar")`.

### AppSidebarSectionContext

Declared by AppSidebar: `get_component("AppSidebar")`.

### ArtifactPanelProps

The props of ArtifactPanel: `get_component("ArtifactPanel")`.

### AttachmentDropZoneProps

The props of AttachmentDropZone: `get_component("AttachmentDropZone")`.

### AttachmentGroupProps

The props of AttachmentGroup: `get_component("AttachmentGroup")`.

### AttachmentItem

One attachment as the family passes it around: what a tile draws, what a
group lays out, and what `useAttachments` keeps. Plain data, so it
serialises and crosses the server boundary; the `File` itself stays with
whoever owns the upload.

```ts
interface AttachmentItem {
  /** Stable identity, unique within its list. */
  id: string;
  /** File name, extension included. */
  name: string;
  /** What kind of file it is. */
  kind: FileKind;
  /**
   * Short label on the file's type mark, replacing the one derived from its
   * kind and extension (`getFileTypeLabel`: "PDF", "DOC", the extension, or
   * "FILE"), wherever the family draws the mark: the tile, a lone picture's
   * badge, the viewer and a composer's queue. Set it to localise the mark or
   * to name a format the derivation does not know.
   */
  typeLabel?: string;
  /** Size in bytes. */
  size?: number;
  /** Mime type, when the source reported one. */
  mimeType?: string;
  /** Where the file is in its life. */
  status: AttachmentStatus;
  /** Upload progress, 0 to 100, while `status` is `uploading`. */
  progress?: number;
  /** Why it failed, while `status` is `error`. */
  error?: string;
  /** Image that fills the tile: an object URL for a picture, or a
      host-rendered first page for a document. */
  previewSrc?: string;
  /** Alt text for the preview. Defaults to the name. */
  previewAlt?: string;
  /** Full-size image for the viewer, when the preview is a thumbnail.
      Defaults to `previewSrc`. */
  src?: string;
  /** The file itself, for the viewer to show a PDF or a text file in place
      (through DocumentViewer) and for a picture with no `src`. Distinct
      from `src`, which is always an image. */
  fileUrl?: string;
  /** Intrinsic width of the preview, to reserve its shape before it loads. */
  width?: number;
  /** Intrinsic height of the preview. */
  height?: number;
  /** First lines of a pasted block, drawn as the tile's excerpt. */
  excerpt?: string;
}
```

### AttachmentStatus

Where an attachment is in its life: usable, on its way, failed, or gone.

```ts
type AttachmentStatus = 'ready' | 'uploading' | 'error' | 'unavailable';
```

### ChatAgentOptions

What the built-in agent pane shows.

```ts
interface ChatAgentOptions {
  /** The agent's portrait block. Defaults to the widget's title with the widget's `agentStatus` ("Connected" unless set). A profile with neither `avatar` nor `avatarSrc` wears a PixelAvatar seeded by the widget's title, the mark the header toggle wears. */
  profile?: AgentRailProfile;
  /** The panes, in display order. */
  tabs: AgentRailTab[];
  /** Open the pane at mount, where the panel is wide enough to seat it inline. Off by default: the header button opens it. */
  defaultOpen?: boolean;
}
```

### ChatArtifact

Something the chat made that is worth more room than a turn can give it: a
dashboard, a document, a page, a site. It travels as an ordinary card of
kind `ARTIFACT_CARD_KIND`, so any transport that can send a card can send
one; the thread draws it as a tile, and the tile opens the artifact panel
beside the conversation.

```ts
interface ChatArtifact {
  /** Stable identity: the same id reopened is the same artifact. */
  id: string;
  /** The artifact's name, on the tile and in the panel's header. */
  title: string;
  /**
   * How to draw it. `html` frames the `html` document, `url` frames the
   * `url`, `code` shows the `code` alone; any other kind is drawn by the
   * provider's `artifactRenderers`. An unknown kind with no renderer falls
   * back to whichever of `html`, `url` and `code` it carries.
   */
  kind: string;
  /** A quiet line beside the name: what it is, or which version. */
  meta?: string;
  /** A Material Symbol name for the tile and the header. */
  icon?: string;
  /** A complete HTML document, drawn in a sandboxed frame. */
  html?: string;
  /** A page to frame. Only http(s) URLs and same-site paths are framed. */
  url?: string;
  /** The source, offered as the panel's Code view. An `html` artifact offers its document when this is absent. */
  code?: string;
  /** The source's language. */
  language?: string;
  /** Whatever a custom renderer for `kind` expects. Must survive JSON. */
  data?: unknown;
}
```

### ChatArtifactRenderers

Draws an artifact's preview as a React node, keyed by the artifact's
`kind`. A kind with no renderer falls back to the built-in frames.

```ts
type ChatArtifactRenderers = Record<string, (artifact: ChatArtifact) => ReactNode>;
```

### ChatBackdrop

What a chat seated as a page lies on in the flush layout: the solid shell colour, or the glass and a strong blur over what lies behind.

```ts
type ChatBackdrop = 'solid' | 'blur';
```

### ChatCard

Rich content that can cross a network: a kind the host knows how to draw
and the data to draw it from. The provider's `renderers` map turns one
into a React node when the turn renders. A tool can answer with one from
the server handler, and a script can attach one to a reply.

```ts
interface ChatCard {
  /** The renderer key, e.g. "chart" or "plan". Unknown kinds render nothing. */
  kind: string;
  /** Whatever the renderer for `kind` expects. Must survive JSON. */
  data: unknown;
  /** The opening of a reply the host worked out before the model began, such as the readout of a change just confirmed: drawn first under the status line, which stays one row for the whole reply (its trace opens only on request) so the thinking never moves the card. */
  lead?: boolean;
}
```

### ChatCardRenderers

Draws a `card` event's data as a React node. Keyed by the card's `kind`;
a kind with no renderer draws nothing.

```ts
type ChatCardRenderers = Record<string, (data: unknown) => ReactNode>;
```

### ChatContext

What the chat is looking at, as the composer's context note shows it. One
object, so a host whose context follows the reader changes the label, the
line, the icon, the way back and what each sent message carries together.

```ts
interface ChatContext {
  /** What it is called: a page title, "ORD-1000116", "3 orders", a passage. The note says it, and a sent message's chip names it. */
  label: string;
  /** The note's whole line, for a host that words it itself. Defaults to `Looking at “<label>”`. */
  note?: string;
  /** The note's icon: a Material Symbol name, or your own element. Defaults to `description`. */
  icon?: string | ReactNode;
  /** Called by the note's clear button, which appears only when this is set: for a context that can go back to the whole page. Its name is `contextClearLabel`. */
  onClear?: () => void;
  /** Repeat the context above each message sent while it is set, so the thread keeps what each question was about. `true` draws `label` as a compact DocumentChip wearing `icon`; a function, called at the send, draws what it returns. A message sent with files keeps its files there instead. */
  sent?: boolean | (() => ReactNode);
}
```

### ChatEvent

```ts
type ChatEvent =
  /** A live status step: the AgentStatus label, with an optional reasoning trace point. */
  | { type: 'status'; label: string; point?: string }
  /** The model serving this exchange, as a display label ("Sonnet 5").
      The server's per-answer ground truth; kept in state but not rendered
      by the widget today, whose picker follows the `models` offer event. */
  | { type: 'model'; label: string }
  /** What the server is offering right now: the wire value it defaults to,
      and any values the day's budget has locked out. The picker follows
      this: the server owns the default and the lock, the client only
      expresses a preference. */
  | { type: 'models'; default: string; locked: string[] }
  /** A chunk of response text. The first delta ends the thinking phase. */
  | { type: 'delta'; text: string }
  /** The server-side log id for this exchange. Feedback references it, so a
      thumbs verdict can be joined back to the logged question and answer.
      A transport that never sends one hides the thumbs, which is what a
      script does. */
  | { type: 'exchange'; id: string }
  /** Follow-up questions to offer under the finished answer. A transport that
      can produce them yields this before `done`; the fetch transport cannot
      (they are written from the completed answer, so waiting for them would
      hold the turn open) and the provider fetches them after the turn
      commits instead. */
  | { type: 'followups'; items: string[] }
  /** Rich content, as a React node, drawn on the live reply as it arrives
      and kept with the committed turn. Only an in-browser transport can
      yield one (a script, or `injectTurn`); the network form is `card`. */
  | { type: 'content'; node: ReactNode }
  /** Rich content as serialisable data the provider's `renderers` draw,
      on the live reply as it arrives and with the committed turn. The form
      a server can send. */
  | { type: 'card'; card: ChatCard }
  /** Questions the agent asks with answers to pick, drawn under the committed
      turn in place of follow-ups: a turn that asks is never asked about. */
  | { type: 'question'; set: ChatQuestionSet }
  /** Something for the page to do in the browser (go to a page, set a
      table's view, open a tab), run once by the provider's `pageActions` as
      it arrives. Never re-run when the thread redraws or the panel reopens. */
  | { type: 'action'; action: ChatPageAction }
  /** Terminal: the response is complete. */
  | { type: 'done' }
  /** A guardrail response (rate limit, circuit breaker): rendered as a normal assistant message. */
  | { type: 'notice'; text: string }
  /** A failure the user should see, phrased for humans. */
  | { type: 'error'; message: string };
```

### ChatFeedbackVerdict

The thumbs verdict a visitor can give an answer.

```ts
type ChatFeedbackVerdict = 'up' | 'down';
```

### ChatLayout

The three app shell modes a chat can be seated as a page in, AppLayout's and AppSidebar's (`AppSidebarLayout`), named here so the chat draws on the shell recipe without composing the sidebar.

```ts
type ChatLayout = 'flush' | 'floating' | 'inset';
```

### ChatLinkRenderer

How the widget renders a link the model wrote.

```ts
type ChatLinkRenderer = (props: {
  href: string;
  children: ReactNode;
  /** Call on navigation: closes the panel when it covers the page. */
  onNavigate: () => void;
}) => ReactNode;
```

### ChatModelOption

One model the widget can offer in its picker and the server handler can
serve. Shared by both halves so the wire value the client sends is one the
server knows.

```ts
interface ChatModelOption {
  /** Stable wire value: what the picker holds and the client sends. */
  value: string;
  /** The provider's model id the server calls. */
  id: string;
  /** Display name in the picker. */
  label: string;
  /** One line under the name in the picker. */
  description: string;
  /**
   * Whether the model takes adaptive thinking and the effort dial. A model
   * that predates them rejects both, so the handler sends it a plain request.
   */
  adaptiveThinking: boolean;
}
```

### ChatPageAction

A change for the page itself, which lives in the browser where a server
tool cannot reach: navigation, a table's view, the open tab, the theme. A
tool returns it and the handler streams it; the provider runs the
`pageActions` handler of the same `name` once, as the event arrives. The
page owns what each name may do and checks `input` itself, since it came
from the model.

```ts
interface ChatPageAction {
  /** Unique within the conversation: the provider runs each id once. */
  id: string;
  /** Which of the provider's `pageActions` runs it. An unknown name is ignored. */
  name: string;
  /** What the handler is handed. Must survive JSON. */
  input?: unknown;
  /** The reader's own press on a card made it (the way back to a page, Undo), where a reply's did not: a host that makes room for the page on a press reads it. */
  pressed?: boolean;
}
```

### ChatPlaceholderCopy

The copy the hook writes itself: the status line of a reply that has not started, and the reply it shows when a transport ends a turn with nothing to show.

```ts
interface ChatPlaceholderCopy {
  /** A completion that produced no text. */
  empty: string;
  /** The reader stopped the response before any text arrived. */
  stopped: string;
  /** The transport failed before any text arrived. */
  failed: string;
  /**
   * The status line of a reply in flight before the transport reports one of
   * its own. Defaults to "Thinking". Optional so a full object written
   * against the earlier shape still type-checks.
   */
  thinking?: string;
}
```

### ChatPlacement

A panel's seat: a dock edge, or floating free of both.

```ts
type ChatPlacement = ChatSide | 'floating';
```

### ChatQuestion

One question the agent asks: a prompt and the answers on offer. The shape QuestionCard draws.

```ts
type ChatQuestion = QuestionCardQuestion;
```

### ChatQuestionSet

Questions the agent asks at the end of a reply, with the answers it can
list: one question or a short set, each taking one option or several.
The reply's text asks in words too, so a transport or a renderer that
drops the set still leaves a conversation that reads correctly.

```ts
interface ChatQuestionSet {
  /** Stable identity within the conversation. */
  id: string;
  /** Asked one at a time when there is more than one. A set of more than one holds the composer until it is answered or skipped. */
  questions: ChatQuestion[];
}
```

### ChatScreenPress

What a press on a screen receipt already did, sent with the message the
press says: Return took the person to a page, Undo set a control back.
The page does it first, so the reply never does it twice; the server
checks every field, tells the model it is done, and opens the reply with
the receipt of it.

```ts
type ChatScreenPress =
  | { /** The id the page ran it under, which its receipt shares. */ id?: string; /** The path the page opened. */ open: string; /** The path they were on. */ from?: string }
  | { id?: string; /** The control the page set, by its id. */ control: string; /** What it reads now. */ value: string; /** What it read before the press. */ before?: string }
  | { id?: string; /** Several controls the page set together, as one view: each as one control's press has it. */ controls: { control: string; value: string; before?: string }[] };
```

### ChatSelection

A highlight and what it sits in.

```ts
interface ChatSelection {
  /** The highlighted words. */
  text: string;
  /** What the highlight is, read from the page's structure. */
  kind: SelectionKind;
  /** The nearest `data-chat-source`: what the host says the element is. */
  source?: string;
  /** For a heading, the heading itself; otherwise the heading of the section it sits in. */
  heading?: string;
  /** What it sits in: the section's text, the paragraph, the code example, or the row. */
  around?: string;
  /** For a cell, its column's header. */
  column?: string;
  /** For a cell, the first cell of its row, which usually names the row. */
  row?: string;
  /** The link or button the highlight sits on, when it sits on one. */
  control?: SelectionControl;
}
```

### ChatSide

The edge a docked panel takes, and the edge it overlays from below the dock threshold.

```ts
type ChatSide = 'left' | 'right';
```

### ChatTabsProps

The props of ChatTabs: `get_component("ChatWidget", { export: "ChatTabs" })`.

### ChatThreadProps

The props of ChatThread: `get_component("ChatThread")`.

### ChatThreadsProfile

The signed-in person at the rail's foot: ThreadPanel's profile, plus the account's menu AppSidebar draws.

```ts
interface ChatThreadsProfile extends ThreadPanelProfile {
  /** The account's menu, such as its settings and signing out. Given, the profile row is AppSidebar's account card (an EntitySwitcher holding this account and these commands), as on an app rail, and it keeps its mark on the collapsed rail. */
  actions?: EntitySwitcherAction[];
}
```

### ChatThreadsProps

The props of ChatThreads: `get_component("ChatWidget", { export: "ChatThreads" })`.

### ChatTransport

A transport streams events for one exchange. Abort the signal to stop it.

Contract notes for implementations:
- The consumer `break`s out of its `for await` loop on `done` (and on
  abort), which invokes the iterator's `return()`: close any underlying
  reader or connection in a `try/finally`.
- Check the signal between yields; the consumer also guards its own loop,
  but a transport that ignores abort keeps its own work running.
- There is no first-event timeout on the consumer side: a transport that
  can hang before its first yield should implement its own watchdog.

```ts
type ChatTransport = (
  messages: ChatTransportMessage[],
  signal: AbortSignal
) => AsyncIterable<ChatEvent>;
```

### ChatTransportMessage

```ts
interface ChatTransportMessage {
  role: 'user' | 'assistant';
  content: string;
  /**
   * What was attached to a user message: names and kinds, never bytes. The
   * scripted transport reads it to answer about the files. The fetch
   * transport drops it before the request is built, so nothing about an
   * attachment reaches the server.
   */
  attachments?: { name: string; kind: AttachmentItem['kind']; size?: number }[];
  /** The change a card's press was about (`send`'s `change`): the preview's id and nothing more, which the server looks up for itself. */
  change?: string;
  /** What a press on a screen receipt already did on the page (`send`'s `did`): where Return took them, what Undo set back. The server checks it and tells the model it is done. */
  did?: ChatScreenPress;
  /** Record the request's context on this message (`send`'s `keepContext`). */
  keepContext?: boolean;
  /** The context a `keepContext` message was sent with, as `getContext` read it then; sent with it on every later request and sanitised like `path`. */
  context?: string | null;
  /** What the reader pointed at when a `keepContext` message was sent (ReaderFocusProvider), kept the same way. */
  focus?: SentReaderFocusState | null;
}
```

### ChatWidgetProps

The props of ChatWidget: `get_component("ChatWidget", { export: "ChatWidget" })`.

### CodeBlockProps

The props of CodeBlock: `get_component("CodeBlock")`.

### ComposerProps

The props of Composer: `get_component("Composer")`.

### DrillMenuEntry

An entry on a level: a row, or a section of rows.

```ts
type DrillMenuEntry = DrillMenuItem | DrillMenuSection;
```

### DrillMenuItem

Declared by DrillMenu: `get_component("DrillMenu")`.

### DrillMenuSection

Declared by DrillMenu: `get_component("DrillMenu")`.

### EntitySwitcherAction

Declared by EntitySwitcher: `get_component("EntitySwitcher")`.

### FeedbackSink

Sends a thumbs verdict somewhere.

```ts
type FeedbackSink = (exchangeId: string, verdict: ChatFeedbackVerdict) => Promise<void>;
```

### FileKind

```ts
type FileKind =
  | 'pdf'
  | 'document'
  | 'spreadsheet'
  | 'presentation'
  | 'image'
  | 'audio'
  | 'video'
  | 'archive'
  | 'code'
  | 'text'
  | 'pasted'
  | 'generic';
```

### FollowupsSource

A source of follow-up questions for a finished answer.

```ts
type FollowupsSource = (
  question: string,
  answer: string,
  signal: AbortSignal,
  /** The context the page reports as the questions are written (`getContext`), so a highlight still held keeps them on it. */
  context?: string | null
) => Promise<string[]>;
```

### GreetingCopy

The three greetings, overridable by a host that speaks differently.

```ts
interface GreetingCopy {
  morning: string;
  afternoon: string;
  evening: string;
}
```

### MentionItem

Declared by Mention: `get_component("Mention")`.

### MentionSource

Everything one trigger character opens: `@` for entities, `/` for skills.

```ts
type MentionSource = {
  /** The single character that opens this source. */
  trigger: string;
  /** The items it offers. */
  items: MentionItem[];
  /** Finds items for what is typed, spaces included, when `items` would be too long. */
  search?: (query: string) => MentionItem[];
  /** Reads an unlisted item off the start of a text. */
  match?: (text: string) => MentionItem | null | undefined;
  /** Accessible name for this source's menu. */
  label?: string;
  /** A Composer button opening this list with a search; `icon` defaults to the trigger, `label` to the source's. */
  button?: { icon?: string | React.ReactNode; label?: string };
};
```

### ModelPickerProps

The props of ModelPicker: `get_component("ModelPicker")`.

### PromptSuggestion

One tappable suggestion in the row.

```ts
interface PromptSuggestion {
  /** Stable identifier passed to `onValueChange`. */
  id: string;
  /** The suggestion text shown in the chip. */
  label: string;
  /** Optional leading icon — Material Symbol name (string) or custom element (ReactNode). In the `cards` layout it stands in the card's cover. */
  icon?: string | React.ReactNode;
  /** A quiet second line under the label, drawn by the `tiles`, `cards` and `list` layouts: what the tile leads to, the full question a card asks, or the rest of a row's line beside its label. The chip layouts have no room for it and leave it out. */
  description?: string;
}
```

### PromptSuggestionsProps

The props of PromptSuggestions: `get_component("PromptSuggestions")`.

### QuestionCardLabels

Every word the card draws itself.

```ts
interface QuestionCardLabels {
  /** The last row, when `other` is set. */
  other: string;
  /** The placeholder of the field it opens. */
  otherPlaceholder: string;
  /** Sends the answers. */
  submit: string;
  /** Moves to the next question. */
  next: string;
  /** Moves back a question. */
  back: string;
  /** Declines a lone question, or passes over one question of a set. */
  skip: string;
  /** Declines the whole set, or what is left of it once something is answered. Defaults to "Skip all". */
  skipAll?: string;
  /** Shown once skipped. */
  skipped: string;
  /** Shown when the moment to answer passed. */
  unanswered: string;
  /** The step count by a set's heading. */
  step: (current: number, total: number) => string;
  /** Above a one-answer question's options. */
  chooseOne: string;
  /** Above a several-answer question's options, from its `min` and `max`. */
  chooseMany: (min: number, max: number, total: number) => string;
  /** Under the option `defaultValue` picked. Defaults to "Suggested". */
  suggested?: string;
  /** Read aloud after each option picked. Defaults to "(chosen)". */
  chosen?: string;
}
```

### QuestionCardQuestion

Declared by QuestionCard: `get_component("QuestionCard")`.

### QuestionSummaryItem

One question in a summary, and what was answered to it.

```ts
interface QuestionSummaryItem {
  /** The question, as it was asked. */
  prompt: string;
  /** Every answer given, as the person would say each one. Empty when none was. */
  answers: string[];
}
```

### QuestionSummaryOwnProps

Props owned by QuestionSummary itself — everything else falls through to the root element.

```ts
type QuestionSummaryOwnProps = {
  /** The questions and their answers, in the order they were asked. */
  items: QuestionSummaryItem[];
  /** What stands in the answer's place for a question left without one. */
  missingLabel?: string;
  /**
   * `card` draws the summary in its own hairline frame, as a set's record
   * under the reply that asked it. `plain` drops the frame, for a surface
   * that brings its own, such as the message bubble that sent the answers.
   */
  variant?: 'card' | 'plain';
  /** Additional CSS classes */
  className?: string;
};
```

### QuestionSummaryProps

```ts
interface QuestionSummaryProps
  extends QuestionSummaryOwnProps,
    Omit<React.ComponentPropsWithoutRef<'dl'>, keyof QuestionSummaryOwnProps> {}
```

### RailSlot

A rail slot: the widget's own panel, or a render prop for a custom one.

```ts
type RailSlot = boolean | ((ctx: { overlay: boolean; close: () => void }) => ReactNode);
```

### SelectionControl

The link or button a highlight sits on.

```ts
interface SelectionControl {
  /** A link goes somewhere; a button does something on the page. */
  role: 'link' | 'button';
  /** Its accessible name: its `aria-label`, or its visible words. */
  name: string;
  /** For a link, where it goes, as the page wrote it. */
  href?: string;
  /** For a link, whether it opens in a new tab. */
  newTab?: boolean;
  /** What pressing it opens, when it says. */
  popup?: SelectionPopup;
}
```

### SelectionKind

The kinds of thing a highlight can be, read from the page's structure.

```ts
type SelectionKind = 'prose' | 'heading' | 'code' | 'cell';
```

### SelectionPopup

What a control opens when pressed, read from `aria-haspopup`.

```ts
type SelectionPopup = 'menu' | 'dialog' | 'listbox' | 'tree' | 'grid';
```

### SentReaderFocus

One thing the reader points at, as a request carries it: no DOM, ids capped.

```ts
type SentReaderFocus =
  | { kind: 'text'; selection: ChatSelection; table?: string; row?: string; rowName?: string; rows?: string[]; column?: string }
  | { kind: 'rows'; table: string; label: string; ids: string[]; count: number; all: boolean }
  | { kind: 'record'; id: string; label: string; recordKind?: string };
```

### SentReaderFocusState

The focus and what else is still ticked or open, as a request carries them.

```ts
interface SentReaderFocusState {
  focus: SentReaderFocus;
  others?: SentReaderFocus[];
}
```

### Starter

One conversation starter on the welcome screen.

```ts
interface Starter {
  id: string;
  label: string;
}
```

### ThreadPanelGroup

Declared by ThreadPanel: `get_component("ThreadPanel")`.

### ThreadPanelProfile

Declared by ThreadPanel: `get_component("ThreadPanel")`.

### ThreadPanelProject

Declared by ThreadPanel: `get_component("ThreadPanel")`.

### ThreadPanelProps

The props of ThreadPanel: `get_component("ThreadPanel")`.

### ThreadsLabels

The words the thread engine writes into its state, each with an English default.

```ts
interface ThreadsLabels {
  /** The row menu's pin action. Defaults to "Pin". */
  pin?: string;
  /** The row menu's unpin action. Defaults to "Unpin". */
  unpin?: string;
  /** The row menu's rename action. Defaults to "Rename". */
  rename?: string;
  /** The row menu's delete action. Defaults to "Delete". */
  delete?: string;
  /** A new project's name, given its ordinal. Defaults to "New project <n>". */
  newProject?: (index: number) => string;
  /** A new project's meta line. Defaults to "now". */
  newProjectMeta?: string;
}
```

### ThreadsOptions

```ts
interface ThreadsOptions {
  /** The history to start from. The groups' labels are the host's. */
  groups?: ThreadPanelGroup[];
  /** The projects section, when the rail shows one. */
  projects?: ThreadPanelProject[];
  /** The group pinned threads move into. Created on first pin when absent. */
  pinnedGroup?: string;
  /** The group a new thread is born into. Defaults to the first non-pinned group. */
  homeGroup?: string;
  /**
   * The name a new thread gets once its shimmer resolves. Called with the
   * thread's ordinal; a host with a real title generator returns a promise.
   */
  nameThread?: (index: number) => string | Promise<string>;
  /** How long the naming shimmer runs. */
  namingDelayMs?: number;
  /** Offer pin and unpin in each row's menu, and keep the pinned group. */
  pins?: boolean;
  /** Keep each row's detail anatomy (description, status, icon, meta). Off strips rows to bare titles. */
  details?: boolean;
  /** The label of the New chat row and tab. */
  newThreadLabel?: string;
  /** The row actions' names and a new project's name and meta, merged over their English defaults. */
  labels?: ThreadsLabels;
  /** Called when a thread is selected, so a host can load its conversation. */
  onSelect?: (threadId: string) => void;
  onRename?: (threadId: string, title: string) => void;
  onDelete?: (threadId: string) => void;
  onPin?: (threadId: string, pinned: boolean) => void;
}
```

### ThreadTabsProps

The props of ThreadTabs: `get_component("ThreadTabs")`.

### ThreadTabStatus

What a tab's leading dot reports — ThreadPanel's thread statuses, so a session reads the same in the rail and in the strip.

```ts
type ThreadTabStatus = 'idle' | 'working' | 'unread' | 'waiting' | 'error';
```

Types from other packages: `AbortSignal` (typescript), `AsyncIterable` (typescript), `ComponentPropsWithoutRef` (react), `Omit` (typescript), `Partial` (typescript), `Pick` (typescript), `Promise` (typescript), `ReactNode` (react), `Record` (typescript).
