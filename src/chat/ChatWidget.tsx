'use client';

import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { AgentRailProfile, AgentRailProps, AgentRailTab } from '../components/AgentRail/AgentRail';
import type { ArtifactPanelProps } from '../components/ArtifactPanel/ArtifactPanel';
import {
  AttachmentDropZone,
  type AttachmentDropZoneProps,
} from '../components/Attachment/AttachmentDropZone';
import { AttachmentGroup, type AttachmentGroupProps } from '../components/Attachment/AttachmentGroup';
import { useAttachments } from '../components/Attachment/useAttachments';
import { ChatHeader } from '../components/ChatHeader/ChatHeader';
import { DocumentChip } from '../components/DocumentChip/DocumentChip';
import { ChatMessage } from '../components/ChatMessage/ChatMessage';
import { ChatThread, type ChatThreadProps } from '../components/ChatThread/ChatThread';
import type { CodeBlockProps } from '../components/CodeBlock/CodeBlock';
import { IconButton } from '../components/IconButton/IconButton';
import { AppShellSizeProvider, useAppShellSize, type AppShellSize } from '../behaviors/AppShellSize';
import { useAppControl } from '../behaviors/AppControls';
import { PixelAvatar } from '../components/PixelAvatar/PixelAvatar';
import { Composer, type ComposerProps } from '../components/Composer/Composer';
import { DropdownMenu } from '../components/DropdownMenu/DropdownMenu';
import { MentionText, type MentionSource } from '../components/Mention/Mention';
import { ModelPicker, type ModelPickerProps } from '../components/ModelPicker/ModelPicker';
import {
  PromptSuggestions,
  type PromptSuggestionsProps,
} from '../components/PromptSuggestions/PromptSuggestions';
import type { QuestionCardLabels, QuestionSummaryProps } from '../components/QuestionCard/QuestionCard';
import { MOTION_ANNOUNCE_DEBOUNCE_MS, MOTION_SCROLL_SETTLE_MS, MOTION_SUGGESTIONS_THINK_MS } from '../tokens/motion';
import '../behaviors/visually-hidden.css';
import { AssistantTurn, type AssistantTurnLabels } from './AssistantTurn';
import { cardArtifact, turnCards } from './artifacts';
import { ChatAgentPane } from './ChatAgentPane';
import { ChatArtifactPane } from './ChatArtifactPane';
import { ChatTabs, type ChatTabsProps } from './ChatTabs';
import { ChatThreads, type ChatThreadsProps } from './ChatThreads';
import { RailSeatContext } from './rail-seat';
import { readerFocusLabel, useReaderFocus } from './useReaderFocus';
import { ArtifactSeatContext, useChatWidget } from './context';
import { ChatWelcome } from './ChatWelcome';
import type { GreetingCopy } from './greeting';
import { CHAT_PLACEMENTS, chatPlacement, type ChatPlacement } from './placement';
import {
  ARTIFACT_MIN_COLUMN_WIDTH,
  ASIDE_RAIL_MIN_WIDTH,
  ASIDE_WITH_THREADS_MIN_WIDTH,
  THREADS_RAIL_MIN_WIDTH,
} from './queries';
import { keepFittingSuggestions } from './suggestions';
import { TurnCard } from './TurnContent';
import { isBlockingQuestion } from './questions';
import { ReplyBody } from './TurnQuestion';
import { ResponseActionsLabelsContext } from './ResponseActions';
import { FollowupSuggestionsLabelContext } from './FollowupSuggestions';
import { SentContextContext, type SentContext } from './sentContext';
import type { ChatModelOption, Starter } from './types';
import '../behaviors/shell.css';
import './ChatWidget.css';
import '../behaviors/direction.css';
import { inlineSign } from '../behaviors/direction';

/* Limits on what a visitor may queue where attachments are on. They bound
   what the browser holds in memory; nothing is uploaded, so they are not a
   server contract. */
const DEFAULT_MAX_ATTACHMENTS = 10;
const DEFAULT_MAX_ATTACHMENT_BYTES = 50 * 1024 * 1024;
/* A paste this long is a document, not a sentence: it becomes a tile. */
const LONG_PASTE_CHARS = 1200;

const formatBytes = (bytes: number) =>
  bytes >= 1024 * 1024 * 1024
    ? `${Math.round(bytes / (1024 * 1024 * 1024))} GB`
    : `${Math.round(bytes / (1024 * 1024))} MB`;

/* The English defaults of the widget's interpolated copy, at module level so
   the defaults keep one identity across renders. */
const defaultAttachHint = (maxSize: string, maxFiles: number) =>
  `Up to ${maxSize} each · ${maxFiles} files max`;
const defaultContextNote = (title: string) => `Looking at “${title}”`;

/**
 * What the chat is looking at, as the composer's context note shows it. One
 * object, so a host whose context follows the reader changes the label, the
 * line, the icon, the way back and what each sent message carries together.
 */
export interface ChatContext {
  /** What it is called: a page title, "ORD-1000116", "3 orders", a passage. The note says it, and a sent message's chip names it. */
  label: string;
  /** The note's whole line, for a host that words it itself. Defaults to `Looking at “<label>”`. */
  note?: string;
  /** The note's icon: a Material Symbol name, or your own element. Defaults to `description`. */
  icon?: string | ReactNode;
  /** Called by the note's clear button, which appears only when this is set: for a context that can go back to the whole page. Its name is `contextClearLabel`. */
  onClear?: () => void;
  /** Repeat the context above each message sent while it is set, so the thread keeps what each question was about. `true` draws `label` as a compact DocumentChip wearing `icon`; a function draws what it returns, called at the send, for a chip that does more, such as bringing its context back. A message sent with files keeps its files there instead. */
  sent?: boolean | (() => ReactNode);
}

/**
 * The agent's mark on a profile that brings none of its own: a PixelAvatar
 * seeded by the widget's title, the same mark the header toggle wears, so
 * the control and the pane it opens read as one character. A host's own
 * `avatar` or `avatarSrc` is left alone.
 */
const withAgentMark = (profile: AgentRailProfile, title: string): AgentRailProfile =>
  profile.avatar || profile.avatarSrc
    ? profile
    : { ...profile, avatar: <PixelAvatar name={title} size="lg" label={title} /> };

/** A rail slot: the widget's own panel, or a render prop for a custom one. */
export type RailSlot = boolean | ((ctx: { overlay: boolean; close: () => void }) => ReactNode);

/** What the built-in agent pane shows. */
export interface ChatAgentOptions {
  /** The agent's portrait block. Defaults to the widget's title with the widget's `agentStatus` ("Connected" unless set). A profile with neither `avatar` nor `avatarSrc` wears a PixelAvatar seeded by the widget's title, the mark the header toggle wears. */
  profile?: AgentRailProfile;
  /** The panes, in display order. */
  tabs: AgentRailTab[];
  /** Open the pane at mount, where the panel is wide enough to seat it inline. Off by default: the header button opens it. */
  defaultOpen?: boolean;
}

/** The three app shell modes a chat can be seated as a page in, AppLayout's and AppSidebar's (`AppSidebarLayout`), named here so the chat draws on the shell recipe without composing the sidebar. */
export type ChatLayout = 'flush' | 'floating' | 'inset';

/** What a chat seated as a page lies on in the flush layout: the solid shell colour, or the glass and a strong blur over what lies behind. */
export type ChatBackdrop = 'solid' | 'blur';

/** Props owned by ChatWidget itself. */
export interface ChatWidgetProps {
  /** Show the expand toggle. A host whose stage is always a takeover hides it. */
  fullscreenEnabled?: boolean;
  /** Show the header's close button. A host that seats the chat as the page
      itself rather than as a panel over one has nothing to close back to,
      so it turns this off. */
  closeEnabled?: boolean;
  /** Show the header's Chat position menu, listing the seats ChatProvider's `placements` offers. Off by default: a host turns it on only when it implements those seats, as ChatLauncher does. */
  placementEnabled?: boolean;
  /** Narrow insets for phone-width hosts. */
  compact?: boolean;
  /**
   * The app shell's density: `compact` draws the header's controls at
   * 32px, `default` at 40px. Left out, the nearest AppShellSizeProvider's
   * (AppLayout mounts one). Unrelated to `compact`, the phone insets.
   * @default 'default'
   */
  size?: AppShellSize;
  /**
   * Seat the widget as a page in one of AppLayout's shell modes, for a host
   * where the chat is the page: `flush` (the rail on the shell colour),
   * `floating` (the rail in a card) or `inset` (the conversation and panels
   * raised). Left out, it draws no shell, as a panel does. Narrow hosts fall
   * back to flush, and phones to the plain full-screen chat.
   */
  layout?: ChatLayout;
  /**
   * What the flush layout lies on: `blur` (the default) frosts whatever is
   * behind the widget, for a chat resting above something; `solid` sets the
   * rail on the shell colour, for a chat that is its own page. Ignored
   * without `layout`, and by the other modes.
   */
  backdrop?: ChatBackdrop;
  /** The host is a phone viewport: the welcome stacks over the composer, which settles on the soft keyboard while it has focus. */
  phone?: boolean;
  /**
   * The header brand name, which also seeds the agent's PixelAvatar.
   * Note: not the native `title` tooltip attribute; ChatWidget spreads no native attributes.
   */
  title?: string;
  /**
   * Which way the conversation reads. `top-down` (the default) floats each
   * new turn to the top of the thread and streams the answer in below it.
   * `bottom-up` is the classic message thread: turns stack from the bottom,
   * the newest just above the composer, and the view follows the answer.
   */
  flow?: 'top-down' | 'bottom-up';
  /** The composer's placeholder text. */
  placeholder?: string;
  /** The composer's placeholder while a set of questions holds it: the answer goes in the card, or the card is skipped. */
  questionsPlaceholder?: string;
  /** Show the conversation starters on the welcome screen. */
  showStarters?: boolean;
  /** The header mark: an image src, or a node drawn as given, such as an inline SVG that reads the theme's tokens. Null (the default) shows the name alone. */
  logo?: string | ReactNode | null;
  /** The welcome screen's large line, ChatWelcome's `tagline`: a string (empty leaves it out) or a function of the greeting. Defaults to "How can I help you today?". */
  tagline?: string | ((greeting: string) => string);
  /** Show the welcome screen's time-of-day greeting. On by default. */
  showGreeting?: boolean;
  /** A mark over the welcome heading, ChatWelcome's `logo`. None by default. */
  welcomeLogo?: string | ReactNode | null;
  /** A paragraph under the welcome tagline, ChatWelcome's `description`. None by default. */
  welcomeDescription?: ReactNode;
  /** The welcome heading's alignment over the composer, ChatWelcome's `align`. */
  welcomeAlign?: 'start' | 'center';
  /** The conversation starters: a few pre-written questions. One over the chip budget (SUGGESTION_MAX_CHARS) is dropped, never clipped. */
  starters?: Starter[];
  /** The starters' PromptSuggestions layout: `stack` (the default) or `list`. Both stage the same reveal. */
  startersLayout?: 'stack' | 'list';
  /** Number a `list` of starters, as PromptSuggestions' `numbered`. Off by default. */
  startersNumbered?: boolean;
  /** A title over a `list` of starters; it names the list in place of `startersLabel`. */
  startersTitle?: string;
  /** Keys the starters' staged reveal: a new key replays it, the same key shows the set standing. Pass the pathname when starters follow the page. */
  startersKey?: string;
  /** Holds the starters' shimmer while a model writes them: the set reveals the moment this turns false, without the staged beat. Off by default. */
  startersPending?: boolean;
  /** Rolls the hovered or focused starter into the empty composer's placeholder, and back. Off by default. */
  startersPreview?: boolean;
  /** Replaces the composer's leading actions (the model picker). */
  composerActions?: ReactNode;
  /** The composer's gradient ring, Composer's `aiGlow`: `'streaming'` (the default) lights it only while a reply is in flight, `true` also on focus, `false` never. */
  composerGlow?: boolean | 'streaming';
  /** Composer's `glass`, for a chat on a picture or shader. Off by default. */
  composerGlass?: boolean;
  /** The models the picker offers. The pick rides on each send as a wire value; the server resolves it. Omit for no picker. */
  models?: ChatModelOption[];
  /** The picker's selection before the server has reported its default. Defaults to the first model. */
  defaultModel?: string;
  /** The one line a locked model shows in place of its description. */
  lockedModelDescription?: string;
  /** Let the visitor attach files: an attach button, paste, drop anywhere
      on the chat, and long pastes folded into a tile. Files are read in the
      browser for previews; what reaches the transport is names and kinds. */
  fileAttachments?: boolean;
  /** Most files the visitor may queue on one message. */
  maxAttachments?: number;
  /** Largest file the visitor may queue, in bytes. */
  maxAttachmentBytes?: number;
  /** What the visitor can reference while typing: one source per trigger
      character, drawn as tags in the composer and in the sent bubble. */
  mentions?: MentionSource[];
  /** A session-history rail. `true` seats the built-in ChatThreads, an
      AppSidebar: inline when wide, its drawer from the header when narrow.
      A render prop seats your own, inline or as a slide-over sheet. */
  threads?: RailSlot;
  /** Props for the built-in threads rail when `threads` is `true`. */
  threadsProps?: Omit<ChatThreadsProps, 'overlay' | 'close'>;
  /** An open-sessions tab strip as its own row under the header. `true` seats the built-in ChatTabs; a node seats your own. */
  tabs?: boolean | ReactNode;
  /** Props for the built-in tab strip when `tabs` is `true`: its name, its close buttons' names and its spoken statuses. */
  tabsProps?: ChatTabsProps;
  /** A companion rail on the trailing edge, the mirror of `threads`: a render prop for your own pane, seated inline on a wide host and raised as a bottom sheet from a header button on a narrow one. For the built-in pane pass `agent` instead. */
  aside?: (ctx: { overlay: boolean; close: () => void }) => ReactNode;
  /** The built-in agent pane: who the agent is and what it has been doing. Seated like `aside`. */
  agent?: ChatAgentOptions;
  /** Seat the artifact panel: a reply's artifact draws a tile that opens it beside the conversation (a bottom sheet on a narrow host), in the trailing seat the agent pane shares. Off, there is no button, tile or panel. */
  artifacts?: boolean;
  /** What the chat is looking at, named on the composer's context note: a page, a selection, a passage. Omit for none. Under a ReaderFocusProvider, what the reader points at stands in its place. */
  context?: ChatContext | null;
  /** The accessible name of the context note's clear button, shown when `context.onClear` is set. Defaults to "Clear context". */
  contextClearLabel?: string;
  /** Words the note for ticked rows, under a ReaderFocusProvider. Defaults to "3 rows of Orders". */
  contextRowsLabel?: (count: number, table: string) => string;
  /** The composer's context note, naming what the chat is looking at. @deprecated Use `context` with its `label`. */
  contextLabel?: string | null;
  /** Where the context note sits: `inside` the composer, at the top of the shell, or `above` it as a bar of its own. Defaults to `inside`, the Composer's own default. A note alone never brings the composer's footer: with nothing else to seat there, it sits over the one-row composer. */
  contextPlacement?: 'above' | 'inside';
  /** Writes the context note from `contextLabel`. @deprecated Use `context` with its `note`. */
  contextNote?: (title: string) => string;
  /** The second line of the drop overlay with attachments on, written from the limits: the largest file as text ("50 MB"), the most files per message, and the largest file in bytes for a host that formats sizes itself. Defaults to `Up to <maxSize> each · <maxFiles> files max`, which reads the first two and leaves `maxBytes` to a custom hint. */
  attachHint?: (maxSize: string, maxFiles: number, maxBytes: number) => string;
  /** The welcome greeting for each part of the visitor's day; a key left out keeps its English. Defaults to "Good morning", "Good afternoon" and "Good evening". */
  greetings?: Partial<GreetingCopy>;
  /** The Chat position menu's rows, one per seat; a key left out keeps its English. Defaults to "Dock right", "Dock left" and "Floating". */
  placementLabels?: Partial<Record<ChatPlacement, string>>;
  /** The status line under the agent's name in the agent pane, where `agent` brings no `profile` of its own. Defaults to "Connected". */
  agentStatus?: string;
  /** The artifact panel's title while nothing is on stage. Defaults to "Artifacts". */
  artifactPanelTitle?: string;
  /** The artifact panel's empty-state heading. Defaults to "Nothing here yet". */
  artifactEmptyTitle?: string;
  /** The artifact panel's empty-state description. Defaults to "What the chat makes for you, like a dashboard or a page, opens in this panel." */
  artifactEmptyDescription?: string;
  /** A widget slot on the welcome screen, under the composer and its
      starters. It takes any content and keeps its natural height, laid out
      by `widgetsLayout`, so the empty chat reads as a home page rather than
      a blank prompt. It leaves
      with the first message, like the rest of the welcome dressing. */
  widgets?: ReactNode;
  /** How the widget slot takes its room: `fit` keeps the welcome to one
      viewport, the composer centred and the widgets below it (scrolling if
      taller than the widget); `scroll` makes the welcome a page whose
      widgets run on below the fold. */
  widgetsLayout?: 'fit' | 'scroll';
  /** How wide the widget slot runs. `column` holds it to the composer's
      bounding box; `wide` lets it run past them, for a dashboard. */
  widgetsWidth?: 'column' | 'wide';
  /** The quiet line pinned to the widget's floor: what the chat is and where its policy lives. `false` drops it. */
  disclaimer?: ReactNode;
  /** Accessible name of the welcome screen's conversation starters. Defaults to "Conversation starters". */
  startersLabel?: string;
  /** Accessible name of the header's new-chat button. Defaults to "New chat". */
  newChatLabel?: string;
  /** Accessible name of the agent-pane toggle while the pane is closed. Defaults to "Show the agent panel". */
  showAgentLabel?: string;
  /** Accessible name of the agent-pane toggle while the pane is open. Defaults to "Hide the agent panel". */
  hideAgentLabel?: string;
  /** Accessible name of the agent pane's own close button, and of the scrim that closes the pane's bottom sheet. Defaults to "Close the agent panel". */
  closeAgentLabel?: string;
  /** Accessible name of the artifact-panel toggle while the panel is closed. Defaults to "Show the artifact panel". */
  showArtifactLabel?: string;
  /** Accessible name of the artifact-panel toggle while the panel is open. Defaults to "Hide the artifact panel". */
  hideArtifactLabel?: string;
  /** Accessible name of the scrim that closes the artifact panel's bottom sheet. Defaults to "Close the artifact panel". */
  closeArtifactLabel?: string;
  /** Accessible name of the Chat position menu's button, and the heading of its group. Defaults to "Chat position". */
  placementLabel?: string;
  /** Accessible name of the expand toggle in panel view. Defaults to "Enter full screen". */
  enterFullscreenLabel?: string;
  /** Accessible name of the expand toggle in full-screen view. Defaults to "Exit full screen". */
  exitFullscreenLabel?: string;
  /** Accessible name of the header's close button. Defaults to "Close chat". */
  closeLabel?: string;
  /** Accessible name of the header button that opens the chat-history sheet on a narrow host. Defaults to "Open the chat history". */
  openThreadsLabel?: string;
  /** Accessible name of the scrim that closes the chat-history sheet. Defaults to "Close the chat history". */
  closeThreadsLabel?: string;
  /** Accessible name of the composer's model picker. Defaults to "Choose a model". */
  modelPickerLabel?: string;
  /** Accessible name of the composer's send button. Defaults to "Send". */
  sendLabel?: string;
  /** Accessible name of a reply's copy button. Defaults to "Copy response". */
  copyResponseLabel?: string;
  /** Accessible name of a reply's copy button once the copy has landed. Defaults to "Copied". */
  copiedResponseLabel?: string;
  /** What screen readers hear once a reply has been copied. Defaults to "Copied to clipboard". */
  copiedAnnouncementLabel?: string;
  /** Accessible name of a reply's thumbs-up button. Defaults to "Good response". */
  goodResponseLabel?: string;
  /** Accessible name of a reply's thumbs-down button. Defaults to "Bad response". */
  badResponseLabel?: string;
  /** Accessible name of the follow-up question row under a finished answer. Defaults to "Follow-up questions". */
  followupsLabel?: string;
  /** The name a long paste's tile wears in the composer and the sent message. Defaults to "Pasted text". */
  pastedTextLabel?: string;
  /** The reasoning disclosure's summary once the thinking is over, given the seconds it took when known. Defaults to "Thought for <n>s", or "Thought process" with no duration. */
  reasoningLabel?: (durationSeconds: number | undefined) => string;
  /** A reply's status line while a card in it waits on the reader's Confirm. Defaults to "Waiting for approval". */
  awaitingApprovalLabel?: string;

  /* The words of the library components the widget composes. One prop per
     component, named after it and typed from that component's own props:
     each key passed replaces that one string, and a key left out keeps the
     component's English default. Only what the widget actually renders is
     offered. The threads rail takes its words through `threadsProps`, and
     the tab strip through `tabsProps`. */

  /** The composer's words, over Composer's English defaults (its `*Label` props, `attachmentTileLabels` included). The send button's name is `sendLabel`. */
  composerLabels?: Pick<
    ComposerProps,
    | 'attachLabel'
    | 'dropLabel'
    | 'filesLabel'
    | 'attachmentTileLabels'
    | 'stopLabel'
    | 'aria-label'
    | 'formatFileAnnouncement'
    | 'formatMentionAnnouncement'
  >;
  /** The drop overlay's headline when a file is dragged over the chat with attachments on, over AttachmentDropZone's "Drop files to attach". Its second line is `attachHint`. */
  attachmentDropZoneLabels?: Pick<AttachmentDropZoneProps, 'label'>;
  /** Draws a sent file in the viewer its tile opens, in place of the built-in view: a document renderer of the host's own, a spreadsheet. Return nothing to keep the built-in view, which shows pictures, pasted text, and a PDF or a text file that carries a `fileUrl`. */
  renderAttachmentPreview?: AttachmentGroupProps['renderPreview'];
  /** Called with a sent file when the viewer's Download is pressed. Its presence renders the button. */
  onAttachmentDownload?: AttachmentGroupProps['onDownload'];
  /** The words of the files on a sent message, over AttachmentGroup's English defaults: the list's name ("Attachments"), the overflow buttons ("Show 3 more", "Show fewer"), the tiles' status lines (`attachmentTileLabels`) and the viewer a pressed file opens in (`attachmentViewerLabels`). */
  attachmentGroupLabels?: Pick<
    AttachmentGroupProps,
    | 'label'
    | 'showMoreLabel'
    | 'showLessLabel'
    | 'attachmentTileLabels'
    | 'attachmentViewerLabels'
  >;
  /** The conversation's names, over ChatThread's English defaults: the scrolling region ("Conversation", as `aria-label`; the deprecated `ariaLabel` still works) and the scroll-to-latest control ("Scroll to the latest message"). */
  chatThreadLabels?: Pick<ChatThreadProps, 'aria-label' | 'ariaLabel' | 'jumpLabel'>;
  /** The model picker's words, over ModelPicker's English defaults: the open list's name ("Model") and the trigger's text when nothing is selected ("Choose a model"). The trigger's own name is `modelPickerLabel`. */
  modelPickerLabels?: Pick<ModelPickerProps, 'listLabel' | 'placeholder'>;
  /** The artifact panel's words, over ArtifactPanel's English defaults: the view switch ("Preview", "Code", "Artifact view"), the expand and close buttons ("Expand the artifact", "Collapse the artifact", "Close the artifact") and the code view's CodeBlock (`codeBlockLabels`). */
  artifactPanelLabels?: Pick<
    ArtifactPanelProps,
    'previewLabel' | 'codeLabel' | 'viewLabel' | 'expandLabel' | 'collapseLabel' | 'closeLabel' | 'codeBlockLabels'
  >;
  /** The agent pane's words, over AgentRail's English defaults: the tab strip's name ("Agent views"). The pane's close is `closeAgentLabel`. */
  agentRailLabels?: Pick<AgentRailProps, 'tabsLabel'>;
  /** The words of a question card a reply ends in, over QuestionCard's English defaults: the step count ("1 of 3"), the buttons ("Back", "Next", "Send", "Skip"), the records ("Skipped", "Not answered", "(chosen)"), the pick lines ("Choose one") and the "Something else" row. */
  questionCardLabels?: Partial<QuestionCardLabels>;
  /** The words of a sent set of answers, over QuestionSummary's English default: what stands in for a question left without an answer ("No answer"). */
  questionSummaryLabels?: Pick<QuestionSummaryProps, 'missingLabel'>;
  /** The words of a reply's fenced code, over CodeBlock's English defaults: the copy button ("Copy code", "Copy", "Copied"), and the code region's name, given the fence's language ("Code: bash", or "Code" with none). */
  codeBlockLabels?: Pick<CodeBlockProps, 'copyLabel' | 'copyText' | 'copiedLabel'> & {
    codeLabel?: (language: string | undefined) => string;
  };
  /** The follow-up row's words, over PromptSuggestions' English default: the hidden text read after the sent suggestion ("(chosen)"). The row's name is `followupsLabel`. */
  promptSuggestionsLabels?: Pick<PromptSuggestionsProps, 'chosenLabel'>;
}

/**
 * The composed chat: header, thread, composer, starters, disclaimer, and the
 * optional rails, filling whatever container hosts it (ChatLauncher's panel,
 * a stage card, a whole page). It reads all of its state from ChatProvider,
 * so the conversation is the same object wherever it shows.
 */
export function ChatWidget({
  fullscreenEnabled = true,
  layout,
  backdrop = 'blur',
  closeEnabled = true,
  placementEnabled = false,
  compact = false,
  size: sizeProp,
  phone = false,
  title = 'Assistant',
  flow = 'top-down',
  placeholder = 'Ask anything',
  questionsPlaceholder = 'Answer the questions above, or skip them',
  showStarters = true,
  logo = null,
  tagline = 'How can I help you today?',
  showGreeting = true,
  welcomeLogo = null,
  welcomeDescription,
  welcomeAlign = 'start',
  starters: startersInput,
  startersKey = '',
  startersPending = false,
  startersPreview = false,
  startersLayout = 'stack',
  startersNumbered = false,
  startersTitle,
  composerActions,
  models,
  defaultModel,
  lockedModelDescription = 'Paused for today to stay in budget.',
  fileAttachments = false,
  maxAttachments = DEFAULT_MAX_ATTACHMENTS,
  maxAttachmentBytes = DEFAULT_MAX_ATTACHMENT_BYTES,
  mentions,
  threads,
  threadsProps,
  tabs,
  aside,
  agent,
  artifacts = false,
  context: contextProp,
  contextClearLabel = 'Clear context',
  contextRowsLabel,
  contextLabel,
  contextNote = defaultContextNote,
  contextPlacement = 'inside',
  attachHint: attachHintText = defaultAttachHint,
  greetings,
  placementLabels,
  agentStatus = 'Connected',
  artifactPanelTitle = 'Artifacts',
  artifactEmptyTitle = 'Nothing here yet',
  artifactEmptyDescription = 'What the chat makes for you, like a dashboard or a page, opens in this panel.',
  widgets,
  widgetsLayout = 'fit',
  widgetsWidth = 'column',
  disclaimer = 'Answers may be wrong.',
  startersLabel = 'Conversation starters',
  newChatLabel = 'New chat',
  showAgentLabel = 'Show the agent panel',
  hideAgentLabel = 'Hide the agent panel',
  closeAgentLabel = 'Close the agent panel',
  showArtifactLabel = 'Show the artifact panel',
  hideArtifactLabel = 'Hide the artifact panel',
  closeArtifactLabel = 'Close the artifact panel',
  placementLabel = 'Chat position',
  enterFullscreenLabel = 'Enter full screen',
  exitFullscreenLabel = 'Exit full screen',
  closeLabel = 'Close chat',
  openThreadsLabel = 'Open the chat history',
  closeThreadsLabel = 'Close the chat history',
  modelPickerLabel = 'Choose a model',
  sendLabel = 'Send',
  copyResponseLabel = 'Copy response',
  copiedResponseLabel = 'Copied',
  copiedAnnouncementLabel = 'Copied to clipboard',
  goodResponseLabel = 'Good response',
  badResponseLabel = 'Bad response',
  followupsLabel = 'Follow-up questions',
  pastedTextLabel,
  reasoningLabel,
  awaitingApprovalLabel,
  composerGlow = 'streaming',
  composerGlass = false,
  tabsProps,
  composerLabels,
  attachmentDropZoneLabels,
  attachmentGroupLabels,
  renderAttachmentPreview,
  onAttachmentDownload,
  chatThreadLabels,
  modelPickerLabels,
  artifactPanelLabels,
  agentRailLabels,
  questionCardLabels,
  questionSummaryLabels,
  codeBlockLabels,
  promptSuggestionsLabels,
}: ChatWidgetProps) {
  const responseActionsLabels = useMemo(
    () => ({
      copy: copyResponseLabel,
      copied: copiedResponseLabel,
      copiedAnnouncement: copiedAnnouncementLabel,
      good: goodResponseLabel,
      bad: badResponseLabel,
    }),
    [copyResponseLabel, copiedResponseLabel, copiedAnnouncementLabel, goodResponseLabel, badResponseLabel],
  );
  /* What each assistant turn hands down to the parts it draws. */
  const turnLabels = useMemo<AssistantTurnLabels>(
    () => ({
      codeBlock: codeBlockLabels,
      reasoning: reasoningLabel,
      awaitingApproval: awaitingApprovalLabel,
      questionCard: questionCardLabels,
      promptSuggestions: promptSuggestionsLabels,
    }),
    [codeBlockLabels, reasoningLabel, awaitingApprovalLabel, questionCardLabels, promptSuggestionsLabels],
  );
  const {
    turns,
    live,
    streaming,
    modelPolicy,
    chosenModel,
    setChosenModel,
    send,
    stop,
    reset,
    open,
    setOpen,
    view,
    setView,
    placement,
    setPlacement,
    placements,
    draft,
    setDraft,
    starterSeed,
    starterRevealKey,
    setStarterRevealKey,
    artifact,
    openArtifact,
    closeArtifact,
    followsReader,
  } = useChatWidget();

  /* A set of questions on the newest turn holds the composer until it is
     answered or skipped: the answers belong in the card. */
  const questionsOpen = isBlockingQuestion(turns[turns.length - 1], live !== null);
  /* The set held focus in its card; once it is answered or skipped the card
     becomes a record with nothing left to press, so focus would fall to the
     page. Hand it back to the composer, which has just come back on. */
  const questionsWereOpen = useRef(questionsOpen);
  useEffect(() => {
    if (questionsWereOpen.current && !questionsOpen) {
      composerRef.current?.focus({ preventScroll: true });
    }
    questionsWereOpen.current = questionsOpen;
  }, [questionsOpen]);

  /* The picker shows the visitor's pick, or the server's current default
     when they have not made one, which is how a budget step-down moves the
     label without a click. Locked entries stay listed but greyed, with the
     reason where their description was; a pick the server has since locked
     counts as no pick (the server clamps it anyway), so the label falls back
     to the default rather than naming a model that will not serve. */
  const lockedValues = modelPolicy?.locked ?? [];
  const pick = chosenModel && !lockedValues.includes(chosenModel) ? chosenModel : null;
  const pickerValue = pick ?? modelPolicy?.default ?? defaultModel ?? models?.[0]?.value;
  /* The composer's size follows what it holds: anything for the footer brings the footer. A
     context note is not footer content: alone, it rides on a line of its own over the one row. */
  const composerHasActions =
    fileAttachments || Boolean(composerActions) || (models?.length ?? 0) > 0;
  /* The model picker, registered for an app's assistant and an agent (behaviors/AppControls.tsx): the models it offers, less the locked ones. */
  const openModels = (models ?? []).filter((option) => !lockedValues.includes(option.value));
  useAppControl(
    openModels.length > 1
      ? {
          id: 'chat.model',
          label: 'Chat model',
          does: 'Picks the model the chat answers with.',
          values: openModels.map((option) => option.value),
          value: pickerValue ?? '',
          set: (next) => setChosenModel(next),
          valueLabel: (next) => openModels.find((option) => option.value === next)?.label ?? next,
        }
      : null
  );
  const pickerModels = (models ?? []).map((option) => ({
    value: option.value,
    label: option.label,
    description: lockedValues.includes(option.value)
      ? lockedModelDescription
      : option.description,
    disabled: lockedValues.includes(option.value),
  }));


  /* Filtered, not truncated: a chip is a question the visitor is about to
     ask, and half a question is not one. */
  const starters = keepFittingSuggestions(startersInput ?? [], (starter) => starter.label, 'ChatWidget starters');
  // Unused seed on this side: the host draws from its pools with it.
  void starterSeed;

  /* The text field is ready to type into whenever a conversation can start:
     on open, on new chat, and again after every send. The host restores
     focus to its own trigger when the chat closes. */
  const composerRef = useRef<HTMLTextAreaElement | null>(null);
  /* preventScroll: a panel opening, or a click on its dead space, must not drag the page to the composer. The panel is fixed on the hosts that open it; an example seated in a page would scroll the page otherwise. */
  const focusComposer = () => composerRef.current?.focus({ preventScroll: true });
  /* A phone's welcome is the phone stack (data-stack): the composer on the
     floor, with the welcome's items directly above it. A dashboard (a
     scrolling widget slot) is the one exception: it keeps the centred
     page at rest, and stacks only while the composer has focus and the soft
     keyboard is up, when its widgets flow down and away. */
  const [composerFocused, setComposerFocused] = useState(false);
  const phonePinned = Boolean(phone && widgetsLayout !== 'scroll');
  const phoneStack = Boolean(phone && (phonePinned || composerFocused));
  /* The dashboard's way back from the stack is the same glide reversed.
     The layout returns to rest at once, and the composer is drawn from
     where it stood and glides to its resting place (data-stack-leaving, until
     that transition ends), so the soft keyboard closing under it, which
     grows the widget, cannot drag it down first. While the keyboard is in
     play the top region keeps the height it had at rest
     (--ds-chat-widget-top-rest), so the greeting in it never moves. */
  const footerRef = useRef<HTMLElement | null>(null);
  const returnFrom = useRef<number | null>(null);
  const [phoneLeaving, setPhoneLeaving] = useState(false);
  const leaveStack = () => {
    if (phone && !phonePinned && composerFocused) {
      returnFrom.current = composerBox()?.getBoundingClientRect().top ?? null;
      setPhoneLeaving(true);
    }
    setComposerFocused(false);
  };
  const composerBox = () => footerRef.current?.querySelector<HTMLElement>('.ds-chat-widget__composer');
  const endReturn = (footer: HTMLElement) => {
    setPhoneLeaving(false);
    footer.closest<HTMLElement>('.ds-chat-widget')?.style.removeProperty('--ds-chat-widget-top-rest');
  };
  useLayoutEffect(() => {
    const footer = footerRef.current;
    const box = composerBox();
    const from = returnFrom.current;
    if (phoneStack || from === null || !footer || !box) return;
    returnFrom.current = null;
    const offset = from - box.getBoundingClientRect().top;
    if (Math.abs(offset) < 1) {
      endReturn(footer);
      return;
    }
    // Start from where it stood, then let the transition carry it home
    box.style.transition = 'none';
    box.style.translate = `0 ${offset}px`;
    box.getBoundingClientRect();
    box.style.transition = '';
    box.style.translate = '';
  }, [phoneStack]);
  /* The stack holds while focus is in the composer or on the starters over
     it, so a starter reached by Tab is not moved out from under focus. */
  const inStack = (node: EventTarget | null) =>
    node instanceof Element &&
    (node === composerRef.current || node.closest('.ds-chat-widget__starters') !== null);
  useEffect(() => {
    /* Not on a phone: there focus raises the soft keyboard, which the
       visitor asks for by tapping the composer. */
    if (open && !phone) focusComposer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  /* The files queued on the next message. Sending hands them to the turn,
     which keeps their previews alive for as long as the thread shows it. */
  const queue = useAttachments({ maxCount: maxAttachments, maxSize: maxAttachmentBytes });
  const attachHint = attachHintText(formatBytes(maxAttachmentBytes), maxAttachments, maxAttachmentBytes);

  /* The deprecated label props build the same object, so one path draws the note. */
  const reader = useReaderFocus();
  /* What the reader points at stands over the host's own context, and clearing it goes back to that. */
  const pointed: ChatContext | null = followsReader && reader.focus ? { ...readerFocusLabel(reader.focus, { rows: contextRowsLabel }), onClear: reader.clear, sent: true } : null;
  const context: ChatContext | null = pointed ?? contextProp ?? (contextLabel ? { label: contextLabel, note: contextNote(contextLabel) } : null);
  const contextIcon = context?.icon ?? 'description';
  /* A context that follows the reader changes without moving focus, so the new
     note is spoken once it settles: a drag across text speaks once. Mounted
     empty, and silent for the note the widget opens with. */
  const contextNoteText = context ? (context.note ?? defaultContextNote(context.label)) : '';
  const [announcedContext, setAnnouncedContext] = useState('');
  const openingContext = useRef(contextNoteText);
  useEffect(() => {
    if (contextNoteText === openingContext.current) return;
    openingContext.current = '';
    const timer = setTimeout(() => setAnnouncedContext(contextNoteText), MOTION_ANNOUNCE_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [contextNoteText]);

  /* What the message was asked about, drawn above its bubble as an attachment would be. */
  const sentContext = (): ReactNode => {
    if (!context?.sent) return undefined;
    if (typeof context.sent === 'function') return context.sent();
    return (
      <div className="ds-chat-widget__sent-context">
        <DocumentChip size="compact" name={context.label} icon={contextIcon} />
      </div>
    );
  };

  /* With the selector on, every message keeps its context, drawn on its bubble when the host shows the chip. */
  const keepContext = context !== null;
  /* What a follow-up chip or a question's answers go with, sent from inside the thread: the same as a typed message. */
  const threadSentContext = (): SentContext => ({ content: sentContext(), keepContext });

  const handleSubmit = (value: string) => {
    // send() reports acceptance; an ignored submit keeps the draft and the queue.
    if (fileAttachments && queue.items.length > 0) {
      const ready = queue.items.filter((item) => item.status === 'ready');
      if (send(value, { attachments: ready, content: sentContext(), keepContext })) {
        // Ownership of the previews moved to the turn; empty without revoking.
        queue.take();
        setDraft('');
      }
    } else if (send(value, { content: sentContext(), keepContext })) setDraft('');
    focusComposer();
  };

  const isFull = view === 'full';
  const isEmpty = turns.length === 0 && !live;

  /* The starters stage a short "generation" the first time the welcome
     screen shows a set: shimmer placeholders for a beat, then the chips
     popping in. The shimmer is theatre (the labels are pre-written) but it
     is the same beat the follow-ups play for real. A set that has already
     revealed shows instantly and standing still on the next open, as if
     cached. The reveal memory lives in the provider, so closing the panel
     (which unmounts this component) does not replay the show; `stagedKey`
     is mount-local, so only a set that actually staged here plays the chips'
     entrance. */
  const [stagedKey, setStagedKey] = useState<string | null>(null);
  /* A set the host held pending has had its beat already: it reveals at once. */
  const heldKey = useRef<string | null>(null);
  const [starterPreview, setStarterPreview] = useState<string | null>(null);
  const startersThinking = open && isEmpty && (startersPending || starterRevealKey !== startersKey);
  const startersEntrance = startersThinking || stagedKey === startersKey;
  useEffect(() => {
    if (!(open && isEmpty && starterRevealKey !== startersKey)) return;
    if (startersPending) {
      heldKey.current = startersKey;
      return;
    }
    const reveal = () => {
      setStagedKey(startersKey);
      setStarterRevealKey(startersKey);
    };
    if (heldKey.current === startersKey) {
      reveal();
      return;
    }
    const timer = setTimeout(reveal, MOTION_SUGGESTIONS_THINK_MS);
    return () => clearTimeout(timer);
  }, [open, isEmpty, starterRevealKey, setStarterRevealKey, startersKey, startersPending]);

  /* ---------- the side rails (only when the host asks for one) ----------
     The widget measures its own width, so each mode follows the actual
     container: a docked panel and a thin card get the header button and a
     sheet, the takeover and wide cards the inline rail. The two rails have
     their own thresholds because they cost different amounts of room. */
  const renderThreads =
    threads === true
      ? (ctx: { overlay: boolean; close: () => void }) => (
          <ChatThreads {...threadsProps} logoText={threadsProps?.logoText ?? title} {...ctx} />
        )
      : threads || undefined;
  const renderAside =
    aside ??
    (agent
      ? (ctx: { overlay: boolean; close: () => void }) => (
          <ChatAgentPane
            profile={withAgentMark(agent.profile ?? { name: title, status: agentStatus }, title)}
            tabs={agent.tabs}
            closeLabel={closeAgentLabel}
            agentRailLabels={agentRailLabels}
            overlay={ctx.overlay}
            onClose={ctx.close}
          />
        )
      : undefined);
  const tabsNode = tabs === true ? <ChatTabs {...tabsProps} /> : tabs || null;

  const hasRails = Boolean(renderThreads || renderAside || artifacts);
  const [threadsOpen, setThreadsOpen] = useState(false);
  /* The built-in history is one AppSidebar, seated in the rails row in the
     form the widget's room allows; a custom slot keeps the inline rail and
     the sheet below. */
  const builtInThreads = threads === true;
  const historyId = useId();
  /* One piece of state for the agent panel, resting closed: it is the same
     panel in either seat, and it only ever opens because someone asked. The
     seat decides how it is drawn, never whether it is up. */
  const [asideOpen, setAsideOpen] = useState(Boolean(agent?.defaultOpen));
  const railsHostRef = useRef<HTMLDivElement | null>(null);
  const [threadsWide, setThreadsWide] = useState(false);
  const [asideWide, setAsideWide] = useState(false);
  /* The trailing seat is one seat with one set of rules, whichever panel
     holds it: `asideWide` is room to sit beside the conversation at all,
     `asideRoomy` room to do it without the threads rail giving up its own. */
  const [asideRoomy, setAsideRoomy] = useState(false);
  /* The artifact panel's own two pieces of state, declared here because the
     measuring effect below closes the trailing seat when it loses its room. */
  const [artifactEmptyOpen, setArtifactEmptyOpen] = useState(false);
  const [artifactExpandedWanted, setArtifactExpanded] = useState(false);
  /* Only the crossing matters, not every measurement. It starts as if the
     seat had been wide, so a widget that mounts narrow counts as having
     left rail territory: a panel held over from a wider life (the provider
     keeps the artifact across a remount) does not come back as a sheet
     nobody asked for, and `defaultOpen` stays an inline-only promise. */
  const wasAsideWideRef = useRef(true);
  /* No sheet shows before the first measurement: until then the seat is
     assumed narrow, and a panel asked open at mount (`defaultOpen`) would
     paint one frame as a sheet over the conversation before the measure
     closes it. */
  const [seatMeasured, setSeatMeasured] = useState(false);
  useEffect(() => {
    if (!hasRails) return;
    const host = railsHostRef.current;
    if (!host) return;
    const measure = () => {
      const width = host.clientWidth;
      const wide = width >= THREADS_RAIL_MIN_WIDTH;
      const asideRoom = width >= ASIDE_RAIL_MIN_WIDTH;
      setThreadsWide(wide);
      setAsideWide(asideRoom);
      setAsideRoomy(width >= ASIDE_WITH_THREADS_MIN_WIDTH);
      /* Growing into rail territory retires the sheet, so it cannot pop
         back open on a later trip below the breakpoint. */
      if (wide) setThreadsOpen(false);
      /* Leaving rail territory closes whichever panel holds the trailing
         seat rather than handing it to the sheet; growing back in does not
         reopen it. A panel opens because someone asked, and a sheet nobody
         asked for covers the conversation. */
      if (wasAsideWideRef.current && !asideRoom) {
        setAsideOpen(false);
        setArtifactEmptyOpen(false);
        setArtifactExpanded(false);
        closeArtifact();
      }
      wasAsideWideRef.current = asideRoom;
      setSeatMeasured(true);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    return () => observer.disconnect();
  }, [hasRails, closeArtifact]);
  const closeThreads = () => setThreadsOpen(false);

  /* Whether the widget is too narrow for a raised shell mode, measured on
     its outermost element (the rails row, or the column without rails). */
  const [shellNarrow, setShellNarrow] = useState(false);
  useEffect(() => {
    if (!layout || layout === 'flush') return;
    const host = railsHostRef.current ?? composerRef.current?.closest<HTMLElement>('.ds-chat-widget');
    if (!host) return;
    const measure = () => setShellNarrow(host.clientWidth < THREADS_RAIL_MIN_WIDTH);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    return () => observer.disconnect();
  }, [layout, hasRails]);

  /* ---------- the artifact panel ----------
     The trailing seat holds one panel at a time: an artifact on stage
     stands in for the agent pane, which returns when the artifact closes if
     it was up. The panel is drawn from the artifact the provider holds; the
     last one is kept through the exit, so a closing panel does not empty
     before it has gone. */
  const artifactId = useId();
  /* The panel can be up with nothing on stage: the header button opens it
     before the conversation has made anything, onto an empty state. */
  const artifactShown = artifacts && (artifact !== null || artifactEmptyOpen);
  const [heldArtifact, setHeldArtifact] = useState(artifact);
  if (artifactShown && artifact !== heldArtifact) setHeldArtifact(artifact);
  const artifactInline = artifactShown && asideWide;
  const artifactExpanded = artifactInline && artifactExpandedWanted;
  const closeArtifactPanel = () => {
    setArtifactExpanded(false);
    setArtifactEmptyOpen(false);
    closeArtifact();
  };
  /* Drag-to-size, inline seat only: the card's leading edge is a grip. The
     panel's trailing edge is fixed, so its width grows as the pointer moves
     toward the conversation, which keeps a floor of its own. During the drag
     the pointer writes the variable straight onto the row, so the transcript
     does not re-render per frame; the commit on release makes React agree.
     A mouse affordance, like the dock's widen grip: the panel is fully
     usable at its resting share without it. */
  const [artifactWidth, setArtifactWidth] = useState<number | null>(null);
  const [artifactResizing, setArtifactResizing] = useState(false);
  const artifactRailRef = useRef<HTMLDivElement | null>(null);
  const artifactDragRef = useRef<{ startX: number; width: number; max: number; next: number; sign: 1 | -1 } | null>(null);
  const beginArtifactResize = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.pointerType === 'mouse' && e.button !== 0) || artifactDragRef.current) return;
    const rail = artifactRailRef.current;
    const column = railsHostRef.current?.querySelector<HTMLElement>(':scope > .ds-chat-widget');
    if (!rail || !column) return;
    const width = rail.getBoundingClientRect().width;
    const spare = column.getBoundingClientRect().width - ARTIFACT_MIN_COLUMN_WIDTH;
    artifactDragRef.current = { startX: e.clientX, width, max: width + Math.max(0, spare), next: width, sign: inlineSign(rail) };
    e.currentTarget.setPointerCapture(e.pointerId);
    setArtifactResizing(true);
  };
  const moveArtifactResize = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = artifactDragRef.current;
    if (!drag) return;
    // The pane sits at the inline end, so dragging toward the start widens
    // it: leftward in English, rightward in Arabic.
    const grown = drag.width - (e.clientX - drag.startX) * drag.sign;
    drag.next = Math.round(Math.min(drag.max, Math.max(ARTIFACT_MIN_COLUMN_WIDTH, grown)));
    railsHostRef.current?.style.setProperty('--ds-chat-artifact-width', `${drag.next}px`);
  };
  const endArtifactResize = () => {
    const drag = artifactDragRef.current;
    if (!drag) return;
    artifactDragRef.current = null;
    setArtifactWidth(drag.next);
    setArtifactResizing(false);
  };

  /* The header button reopens the conversation's newest artifact. */
  const latestArtifact = useMemo(() => {
    for (let index = turns.length - 1; index >= 0; index -= 1) {
      const cards = turnCards(turns[index]);
      for (let card = cards.length - 1; card >= 0; card -= 1) {
        const found = cardArtifact(cards[card]);
        if (found) return found;
      }
    }
    return null;
  }, [turns]);
  /* An artifact that arrives while the visitor is watching opens itself,
     where there is room to seat it beside the conversation. In the sheet's
     territory it waits for its tile: a sheet nobody asked for covers the
     answer that announced it. Turns already in the thread at mount are not
     arrivals. */
  const seenArtifactTurns = useRef<Set<string> | null>(null);
  const asideWideRef = useRef(asideWide);
  useEffect(() => {
    asideWideRef.current = asideWide;
  }, [asideWide]);
  useEffect(() => {
    if (!artifacts) return;
    const carrying = turns.filter((turn) => turnCards(turn).some((card) => cardArtifact(card)));
    if (seenArtifactTurns.current === null) {
      seenArtifactTurns.current = new Set(carrying.map((turn) => turn.id));
      return;
    }
    for (const turn of carrying) {
      if (seenArtifactTurns.current.has(turn.id)) continue;
      seenArtifactTurns.current.add(turn.id);
      const arrived = turnCards(turn).map((card) => cardArtifact(card)).filter(Boolean).pop();
      if (arrived && asideWideRef.current) openArtifact(arrived);
    }
  }, [artifacts, turns, openArtifact]);

  /* The inline threads rail yields to a trailing panel that needs its room,
     the agent pane and the artifact alike: under the roomy threshold the
     history goes back behind the header's hamburger. An expanded artifact
     takes the conversation's room, not the history's, so the rail stays. */
  const trailingUp = artifactInline || (Boolean(renderAside) && asideOpen && asideWide);
  const threadsInline = threadsWide && !(trailingUp && !asideRoomy);
  const railNamesChat =
    builtInThreads && threadsInline && (threadsProps?.logoText ?? title) === title;

  /* The room the artifact seat has before the conversation drops under its
     floor: the row less the history rail, the conversation's floor and the
     seats' inset either side. ChatWidget.css holds the artifact card at the
     smaller of its resting width and this room, so the card keeps one
     width through the open and close glide and is never cut off when the
     row is narrow. Written straight to the row on every resize, so a
     window drag never re-renders the transcript. */
  useEffect(() => {
    if (!artifacts) return;
    const host = railsHostRef.current;
    if (!host) return;
    const measure = () => {
      /* The history's room: the legacy rail, or the built-in AppSidebar and
         its side panel while it shows. */
      const taken = Array.from(
        host.querySelectorAll<HTMLElement>(
          ':scope > .ds-chat-widget__threads-rail, :scope > .ds-chat-widget__history, :scope > .ds-app-sidebar__panel--visible',
        ),
      ).reduce((sum, el) => sum + el.offsetWidth, 0);
      const inset = parseFloat(getComputedStyle(host).getPropertyValue('--ds-chat-artifact-inset')) || 0;
      const room = host.clientWidth - taken - ARTIFACT_MIN_COLUMN_WIDTH - inset * 2;
      host.style.setProperty('--ds-chat-artifact-room', `${Math.max(0, Math.round(room))}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    const threadsRail = host.querySelector<HTMLElement>(
      ':scope > .ds-chat-widget__threads-rail, :scope > .ds-chat-widget__history',
    );
    if (threadsRail) observer.observe(threadsRail);
    return () => observer.disconnect();
  }, [artifacts, threadsInline]);

  /* The inline rail glides to its pane's own width, which only the pane
     knows: measured here and handed to the stylesheet as a variable, written
     straight onto the node so a pane that resizes does not re-render the
     transcript. A pane with no width of its own measures nothing and the
     rail falls back to its content's width, unanimated. */
  const asideRailRef = useRef<HTMLDivElement | null>(null);
  const asideMounted = Boolean(renderAside) && asideWide;
  useEffect(() => {
    if (!asideMounted) return;
    const rail = asideRailRef.current;
    const card = rail?.firstElementChild as HTMLElement | null;
    const pane = card?.firstElementChild as HTMLElement | null;
    if (!rail || !card || !pane) return;
    const measure = () => {
      const width = pane.offsetWidth + (card.offsetWidth - card.clientWidth);
      if (pane.offsetWidth > 0) rail.style.setProperty('--ds-chat-aside-width', `${width}px`);
      else rail.style.removeProperty('--ds-chat-aside-width');
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(pane);
    return () => observer.disconnect();
  }, [asideMounted]);

  /* One panel, two seats. `asideShown` is what the visitor can actually see,
     so it drives the toggle, the header button and the Escape order alike. */
  const asideId = useId();
  const asideShown = Boolean(renderAside) && asideOpen && !artifactShown;
  const closeAside = () => setAsideOpen(false);
  const toggleAside = () => {
    /* Asking for the agent while an artifact holds the seat swaps them. */
    if (artifactShown) {
      closeArtifactPanel();
      setAsideOpen(true);
      return;
    }
    setAsideOpen((current) => !current);
  };

  /* The starters sit in one of two places: under the centred composer on
     the desktop welcome, directly above the bottom-pinned one on a phone.
     Rendered where they show, not reordered with CSS, so the tab order
     follows the visual order in both layouts. */
  const startersNode = isEmpty && showStarters && starters.length > 0 && (
    <div
      className="ds-chat-widget__starters"
      /* Over the keyboard, a press on a starter keeps the composer's focus,
         as a messaging app's suggestions do: the keyboard stays up, and
         nothing moves under the pointer before the click lands. */
      onMouseDown={phoneStack ? (e) => e.preventDefault() : undefined}
      onBlur={(e) => {
        if (phoneStack && !inStack(e.relatedTarget)) leaveStack();
      }}
    >
      <PromptSuggestions
        layout={startersLayout}
        numbered={startersLayout === 'list' && startersNumbered}
        title={startersLayout === 'list' ? startersTitle || undefined : undefined}
        aria-label={startersLayout === 'list' && startersTitle ? undefined : startersLabel}
        pending={startersThinking}
        pendingCount={starters.length}
        entrance={startersEntrance}
        suggestions={starters}
        onPreviewChange={startersPreview ? (starter) => setStarterPreview(starter?.label ?? null) : undefined}
        onValueChange={(id) => {
          const starter = starters.find((s) => s.id === id);
          if (starter && send(starter.label, { content: sentContext(), keepContext })) focusComposer();
        }}
      />
    </div>
  );

  const widgetsNode = isEmpty && widgets && (
    <div className="ds-chat-widget__widgets">{widgets}</div>
  );

  /* The widget's own controls. Every one of them acts on the whole widget,
     so where a trailing panel can seat inline they live at the card's own
     top trailing corner (see `actionsFloat` below): a cluster stranded
     mid-card above the conversation column reads as the column's chrome
     instead. On a narrower widget they sit in the chat header. The buttons
     self-label with tooltips, opening downward because the header hugs the
     panel's clipped top edge. */
  /* A panel seated inline on the trailing edge, whichever tenant it is. */
  const trailingInline = (asideShown && asideWide) || artifactInline;
  /* Wherever the widget is wide enough to seat a trailing panel inline, its
     controls have one home for good: the card's own top trailing corner,
     over the header row with no panel up and over the panel's top inset with
     one. They used to move between the chat header and that corner as a
     panel opened and closed, which remounted every button and, on the way
     out, landed them on a column that was still narrow. One home means
     nothing moves and nothing remounts. The header keeps a spacer of the
     cluster's size while no panel is up, so the title still stops short of
     the controls. */
  const actionsFloat = (Boolean(renderAside) || artifacts) && asideWide;
  /* With the inline threads rail offered, its own new-thread row is the one
     New chat. Keyed on the rail having room, not on whether an open artifact
     has borrowed it: the cluster should not gain a button because a panel
     opened. */
  const showNewChat = !(renderThreads && threadsWide);
  /* The seats the provider offers (its `placements`), in the roster's order. */
  const offeredPlacements = CHAT_PLACEMENTS.filter(({ id }) => placements.includes(id));
  const actionCount =
    Number(showNewChat) +
    Number(Boolean(renderAside)) +
    Number(artifacts) +
    Number(placementEnabled) +
    Number(fullscreenEnabled) +
    Number(closeEnabled);
  /* The header's controls take the shell's density, so a chat docked
     beside a compact rail and bar draws its controls at their height. */
  const shellSize = useAppShellSize(sizeProp);
  const headerActions = (
    <>
      {showNewChat && (
        <IconButton
          icon="edit_square"
          variant="tertiary"
          label={newChatLabel}
          tooltipPosition="bottom"
          size={shellSize}
          onClick={() => {
            reset();
            setDraft('');
            /* A phone's new chat opens on the welcome, keyboard down. */
            if (!phone) focusComposer();
          }}
        />
      )}
      {/* The agent toggle holds its seat whether the panel is up or not, and
          says which. A control that vanishes when it is on is a control
          nobody learns. */}
      {renderAside && (
        <IconButton
          /* The agent's own mark, the same seed the pane's portrait uses, so
             the toggle and the panel it opens read as one character. */
          icon={<PixelAvatar name={title} size="sm" />}
          variant="tertiary"
          className={asideShown ? 'ds-chat-widget__agent-toggle--on' : undefined}
          label={asideShown ? hideAgentLabel : showAgentLabel}
          tooltipPosition="bottom"
          size={shellSize}
          aria-expanded={asideShown}
          aria-controls={asideShown ? asideId : undefined}
          onClick={toggleAside}
        />
      )}
      {/* The artifact toggle, the agent toggle's sibling, and like it the
          one control both ways: it opens the panel on the conversation's
          newest artifact (or, before there is one, on the empty state) and
          closes whatever is up. */}
      {artifacts && (
        <IconButton
          icon={artifactShown ? 'right_panel_close' : 'right_panel_open'}
          variant="tertiary"
          className={artifactShown ? 'ds-chat-widget__agent-toggle--on' : undefined}
          label={artifactShown ? hideArtifactLabel : showArtifactLabel}
          tooltipPosition="bottom"
          size={shellSize}
          aria-expanded={artifactShown}
          aria-controls={artifactShown ? artifactId : undefined}
          onClick={() => {
            if (artifactShown) closeArtifactPanel();
            else if (latestArtifact) openArtifact(latestArtifact);
            else setArtifactEmptyOpen(true);
          }}
        />
      )}
      {/* Placement: one menu naming every seat, the current one checked.
          Full screen has no placement, so the button goes inert there but
          keeps its seat. */}
      {placementEnabled && (
        <span className="ds-chat-widget__placement-menu">
          <DropdownMenu
            align="end"
            trigger={
              <IconButton
                icon={chatPlacement(placement).icon}
                variant="tertiary"
                label={placementLabel}
                tooltipPosition="bottom"
          size={shellSize}
                disabled={isFull}
              />
            }
            items={[
              {
                type: 'group',
                label: placementLabel,
                items: offeredPlacements.map(({ id, label, icon }) => ({
                  label: placementLabels?.[id] ?? label,
                  icon,
                  selected: placement === id,
                  onClick: () => setPlacement(id),
                })),
              },
            ]}
          />
        </span>
      )}
      {fullscreenEnabled && (
        <IconButton
          icon={isFull ? 'close_fullscreen' : 'open_in_full'}
          variant="tertiary"
          label={isFull ? exitFullscreenLabel : enterFullscreenLabel}
          tooltipPosition="bottom"
          size={shellSize}
          onClick={() => setView(isFull ? 'panel' : 'full')}
        />
      )}
      {closeEnabled && (
        <IconButton
          icon="close"
          variant="tertiary"
          label={closeLabel}
          tooltipPosition="bottom"
          size={shellSize}
          onClick={() => setOpen(false)}
        />
      )}
    </>
  );

  /* With attachments on, the whole chat column is the drop target, so a
     file dragged anywhere over the conversation lands. The zone renders the
     same root div and passes everything through. */
  const ChatRoot: React.ElementType = fileAttachments ? AttachmentDropZone : 'div';
  const dropProps = fileAttachments
    ? { ...attachmentDropZoneLabels, onFilesSelected: queue.add, hint: attachHint }
    : {};

  /* When the welcome screen scrolls as a page, the root is the scroll
     container and takes the thread's treatment: its scrollbar shows only
     while scrolling is actually happening, and settles away after. */
  const [rootScrolling, setRootScrolling] = useState(false);
  const rootSettleTimer = useRef<number | undefined>(undefined);
  const handleRootScroll = () => {
    if (widgetsLayout !== 'scroll') return;
    setRootScrolling(true);
    window.clearTimeout(rootSettleTimer.current);
    rootSettleTimer.current = window.setTimeout(() => setRootScrolling(false), MOTION_SCROLL_SETTLE_MS);
  };
  useEffect(() => () => window.clearTimeout(rootSettleTimer.current), []);

  /* The shell recipe's markers (src/behaviors/shell.css), on the widget's
     outermost element: the rails row when it has one, else the column. A
     raised mode needs room for its gap and edges, so a widget narrower than
     the inline rail's threshold lays out flush on the solid backdrop
     instead, the plain page every mode gives way to on a phone. */
  const shellMode = layout && layout !== 'flush' && shellNarrow ? 'flush' : layout;
  const shellBackdrop = shellMode === layout ? backdrop : 'solid';
  const shellAttrs = shellMode
    ? { 'data-ds-shell': shellMode, 'data-ds-shell-backdrop': shellMode === 'flush' ? shellBackdrop : undefined }
    : {};

  const chatColumn = (
    <ChatRoot
      {...dropProps}
      {...(hasRails ? {} : shellAttrs)}
      className={`ds-chat-widget ${renderThreads ? 'ds-chat-widget--with-threads' : ''}${shellSize === 'compact' ? ' ds-chat-widget--compact-shell' : ''}`}
      data-ds-shell-size={shellSize === 'compact' ? 'compact' : undefined}
      data-compact={compact || undefined}
      data-phone={phone || undefined}
      data-stack={phoneStack || undefined}
      data-stack-leaving={(phoneLeaving && !phoneStack) || undefined}
      data-widgets={widgetsNode ? widgetsLayout : undefined}
      data-widgets-wide={widgetsNode && widgetsWidth === 'wide' ? '' : undefined}
      data-scrolling={(widgetsNode && widgetsLayout === 'scroll' && rootScrolling) || undefined}
      onScroll={handleRootScroll}
      /* With a trailing panel up the header carries neither the controls
         nor their spacer, so the row has to be told to keep the height they
         were giving it. */
      data-lifted-actions={trailingInline || undefined}
      /* Escape steps out of the takeover first; the host's own Escape
         handling (closing the panel) takes over once back in panel view. */
      onKeyDown={(e: React.KeyboardEvent) => {
        /* An Escape a menu or picker inside the widget already handled (it
           calls preventDefault) closed that layer: one press, one layer. */
        if (e.key === 'Escape' && e.defaultPrevented) return;
        /* A rail sheet is the topmost layer, so Escape settles it before
           the takeover or the host panel hear anything: one layer per press. */
        if (
          e.key === 'Escape' &&
          ((threadsOpen && !builtInThreads) || (asideShown && !asideWide) || (artifactShown && !asideWide))
        ) {
          e.stopPropagation();
          if (threadsOpen && !builtInThreads) closeThreads();
          else if (artifactShown) closeArtifactPanel();
          else closeAside();
          return;
        }
        if (e.key === 'Escape' && isFull) {
          e.stopPropagation();
          setView('panel');
        }
      }}
      /* On the welcome screen the whole panel is an invitation to type, so a
         click on its dead space lands focus in the composer, unless it hit a
         real control, or the visitor was selecting the greeting text. */
      onClick={(e: React.MouseEvent) => {
        if (!isEmpty) return;
        const target = e.target as HTMLElement;
        if (target.closest("button, a, input, textarea, [role='button']")) return;
        if (window.getSelection()?.toString()) return;
        focusComposer();
      }}
    >
      <div className="ds-chat-widget__top">
        <ChatHeader
          title={
            <span className="ds-chat-widget__brand">
              {renderThreads && !threadsInline && (
                <IconButton
                  icon="menu"
                  variant="tertiary"
                  label={openThreadsLabel}
                  tooltipPosition="bottom"
          size={shellSize}
                  aria-controls={builtInThreads ? historyId : undefined}
                  aria-expanded={builtInThreads ? threadsOpen : undefined}
                  onClick={() => setThreadsOpen(true)}
                />
              )}
              {typeof logo === 'string' ? <img src={logo} alt="" width={20} height={20} /> : logo}
              {/* A rail seated beside the header is the chat's brand row,
                  its mark at the top whether expanded or folded to icons,
                  so the header does not name the chat a second time; the
                  name returns when the rail gives way to the drawer. */}
              {!railNamesChat && <span className="ds-chat-widget__brand-name">{title}</span>}
            </span>
          }
          actions={
            /* With the agent rail seated inline the cluster moves to the
               widget's own right edge (see headerActions). */
            !actionsFloat ? (
              headerActions
            ) : trailingInline ? undefined : (
              <span
                className="ds-chat-widget__actions-spacer"
                style={{ '--ds-chat-action-count': actionCount } as React.CSSProperties}
                aria-hidden="true"
              />
            )
          }
        />

        {tabsNode && <div className="ds-chat-widget__tabs-row">{tabsNode}</div>}

        <div className="ds-chat-widget__body">
          <ArtifactSeatContext.Provider value={artifacts}>
          <ResponseActionsLabelsContext.Provider value={responseActionsLabels}>
          <FollowupSuggestionsLabelContext.Provider value={followupsLabel}>
          <SentContextContext.Provider value={threadSentContext}>
          <span className="ds-visually-hidden" aria-live="polite">
            {open ? announcedContext : ''}
          </span>
          <ChatThread {...chatThreadLabels} className="ds-chat-widget__thread" flow={flow}>
            {/* One array, so the live turn and its committed form match by
                key: split expressions are separate children slots and React
                would remount across them. */}
            {[
              ...turns.map((turn) =>
                turn.bare ? (
                  /* Conversation furniture (a day marker): the injected
                     content stands alone in the thread, no message chrome. */
                  <div key={turn.id}>{turn.content}</div>
                ) : turn.role === 'user' ? (
                  /* Files ride above the bubble on the sender's side; a turn
                     of files alone draws no bubble. */
                  <ChatMessage
                    key={turn.id}
                    role="user"
                    attachments={
                      turn.attachments ? (
                        <AttachmentGroup
                          {...attachmentGroupLabels}
                          align="end"
                          items={turn.attachments}
                          renderPreview={renderAttachmentPreview}
                          onDownload={onAttachmentDownload}
                        />
                      ) : (
                        <>
                          {turn.content}
                          {turnCards(turn).map((card, index) => (
                            <TurnCard key={index} card={card} />
                          ))}
                        </>
                      )
                    }
                  >
                    {turn.reply ? (
                      <ReplyBody reply={turn.reply} text={turn.text} missingLabel={questionSummaryLabels?.missingLabel} />
                    ) : mentions && turn.text ? (
                      <MentionText text={turn.text} sources={mentions} />
                    ) : (
                      turn.text
                    )}
                  </ChatMessage>
                ) : (
                  <AssistantTurn key={turn.id} turn={turn} labels={turnLabels} />
                )
              ),
              ...(live ? [<AssistantTurn key={live.id} live={live} labels={turnLabels} />] : []),
            ]}
          </ChatThread>
          </SentContextContext.Provider>
          </FollowupSuggestionsLabelContext.Provider>
          </ResponseActionsLabelsContext.Provider>
          </ArtifactSeatContext.Provider>

          {/* Welcome greeting: an overlay on the empty thread, sitting just
              above the centred composer; centred in the empty thread on a
              phone, where the composer is pinned to the bottom. */}
          {isEmpty && (
            <div className="ds-chat-widget__welcome">
              <ChatWelcome
                logo={welcomeLogo}
                showGreeting={showGreeting}
                greetings={greetings}
                tagline={tagline}
                description={welcomeDescription}
                align={welcomeAlign}
              />
            </div>
          )}
        </div>
      </div>

      {/* Phone welcome: the items lead the composer, so they sit between the
          greeting and the input rather than between the input and the
          keyboard; the starters closest to it. */}
      {phonePinned && widgetsNode}
      {phoneStack && startersNode}

      <footer
        ref={footerRef}
        className="ds-chat-widget__footer"
        onFocus={(e) => {
          if (e.target !== composerRef.current) return;
          const root = e.currentTarget.closest<HTMLElement>('.ds-chat-widget');
          const top = root?.querySelector<HTMLElement>('.ds-chat-widget__top');
          if (phone && !phonePinned && !phoneLeaving && top) {
            root?.style.setProperty('--ds-chat-widget-top-rest', `${top.offsetHeight}px`);
          }
          setComposerFocused(true);
          setPhoneLeaving(false);
          /* The welcome page starts again from its top, where the composer
             settles; a page scrolled down to the widgets would leave it
             off screen. */
          if (phone) e.currentTarget.closest('.ds-chat-widget')?.scrollTo({ top: 0 });
        }}
        onBlur={(e) => {
          if (e.target === composerRef.current && !inStack(e.relatedTarget)) leaveStack();
        }}
        onTransitionEnd={(e) => {
          if (e.target === composerBox() && e.propertyName === 'translate') endReturn(e.currentTarget);
        }}
      >
        <div className="ds-chat-widget__composer">
          <Composer
            {...composerLabels}
            ref={composerRef}
            placeholder={questionsOpen ? questionsPlaceholder : placeholder}
            /* The starter under the pointer, rolled in where it would be typed. */
            placeholderPreview={startersPreview ? starterPreview : undefined}
            disabled={questionsOpen}
            sendLabel={sendLabel}
            /* Nothing to seat in the footer, no footer: the one-row composer. */
            inline={composerHasActions ? false : 'chat'}
            /* By default the ring is for the agent at work: focus keeps the plain border, so the reply's live status holds the eye. */
            aiGlow={composerGlow}
            glass={composerGlass}
            value={draft}
            onValueChange={setDraft}
            onSubmit={handleSubmit}
            streaming={streaming}
            onStop={stop}
            context={context ? (context.note ?? defaultContextNote(context.label)) : undefined}
            contextIcon={contextIcon}
            contextPlacement={contextPlacement}
            onContextClear={context?.onClear}
            contextClearLabel={contextClearLabel}
            mentions={mentions}
            {...(fileAttachments
              ? {
                  files: queue.items,
                  onFilesSelected: queue.add,
                  onFileRemove: queue.remove,
                  pasteThreshold: LONG_PASTE_CHARS,
                  onPasteAsAttachment: (text: string) => queue.addText(text, pastedTextLabel),
                }
              : {})}
            actions={
              /* A host can slot its own leading actions. The default is the
                 model picker over the host's model list: the pick rides on
                 the next send, the server clamps it to the day's budget, and
                 the selection follows the server's default until the visitor
                 chooses. */
              composerActions ??
              (pickerModels.length > 0 ? (
                <ModelPicker
                  {...modelPickerLabels}
                  models={pickerModels}
                  value={pickerValue}
                  onValueChange={setChosenModel}
                  placement="top"
                  aria-label={modelPickerLabel}
                />
              ) : undefined)
            }
          />
        </div>
      </footer>

      {/* The bottom region: starters at its top, disclaimer pinned to its
          bottom in every state. Grown while the chat is empty (centring the
          composer), collapsing on the first utterance. */}
      <div
        className={`ds-chat-widget__bottom ${isEmpty ? 'ds-chat-widget__bottom--welcome' : ''} ${
          widgetsNode ? 'ds-chat-widget__bottom--widgets' : ''
        } ${disclaimer ? '' : 'ds-chat-widget__bottom--bare'}`}
      >
        {!phoneStack && startersNode}
        {!phonePinned && widgetsNode}
        {disclaimer && (
          <div className="ds-chat-widget__disclaimer-row">
            <p className="ds-chat-widget__disclaimer">{disclaimer}</p>
          </div>
        )}
      </div>
    </ChatRoot>
  );

  if (!hasRails) return chatColumn;

  /* With a rail on either edge, the widget becomes a row: the history (or,
     narrow, the hamburger-summoned sheet) leading, the agent rail (or,
     narrow, the bottom sheet the header button raises) trailing, the
     conversation between them. The size is handed on, so the built-in
     history rail (an AppSidebar) draws at the chat's density. */
  return (
    <AppShellSizeProvider size={shellSize}>
    <div
      ref={railsHostRef}
      className={`ds-chat-widget__rails${shellSize === 'compact' ? ' ds-chat-widget--compact-shell' : ''}`}
      data-ds-shell-size={shellSize === 'compact' ? 'compact' : undefined}
      {...shellAttrs}
      data-artifact-expanded={artifactExpanded || undefined}
      data-artifact-sized={artifactWidth !== null || artifactResizing || undefined}
      data-artifact-resizing={artifactResizing || undefined}
      /* The cluster's size rides the rails too, so an inset panel's header
         keeps room for exactly the controls that float over it. */
      style={
        {
          '--ds-chat-action-count': actionCount,
          ...(artifactWidth !== null ? { '--ds-chat-artifact-width': `${artifactWidth}px` } : {}),
        } as React.CSSProperties
      }
      onKeyDown={(event) => {
        /* Expanded, the conversation is off stage and cannot hear the key:
           Escape steps the artifact back beside it. */
        if (event.key === 'Escape' && artifactExpanded && !event.defaultPrevented) {
          event.stopPropagation();
          setArtifactExpanded(false);
        }
      }}
    >
      {builtInThreads ? (
        <RailSeatContext.Provider
          value={{
            form: threadsInline ? 'rail' : 'drawer',
            drawerOpen: threadsOpen,
            setDrawerOpen: setThreadsOpen,
            layout: shellMode,
            id: historyId,
          }}
        >
          <ChatThreads
            {...threadsProps}
            logoText={threadsProps?.logoText ?? title}
            overlay={!threadsInline}
            close={closeThreads}
          />
        </RailSeatContext.Provider>
      ) : (
        renderThreads &&
        threadsInline && (
          <div className="ds-chat-widget__threads-rail">
            {renderThreads({ overlay: false, close: closeThreads })}
          </div>
        )
      )}
      {chatColumn}
      {/* The widget's controls at the widget's edge, floating over the
          rail's top inset, which is empty by construction. Ahead of the rail
          in the DOM as well as above it on screen, so the keyboard reaches
          the card's own controls before the panel's contents. */}
      {actionsFloat && (
        <div className="ds-chat-widget__rail-actions">{headerActions}</div>
      )}
      {/* The inline pane stays mounted while the widget is wide enough to
          seat it, so opening and closing can glide (ChatWidget.css owns the
          choreography); closed, it is inert and hidden from assistive
          technology, the same contract as the sheet below. */}
      {renderAside && asideWide && (
        <div
          ref={asideRailRef}
          className={`ds-chat-widget__aside-rail ${asideShown ? 'ds-chat-widget__aside-rail--open' : ''}`}
          id={asideId}
          inert={!asideShown || undefined}
        >
          <div className="ds-chat-widget__aside-rail-inner">{renderAside({ overlay: false, close: closeAside })}</div>
        </div>
      )}
      {/* The artifact's inline seat: mounted while the widget is wide enough
          to hold it, so opening and closing can glide; closed, it is inert
          and out of the accessibility tree, the aside rail's contract. */}
      {/* The size grip: a zero-width seat on the card's leading edge, its
          grab zone straddling the border. Not offered expanded, where there
          is no conversation to trade room with. */}
      {artifactInline && !artifactExpanded && (
        <div
          className={`ds-chat-widget__artifact-grip ${artifactResizing ? 'ds-chat-widget__artifact-grip--resizing' : ''}`}
          aria-hidden="true"
          onPointerDown={beginArtifactResize}
          onPointerMove={moveArtifactResize}
          onPointerUp={endArtifactResize}
          onPointerCancel={endArtifactResize}
        />
      )}
      {artifacts && asideWide && (
        <div
          ref={artifactRailRef}
          className={`ds-chat-widget__artifact-rail ${artifactShown ? 'ds-chat-widget__artifact-rail--open' : ''}`}
          id={artifactId}
          inert={!artifactShown || undefined}
        >
          <div className="ds-chat-widget__artifact-rail-inner">
            <ChatArtifactPane
              artifact={heldArtifact}
              expanded={artifactExpanded}
              onExpandedChange={setArtifactExpanded}
              onClose={closeArtifactPanel}
              artifactPanelLabels={artifactPanelLabels}
              emptyPanelTitle={artifactPanelTitle}
              emptyTitle={artifactEmptyTitle}
              emptyDescription={artifactEmptyDescription}
            />
          </div>
        </div>
      )}
      {artifacts && !asideWide && (
        <div
          className={`ds-chat-widget__aside-overlay ${
            artifactShown && seatMeasured ? 'ds-chat-widget__aside-overlay--open' : ''
          }`}
        >
          <button
            type="button"
            className="ds-chat-widget__rail-scrim"
            aria-label={closeArtifactLabel}
            tabIndex={artifactShown && seatMeasured ? 0 : -1}
            onClick={closeArtifactPanel}
          />
          <div
            className="ds-chat-widget__aside-sheet ds-chat-widget__aside-sheet--artifact"
            id={artifactId}
          >
            <span className="ds-chat-widget__aside-grabber" aria-hidden="true" />
            <div className="ds-chat-widget__aside-sheet-body">
              <ChatArtifactPane
                artifact={heldArtifact}
                onClose={closeArtifactPanel}
                artifactPanelLabels={artifactPanelLabels}
                emptyPanelTitle={artifactPanelTitle}
                emptyTitle={artifactEmptyTitle}
                emptyDescription={artifactEmptyDescription}
              />
            </div>
          </div>
        </div>
      )}
      {renderThreads && !builtInThreads && !threadsInline && (
        <div
          className={`ds-chat-widget__threads-overlay ${
            threadsOpen ? 'ds-chat-widget__threads-overlay--open' : ''
          }`}
        >
          <button
            type="button"
            className="ds-chat-widget__rail-scrim"
            aria-label={closeThreadsLabel}
            tabIndex={threadsOpen ? 0 : -1}
            onClick={closeThreads}
          />
          <div className="ds-chat-widget__threads-sheet">
            {renderThreads({ overlay: true, close: closeThreads })}
          </div>
        </div>
      )}
      {renderAside && !asideWide && (
        <div
          className={`ds-chat-widget__aside-overlay ${
            asideShown && seatMeasured ? 'ds-chat-widget__aside-overlay--open' : ''
          }`}
        >
          <button
            type="button"
            className="ds-chat-widget__rail-scrim"
            aria-label={closeAgentLabel}
            tabIndex={asideShown && seatMeasured ? 0 : -1}
            onClick={closeAside}
          />
          <div className="ds-chat-widget__aside-sheet" id={asideId}>
            {/* The grabber is the mark that says "sheet", not a handle:
                dragging is the scrim's and the Escape key's job here. */}
            <span className="ds-chat-widget__aside-grabber" aria-hidden="true" />
            <div className="ds-chat-widget__aside-sheet-body">
              {renderAside({ overlay: true, close: closeAside })}
            </div>
          </div>
        </div>
      )}
    </div>
    </AppShellSizeProvider>
  );
}
