'use client';

import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { AttachmentTile, type AttachmentTileProps } from '../Attachment/AttachmentTile';
import { formatBytes } from '../Attachment/fileTypes';
import type { AttachmentItem } from '../Attachment/fileTypes';
import { Button } from '../Button/Button';
import { IconButton } from '../IconButton/IconButton';
import {
  MentionMenu,
  MentionText,
  findMentionItems,
  insertMention,
  mentionListboxId,
  openMentionQuery,
  mentionOptionId,
} from '../Mention/Mention';
import type { MentionItem, MentionSource } from '../Mention/Mention';
import '../../fonts/material-symbols.css';
import './Composer.css';
import '../../behaviors/visually-hidden.css';
import { useLocale } from '../../behaviors/LocaleProvider';
import { mirrorClass } from '../../behaviors/direction';
import { TextSwap } from '../../behaviors/TextSwap';
import { useLayer } from '../../behaviors/useLayer';
import { useAnchoredPosition } from '../../behaviors/useAnchoredPosition';

/** Props owned by Composer itself — everything else falls through to the <textarea>. */
type ComposerOwnProps = {
  /** Current value for controlled use. Pair with `onValueChange`. */
  value?: string;
  /** Initial value for uncontrolled use. */
  defaultValue?: string;
  /**
   * Convenience callback receiving the value directly.
   * Fires alongside `onChange`, which keeps the standard React event signature
   * so form libraries work unmodified.
   */
  onValueChange?: (value: string) => void;
  /**
   * Fires with the current value on Enter (without Shift) and on the send
   * button — never while `streaming`, never while a file in `files` is
   * still uploading, and never when there is nothing to send. Text is
   * enough, and so is a ready file on its own, in which case the value is
   * an empty string. Composer does not clear the value: the consumer owns
   * it and clears it after a successful submit. Shadows the native
   * `onSubmit` attribute, which never fires on a textarea anyway.
   */
  onSubmit?: (value: string) => void;
  /**
   * A response is streaming: the send button becomes a stop button, submit
   * is blocked, and Enter is inert. The gradient ring is lit and turning
   * while this is true, unless `aiGlow` is `false`.
   */
  streaming?: boolean;
  /** Fires when the stop button is pressed while `streaming`. */
  onStop?: () => void;
  /** The mini composer's density (`inline` as `true`), matching a table's or a bar's: `compact` takes the smaller text, height and button. Every other composer has the one size, so it ignores this. */
  size?: 'default' | 'compact';
  /**
   * Words rolled into the empty field in place of its placeholder, such as
   * the starter under the pointer (PromptSuggestions' `onPreviewChange`), so
   * a person sees what a press would ask. Pass `null` at rest: the
   * placeholder rolls back in the same way. What is typed is never touched,
   * and a screen reader keeps hearing the real placeholder.
   */
  placeholderPreview?: string | null;
  /** One row with the send button on the text's line. `true` makes the shell exactly `size`'s control height, so it lines up with an Input or a table's toolbar: the mini composer, for AI input inside other content such as a table, never for a chat. `chat` gives the button a full-size control and room around it: for a chat with nothing to seat in a footer, where a `context` note inside takes a line of its own over the row. Above one row (`maxRows`), typing grows the shell with the send button held in the bottom corner. A placeholder stays on one line and ends in an ellipsis. */
  inline?: boolean | 'chat';
  /** Growth cap in text rows before the textarea scrolls internally. Defaults to 12 in a chat composer, or 3 in the mini composer. */
  maxRows?: number;
  /**
   * AiButton's slowly rotating gradient ring and glow on the shell, the
   * system's "a model is at work here" signal. `'streaming'`, the default,
   * lights it only while `streaming` is true and keeps the plain selected
   * border on focus, so the ring means the agent is working and nothing
   * else, and a resting composer never competes with a reply's live status.
   * `true` also lights it whenever the field is focused, in place of the
   * selected border. `false` never lights it.
   */
  aiGlow?: boolean | 'streaming';
  /**
   * Draws the shell as glass: the translucent glass fill over a backdrop
   * blur, for a composer standing on an image or a shader rather than a
   * plain page, so what is behind shows through softened. The AI glow's
   * halo, drawn to sit behind an opaque shell, stands down; its ring stays.
   * Off by default.
   */
  glass?: boolean;
  /**
   * Draws the shell as it looks while its field holds focus (the selected
   * border, and the AI glow where `aiGlow` is `true`) without moving focus,
   * for a composer shown rather than used: a recording that types into it, a
   * picture in a guide. Written on the shell as `data-focused`, which a
   * script driving the page from outside React can set the same way. It
   * changes the look alone, so nothing is announced and no key lands here.
   * Off by default.
   */
  focused?: boolean;
  /**
   * Contextual note rendered as a full-width, non-interactive chip — the
   * "what the model is looking at" line a chat host pins over the message
   * ("Looking at “Page name”"). `contextPlacement` decides where it sits.
   * One line: a note too long for the shell truncates with an ellipsis.
   * Composer owns the chip's chrome; the caller passes the text. A string
   * that changes swaps in place, the old words rising out as the new rise
   * in, and one shimmer passes across them; markup renders as it is.
   */
  context?: React.ReactNode;
  /**
   * Where the `context` chip sits. `inside` (the default) pins it at the very
   * top of the shell, above any attachments. `above` lifts it out of the
   * shell into its own bar a small gap above it, so it reads as what the
   * model can see rather than part of the message being typed. Either way
   * its icon starts on the shell's text rail, and a click on it focuses the
   * textarea.
   */
  contextPlacement?: 'inside' | 'above';
  /**
   * Icon at the left of the context chip — Material Symbol name (string,
   * e.g. `visibility`, `article`) or custom element (ReactNode). Decorative
   * and hidden from assistive technology — the chip's text carries the
   * meaning. None by default, matching the ai set's icon-free-unless-asked
   * convention.
   */
  contextIcon?: string | React.ReactNode;
  /**
   * Called by the context chip's clear button, which appears only when this
   * is set: for a host whose note follows something the reader focused (a
   * selection, a highlighted passage) and can go back to the page as a whole.
   */
  onContextClear?: () => void;
  /** The accessible name of the context chip's clear button. Defaults to "Clear context". */
  contextClearLabel?: string;
  /**
   * The files queued on this message, drawn as a scrolling row of square
   * tiles above the textarea. Controlled by the caller: Composer draws the
   * list and reports what was added or removed, and never stores a file.
   * `useAttachments` is the usual owner.
   */
  files?: AttachmentItem[];
  /**
   * Fires with the files a person picked, pasted or dropped. Providing it
   * arms all three: the attach button and its picker, file paste in the
   * textarea, and drop on the shell.
   */
  onFilesSelected?: (files: File[]) => void;
  /** Fires with the id of the file whose remove button was pressed. Its presence renders the buttons. */
  onFileRemove?: (id: string) => void;
  /** Fires with a queued file when its tile is pressed. Its presence makes the tiles buttons. */
  onFileClick?: (item: AttachmentItem) => void;
  /** File types the picker offers, in the native `accept` syntax. */
  accept?: string;
  /** Whether the picker allows several files at once. */
  multiple?: boolean;
  /** Whether the built-in attach button shows when `onFilesSelected` is set. */
  attachButton?: boolean;
  /**
   * Pasted text at least this many characters long becomes an attachment
   * instead of landing in the textarea. Off unless set, and inert without
   * `onPasteAsAttachment`.
   */
  pasteThreshold?: number;
  /** Receives pasted text that met `pasteThreshold`. */
  onPasteAsAttachment?: (text: string) => void;
  /** Accessible label for the attach button. */
  attachLabel?: string;
  /** Accessible name and tooltip of the tools button: when the bar is too narrow for its buttons, the mention and command buttons and `actions` fold behind it, so the send button never leaves the shell. Defaults to "Tools". */
  toolsLabel?: string;
  /** Text shown on the shell while files are dragged over it. */
  dropLabel?: string;
  /** Accessible label for the list of queued files. */
  filesLabel?: string;
  /**
   * The words each queued file's tile writes, merged over the tile's English
   * defaults: its status lines ("Uploading…", "Upload failed", "Unavailable"),
   * its progress spinner's name, and its remove button's name, which is given
   * the file name and defaults to "Remove" followed by it.
   */
  attachmentTileLabels?: Pick<AttachmentTileProps, 'uploadingLabel' | 'errorLabel' | 'unavailableLabel' | 'progressLabel'> & {
    removeLabel?: (name: string) => string;
  };
  /**
   * Builds the sentence announced to assistive technology when files join
   * the queue, leave it, or fail.
   */
  formatFileAnnouncement?: (change: {
    type: 'added' | 'removed' | 'failed';
    names: string[];
  }) => string;
  /**
   * Free-form row rendered above the textarea, after any `files`.
   *
   * @deprecated Use `files` with `onFilesSelected` and `onFileRemove`, which draw the queue as tiles.
   */
  attachments?: React.ReactNode;
  /**
   * What a person can reference while typing, one source per trigger
   * character: `@` for entities, `/` for skills. Typing a trigger at the
   * start of a word opens a menu of that source's items, filtered as the
   * word grows. Arrows move through it, Enter or Tab writes the choice into
   * the text, Escape closes it. A source that carries `button` also opens
   * its list from a button in the action bar. A mention is drawn in the tag colour
   * wherever its exact name stands in the text; the value stays a plain
   * string.
   */
  mentions?: MentionSource[];
  /** Fires with the item a person chose from the mention menu, and the trigger that opened it. */
  onMentionSelect?: (item: MentionItem, trigger: string) => void;
  /**
   * Which side of the trigger's line the mention menu opens on: `top` lays
   * it over the text above, `bottom` over the text below. `top` suits a
   * composer at the foot of a view. A source button's list prefers the
   * same side of its button.
   */
  mentionPlacement?: 'top' | 'bottom';
  /** Builds the sentence announced to assistive technology when the mention menu opens or its matches change. */
  formatMentionAnnouncement?: (count: number) => string;
  /** The search field's placeholder and accessible name, at the top of the list a source's button opens. Defaults to "Search". */
  mentionSearchLabel?: string;
  /** Shown in the list a source's button opens when the search matches nothing. Defaults to "No matches". */
  mentionEmptyLabel?: string;
  /** Leading actions on the left of the action bar, after the attach button (a model picker). */
  actions?: React.ReactNode;
  /**
   * Trailing actions on the right of the action bar, just before the send
   * button (dictation, voice mode).
   */
  trailingActions?: React.ReactNode;
  /** Accessible label for the send button. */
  sendLabel?: string;
  /** Accessible label for the stop button. */
  stopLabel?: string;
  /** The BCP 47 locale file sizes are written in, such as `de-DE` (`1,5 MB`). Defaults to the nearest LocaleProvider's, else `en-US`. */
  locale?: string;
  /** Additional CSS classes — applied to the shell, not the <textarea>. */
  className?: string;
};

export interface ComposerProps
  extends ComposerOwnProps,
    Omit<React.ComponentPropsWithoutRef<'textarea'>, keyof ComposerOwnProps> {}

const defaultFileAnnouncement = ({
  type,
  names,
}: {
  type: 'added' | 'removed' | 'failed';
  names: string[];
}) => {
  const list = names.join(', ');
  if (type === 'added') return `Attached ${list}`;
  if (type === 'removed') return `Removed ${list}`;
  return `Could not attach ${list}`;
};

const defaultMentionAnnouncement = (count: number) =>
  count === 1 ? '1 suggestion' : `${count} suggestions`;

/* A programmatic edit has to arrive as an ordinary change, so `onChange`
   gets a genuine event and form libraries see what a keystroke would have
   shown them. Writing `node.value` cannot do that: React records the value
   it last saw through that property and would find nothing new. Replacing
   a range goes around the record, and the input event that follows is then
   read as a real edit. */
const replaceRange = (node: HTMLTextAreaElement, text: string, start: number, end: number) => {
  node.setRangeText(text, start, end, 'end');
  node.dispatchEvent(new Event('input', { bubbles: true }));
};

/* A source button's default mark: its trigger, drawn to sit with the attach
   button's plus. The icon font's at-sign is set smaller, since it fills its
   whole box where the plus sits well inside it; the font has no slash, so
   that one is drawn, a single stroke as tall as the plus's arms and as
   heavy as its strokes at the theme's icon weight; any other trigger is
   the character itself. */
const TriggerGlyph = ({ trigger }: { trigger: string }) => {
  if (trigger === '@') {
    return (
      <span className="ds-composer__trigger-glyph ds-composer__trigger-glyph--at material-symbols-rounded" aria-hidden="true">
        alternate_email
      </span>
    );
  }
  if (trigger === '/') {
    return (
      <svg className="ds-composer__trigger-glyph ds-composer__trigger-glyph--slash" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M14.5 6 9.5 18" />
      </svg>
    );
  }
  return (
    <span className="ds-composer__trigger-glyph ds-composer__trigger-glyph--char" aria-hidden="true">
      {trigger}
    </span>
  );
};

const dragCarriesFiles = (event: React.DragEvent) =>
  Array.from(event.dataTransfer?.types ?? []).includes('Files');

/**
 * Composer is the chat input shell: an optional context note ("Looking at
 * “Page name”"), a tray of queued files, an auto-growing textarea, a leading
 * actions slot, and a trailing send button — the one sanctioned
 * primary-action teal in the chat set, because sending a message is a
 * genuine primary CTA. While `streaming`, send becomes stop and Enter
 * is inert.
 *
 * The textarea grows with its content up to `maxRows`, then scrolls
 * internally. Where the browser supports `field-sizing: content` the sizing
 * is fully native; elsewhere a measurement effect keeps the height in step.
 * Either way the text zone glides between the two heights rather than
 * snapping — 75ms, short enough to soften the step without reading as an
 * animation. The action bar's buttons never move relative to the bar.
 *
 * Forwards a ref to the underlying `<textarea>` and spreads unrecognised
 * props onto it; `className` lands on the shell.
 */
export const Composer = React.forwardRef<HTMLTextAreaElement, ComposerProps>(
  (
    {
      value,
      defaultValue,
      onValueChange,
      onSubmit,
      streaming = false,
      onStop,
      size = 'default',
      inline = false,
      placeholderPreview,
      maxRows = inline === true ? 3 : 12,
      aiGlow = 'streaming',
      glass = false,
      focused: shownFocused = false,
      context,
      contextIcon,
      contextPlacement = 'inside',
      onContextClear,
      contextClearLabel = 'Clear context',
      files,
      onFilesSelected,
      onFileRemove,
      onFileClick,
      accept,
      multiple = true,
      attachButton = true,
      pasteThreshold,
      onPasteAsAttachment,
      attachLabel = 'Attach files',
      toolsLabel = 'Tools',
      dropLabel = 'Drop files to attach',
      filesLabel = 'Attachments',
      attachmentTileLabels,
      formatFileAnnouncement = defaultFileAnnouncement,
      attachments,
      mentions,
      onMentionSelect,
      mentionPlacement = 'top',
      formatMentionAnnouncement = defaultMentionAnnouncement,
      mentionSearchLabel = 'Search',
      mentionEmptyLabel = 'No matches',
      actions,
      trailingActions,
      sendLabel = 'Send message',
      stopLabel = 'Stop generating',
      locale: localeProp,
      className = '',
      onChange,
      onKeyDown,
      onPaste,
      onSelect,
      onFocus,
      onBlur,
      onScroll,
      ...rest
    },
    ref,
  ) => {
    const locale = useLocale(localeProp);
    const baseClass = 'ds-composer';
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);
    const contentRef = useRef<HTMLDivElement | null>(null);

    const isControlled = value !== undefined;
    const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue ?? '');
    const currentValue = isControlled ? value : uncontrolledValue;

    const disabled = Boolean(rest.disabled);
    const queued = files ?? [];
    const hasFiles = queued.length > 0;
    const armed = Boolean(onFilesSelected);
    /* A message is text, files, or both. A file still uploading holds the
       send back: sending now would leave it behind. */
    const anyUploading = queued.some((file) => file.status === 'uploading');
    const anyReady = queued.some((file) => file.status === 'ready');
    const canSend = !disabled && !anyUploading && (currentValue.trim() !== '' || anyReady);

    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const trayRef = useRef<HTMLUListElement | null>(null);
    const [dragging, setDragging] = useState(false);
    const dragDepth = useRef(0);
    const [announcement, setAnnouncement] = useState('');

    /* Mentions. Nothing is stored beside the text: the trigger being typed
       is read from the value and the caret on every render, and a finished
       mention is recognised wherever its name stands. */
    const mentionSources = mentions ?? [];
    const mentionsArmed = mentionSources.length > 0;
    const mentionMenuId = useId();
    const backdropTextRef = useRef<HTMLDivElement | null>(null);
    const shellRef = useRef<HTMLDivElement | null>(null);
    const mentionMenuRef = useRef<HTMLDivElement | null>(null);
    const [caret, setCaret] = useState<number | null>(null);
    const [focused, setFocused] = useState(false);
    const [activeMention, setActiveMention] = useState(0);
    /* Escape closes the menu for the trigger it was opened on, remembered by
       position, so the menu stays shut while that word is finished and opens
       again for the next trigger. */
    const [dismissedAt, setDismissedAt] = useState<number | null>(null);
    const pendingCaret = useRef<number | null>(null);

    const mentionQuery =
      mentionsArmed && focused && !disabled && caret !== null
        ? openMentionQuery(currentValue, caret, mentionSources)
        : null;
    const mentionSource = mentionQuery
      ? mentionSources.find((source) => source.trigger === mentionQuery.trigger)
      : undefined;
    const mentionMatches =
      mentionQuery && mentionSource
        ? findMentionItems(mentionSource, mentionQuery.query)
        : [];
    const choosable = mentionMatches.filter((item) => !item.disabled);
    const mentionOpen =
      mentionQuery !== null && choosable.length > 0 && dismissedAt !== mentionQuery.start;
    const activeItem = mentionOpen
      ? choosable[Math.min(activeMention, choosable.length - 1)]
      : undefined;

    /** Keep the internal ref (used for auto-grow) while honouring a forwarded one. */
    const setTextareaRef = (node: HTMLTextAreaElement | null) => {
      textareaRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    };

    useLayoutEffect(() => {
      const node = textareaRef.current;
      if (!node) return;
      // Native sizing takes over where supported — see the @supports block in the CSS.
      if (typeof CSS !== 'undefined' && CSS.supports('field-sizing', 'content')) return;
      node.style.height = 'auto';
      node.style.height = `${node.scrollHeight}px`;
    }, [currentValue]);

    /* The text zone animates between heights (see the transition in the CSS),
       which needs the measured height as a number rather than `auto`. A
       ResizeObserver publishes it on every cause at once: a wrapped or deleted
       line, a clear after send, and a rewrap when the shell changes width. */
    useLayoutEffect(() => {
      const node = textareaRef.current;
      const content = contentRef.current;
      if (!node || !content) return;
      const observer = new ResizeObserver(() => {
        content.style.setProperty('--ds-composer-text-height', `${node.offsetHeight}px`);
        // The mention overlay wraps at the textarea's own measure
        content.style.setProperty('--ds-composer-text-width', `${node.clientWidth}px`);
      });
      observer.observe(node);
      return () => observer.disconnect();
    }, []);

    /* The overlay that draws the mentions has to wrap and scroll exactly as
       the textarea does. Its width is the textarea's client width, which
       narrows when a scrollbar appears at the row cap without the box itself
       resizing, so it is read again on every value change. A caret waiting
       from a just-written mention lands here too, once the new value is in. */
    useLayoutEffect(() => {
      const node = textareaRef.current;
      if (!node) return;
      if (pendingCaret.current !== null) {
        const next = pendingCaret.current;
        pendingCaret.current = null;
        node.setSelectionRange(next, next);
        setCaret(next);
      }
      if (!mentionsArmed) return;
      contentRef.current?.style.setProperty('--ds-composer-text-width', `${node.clientWidth}px`);
      if (backdropTextRef.current) {
        backdropTextRef.current.style.transform = `translateY(${-node.scrollTop}px)`;
      }
    }, [currentValue, mentionsArmed]);

    /* The menu opens from the trigger that called it, not from the shell's
       corner: it sits directly over (or under) the line the trigger is on,
       with its first column of content lined up on the trigger character,
       held inside the shell's own width. A textarea
       cannot say where one of its characters sits, but the overlay holds
       the same string in the same place, so the position is read there. */
    const mentionStart = mentionOpen && mentionQuery ? mentionQuery.start : null;
    useLayoutEffect(() => {
      const menu = mentionMenuRef.current;
      const shell = shellRef.current;
      const overlay = backdropTextRef.current;
      if (mentionStart === null || !menu || !shell || !overlay) return;
      const walker = document.createTreeWalker(overlay, NodeFilter.SHOW_TEXT);
      let remaining = mentionStart;
      let node = walker.nextNode();
      while (node && remaining >= (node.textContent ?? '').length) {
        remaining -= (node.textContent ?? '').length;
        node = walker.nextNode();
      }
      if (!node) return;
      const range = document.createRange();
      range.setStart(node, remaining);
      range.setEnd(node, remaining + 1);
      const triggerBox = range.getBoundingClientRect();
      const triggerLeft = triggerBox.left;
      const shellBox = shell.getBoundingClientRect();
      const menuBox = menu.getBoundingClientRect();
      // Where a row's content begins inside the menu: its border and insets
      const firstCell = menu.querySelector('[role="option"] > *');
      const inset = firstCell ? firstCell.getBoundingClientRect().left - menuBox.left : 0;
      const room = Math.max(0, shell.clientWidth - menu.offsetWidth);
      const left = Math.min(Math.max(0, triggerLeft - shellBox.left - shell.clientLeft - inset), room);
      menu.style.left = `${left}px`;
      // The trigger's line, measured from the shell's padding box, which is
      // what the menu's own offsets are measured from. The stylesheet turns
      // these into the menu's edge for whichever side it opens on.
      const origin = shellBox.top + shell.clientTop;
      menu.style.setProperty('--ds-composer-mention-line-top', `${triggerBox.top - origin}px`);
      menu.style.setProperty(
        '--ds-composer-mention-line-bottom',
        `${triggerBox.bottom - origin}px`,
      );
    }, [mentionStart, currentValue]);

    /* The source buttons. A source with a `button` gets one in the action
       bar, and pressing it opens that source's list over the bar with a
       search field at its top, since there is no typed word to filter by.
       The field takes focus and owns the keys while the list is open; the
       choice is written in at the caret the textarea last held, as a typed
       mention would be, and focus goes back to the text. Escape or a press
       outside closes it and hands focus back to the button. */
    const buttonSources = mentionSources.filter((source) => source.button);
    const [pickerTrigger, setPickerTrigger] = useState<string | null>(null);
    const [pickerQuery, setPickerQuery] = useState('');
    const [pickerActive, setPickerActive] = useState(0);
    const pickerRef = useRef<HTMLDivElement | null>(null);
    const pickerButtons = useRef(new Map<string, HTMLButtonElement | null>());
    const pickerMenuId = useId();
    // The button that opened the list, which the list is placed against
    const pickerAnchorRef = useRef<HTMLElement | null>(null);
    const typedOnce = useRef(false);
    const pickerSource = buttonSources.find((source) => source.trigger === pickerTrigger);
    const pickerOpen = Boolean(pickerSource) && !disabled;
    const pickerMatches = pickerSource ? findMentionItems(pickerSource, pickerQuery) : [];
    const pickerChoosable = pickerMatches.filter((item) => !item.disabled);
    const pickerItem = pickerChoosable[Math.min(pickerActive, pickerChoosable.length - 1)];
    /* Folded, the list is opened from the tools button, which takes the focus back. */
    const pickerButton = () => (pickerTrigger ? (pickerButtons.current.get(pickerTrigger) ?? toolsButtonRef.current) : null);

    /* THE FOLD. A bar too narrow for its buttons keeps Attach and Send and folds the rest (each source's button and `actions`) behind one tools button, whose panel holds them as they were. Measured when the bar's width changes, and kept in state only as it crosses the width the whole row needs. */
    const footerRef = useRef<HTMLDivElement | null>(null);
    const toolsButtonRef = useRef<HTMLButtonElement | null>(null);
    const toolsRef = useRef<HTMLDivElement | null>(null);
    const neededWidth = useRef(0);
    const [folded, setFolded] = useState(false);
    const [toolsOpen, setToolsOpen] = useState(false);
    /* One thing alone is never folded: a tools button in its place would save no room. */
    const foldable = !inline && buttonSources.length + (actions ? 1 : 0) > 1;
    useLayoutEffect(() => {
      const footer = footerRef.current;
      if (!footer || !foldable || typeof ResizeObserver === 'undefined') return;
      const measure = () => {
        /* The attribute is present and empty when folded, so it is asked for by name: its value is never truthy. */
        if (!('folded' in footer.dataset)) {
          /* What the whole row asks for, read while it is drawn whole: the boxes of its two halves, never the bar's scroll width, which an icon drawn before its font arrives (its name, as text, spilling from its box) would inflate. */
          const style = getComputedStyle(footer);
          const needs = [...footer.children].reduce((sum, child) => sum + (child as HTMLElement).offsetWidth, 0) + (parseFloat(style.columnGap) || 0) * Math.max(0, footer.children.length - 1) + (parseFloat(style.paddingInlineStart) || 0) + (parseFloat(style.paddingInlineEnd) || 0);
          if (needs > footer.offsetWidth + 1) {
            neededWidth.current = needs;
            setFolded(true);
          }
        } else if (footer.offsetWidth >= neededWidth.current) setFolded(false);
      };
      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(footer);
      return () => observer.disconnect();
      /* Measured again whenever it unfolds, so a row that still does not fit folds straight back. */
    }, [foldable, folded, buttonSources.length, size]);
    /* A fold is only ever for want of room. A row measured while something in it was drawn too wide (an icon before its font, in a load or a hot reload) asks for more than it needs and would stay folded at any width, so each new measure that folds is tried again, once, when the fonts have settled: drawn whole, it either fits and stays, or folds back on the same measure and is left alone. */
    const retried = useRef(0);
    useEffect(() => {
      if (!folded || !foldable || retried.current === neededWidth.current) return;
      retried.current = neededWidth.current;
      let live = true;
      void (document.fonts?.ready ?? Promise.resolve()).then(() => requestAnimationFrame(() => live && setFolded(false)));
      return () => {
        live = false;
      };
    }, [folded, foldable]);
    /* An icon drawn before its font arrives is as wide as its name, so a row measured then asks for far more than it needs: once the fonts are in, it is drawn whole and measured again. */
    useEffect(() => {
      const fonts = document.fonts;
      if (!fonts) return;
      let live = true;
      const again = () => {
        if (live) setFolded(false);
      };
      /* `ready` covers the fonts already asked for; `loadingdone` the icon font, which is only asked for once a glyph is drawn. */
      void fonts.ready.then(again);
      fonts.addEventListener('loadingdone', again);
      return () => {
        live = false;
        fonts.removeEventListener('loadingdone', again);
      };
    }, []);
    const toolsShown = folded && foldable && toolsOpen && !disabled;
    useLayer({
      open: toolsShown,
      onDismiss: () => setToolsOpen(false),
      dismissOnOutsidePress: true,
      getElements: () => [toolsRef.current, toolsButtonRef.current],
      returnFocus: () => toolsButtonRef.current,
    });
    useAnchoredPosition({
      open: toolsShown,
      anchorRef: toolsButtonRef,
      panelRef: toolsRef,
      side: 'top',
      align: 'start',
      gapProperty: '--gap-050',
    });

    const closePicker = () => {
      setPickerTrigger(null);
      setPickerQuery('');
      setPickerActive(0);
    };
    const togglePicker = (trigger: string) => {
      if (pickerTrigger === trigger) {
        closePicker();
        return;
      }
      pickerAnchorRef.current = pickerButtons.current.get(trigger) ?? toolsButtonRef.current;
      setPickerTrigger(trigger);
      setPickerQuery('');
      setPickerActive(0);
    };

    useLayer({
      open: pickerOpen,
      onDismiss: closePicker,
      dismissOnOutsidePress: true,
      getElements: () => [pickerRef.current, pickerButton()],
      returnFocus: pickerButton,
    });

    /* Opened from the button, as the ModelPicker beside it opens from its
       pill: the shared anchored placement, on the `mentionPlacement` side,
       flipped when that side has no room. */
    useAnchoredPosition({
      open: pickerOpen,
      anchorRef: pickerAnchorRef,
      panelRef: pickerRef,
      side: mentionPlacement,
      align: 'start',
      gapProperty: '--gap-050',
    });

    const choosePicked = (item: MentionItem) => {
      const node = textareaRef.current;
      if (!node || !pickerTrigger) return;
      const text = node.value;
      // Where the caret last stood; a field never typed in takes it at the end
      const at = typedOnce.current ? Math.min(node.selectionEnd, text.length) : text.length;
      // A mention starts a word: a space first when it would run into one
      const lead = at > 0 && !/\s/.test(text[at - 1]) ? ' ' : '';
      const written = insertMention(text, { trigger: pickerTrigger, start: at, end: at }, item);
      const inserted = written.value.slice(at, written.value.length - (text.length - at));
      const trigger = pickerTrigger;
      closePicker();
      node.focus({ preventScroll: true });
      pendingCaret.current = at + lead.length + inserted.length;
      replaceRange(node, lead + inserted, at, at);
      onMentionSelect?.(item, trigger);
    };

    const handlePickerKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.nativeEvent.isComposing) return;
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && pickerChoosable.length > 0) {
        e.preventDefault();
        const at = pickerItem ? pickerChoosable.indexOf(pickerItem) : 0;
        const step = e.key === 'ArrowDown' ? 1 : -1;
        setPickerActive((at + step + pickerChoosable.length) % pickerChoosable.length);
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (pickerItem) choosePicked(pickerItem);
        return;
      }
      if (e.key === 'Escape') {
        // Handled here, so a chat around the composer does not hear it too
        e.preventDefault();
        e.stopPropagation();
        pickerButton()?.focus({ preventScroll: true });
        closePicker();
      }
    };

    /* Say what changed in the queue. The tiles appear and vanish silently
       for a screen-reader user otherwise: a paste or a drop moves no focus. */
    const previousFiles = useRef<AttachmentItem[]>(queued);
    const announceRef = useRef(formatFileAnnouncement);
    useLayoutEffect(() => {
      announceRef.current = formatFileAnnouncement;
    });
    useEffect(() => {
      const before = previousFiles.current;
      const now = files ?? [];
      previousFiles.current = now;
      if (before === now) return;
      const beforeById = new Map(before.map((file) => [file.id, file]));
      const nowIds = new Set(now.map((file) => file.id));
      const added = now.filter((file) => !beforeById.has(file.id)).map((file) => file.name);
      const removed = before.filter((file) => !nowIds.has(file.id)).map((file) => file.name);
      const failed = now
        .filter((file) => file.status === 'error' && beforeById.get(file.id)?.status !== 'error')
        .map((file) => file.name);
      const parts = [
        failed.length > 0 ? announceRef.current({ type: 'failed', names: failed }) : '',
        added.length > 0 ? announceRef.current({ type: 'added', names: added }) : '',
        removed.length > 0 ? announceRef.current({ type: 'removed', names: removed }) : '',
      ].filter(Boolean);
      if (parts.length > 0) setAnnouncement(parts.join('. '));
    }, [files]);

    /* Removing the focused tile would drop focus to the document. It moves
       to the tile that took its place, or back to the textarea when the
       queue empties. */
    const focusAfterRemove = useRef<number | null>(null);
    useEffect(() => {
      const index = focusAfterRemove.current;
      if (index === null) return;
      focusAfterRemove.current = null;
      const buttons = trayRef.current?.querySelectorAll<HTMLButtonElement>(
        '.ds-attachment-tile__remove',
      );
      const next = buttons?.[Math.min(index, (buttons?.length ?? 0) - 1)];
      if (next) next.focus();
      else textareaRef.current?.focus();
    }, [files]);

    const handleFileRemove = (id: string, index: number) => {
      focusAfterRemove.current = index;
      onFileRemove?.(id);
    };

    const handlePick = (event: React.ChangeEvent<HTMLInputElement>) => {
      const picked = Array.from(event.target.files ?? []);
      // Reset so picking the same file again still fires a change
      event.target.value = '';
      if (picked.length > 0) onFilesSelected?.(picked);
    };

    const handlePaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
      onPaste?.(event);
      if (event.defaultPrevented) return;
      const pasted = Array.from(event.clipboardData?.files ?? []);
      if (armed && pasted.length > 0) {
        event.preventDefault();
        onFilesSelected?.(pasted);
        return;
      }
      if (pasteThreshold === undefined || !onPasteAsAttachment) return;
      const text = event.clipboardData?.getData('text/plain') ?? '';
      if (text.length >= pasteThreshold) {
        event.preventDefault();
        onPasteAsAttachment(text);
      }
    };

    /* Drop on the shell. A drag that carries files is taken here and goes
       no further, so a drop target around the composer (a page-level one,
       say) does not handle the same files a second time. */
    const takesDrag = (event: React.DragEvent) => armed && !disabled && dragCarriesFiles(event);

    const handleDragEnter = (event: React.DragEvent<HTMLDivElement>) => {
      if (!takesDrag(event)) return;
      event.preventDefault();
      event.stopPropagation();
      dragDepth.current += 1;
      setDragging(true);
    };

    const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
      if (!takesDrag(event)) return;
      // Without this the browser refuses the drop and opens the file instead
      event.preventDefault();
      event.stopPropagation();
      event.dataTransfer.dropEffect = 'copy';
    };

    const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
      if (!takesDrag(event)) return;
      event.stopPropagation();
      dragDepth.current = Math.max(0, dragDepth.current - 1);
      if (dragDepth.current === 0) setDragging(false);
    };

    const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
      if (!takesDrag(event)) return;
      event.preventDefault();
      event.stopPropagation();
      dragDepth.current = 0;
      setDragging(false);
      const dropped = Array.from(event.dataTransfer.files ?? []);
      if (dropped.length > 0) onFilesSelected?.(dropped);
    };

    const submit = () => {
      if (streaming || !canSend) return;
      onSubmit?.(currentValue);
    };

    const readCaret = (node: HTMLTextAreaElement) =>
      node.selectionStart === node.selectionEnd ? node.selectionStart : null;

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      if (!isControlled) setUncontrolledValue(e.target.value);
      if (mentionsArmed) {
        setCaret(readCaret(e.target));
        // A new query starts its list from the top
        setActiveMention(0);
      }
      onChange?.(e);
      onValueChange?.(e.target.value);
    };

    const handleSelect = (e: React.SyntheticEvent<HTMLTextAreaElement>) => {
      onSelect?.(e);
      if (!mentionsArmed) return;
      const next = readCaret(e.currentTarget);
      setCaret(next);
      // Leaving the dismissed word forgets the dismissal
      if (dismissedAt !== null && next !== null) {
        const query = openMentionQuery(e.currentTarget.value, next, mentionSources);
        if (query?.start !== dismissedAt) setDismissedAt(null);
      }
    };

    const handleFocus = (e: React.FocusEvent<HTMLTextAreaElement>) => {
      onFocus?.(e);
      setFocused(true);
      typedOnce.current = true;
      if (mentionsArmed) setCaret(readCaret(e.currentTarget));
    };

    const handleBlur = (e: React.FocusEvent<HTMLTextAreaElement>) => {
      onBlur?.(e);
      setFocused(false);
    };

    const handleScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
      onScroll?.(e);
      // Written straight to the node: a scroll must not cost a render
      if (backdropTextRef.current) {
        backdropTextRef.current.style.transform = `translateY(${-e.currentTarget.scrollTop}px)`;
      }
    };

    const chooseMention = (item: MentionItem) => {
      const node = textareaRef.current;
      if (!node || !mentionQuery) return;
      const next = insertMention(currentValue, mentionQuery, item);
      pendingCaret.current = next.caret;
      // Only the typed query is replaced; the text either side is the same string
      const tail = currentValue.length - mentionQuery.end;
      replaceRange(
        node,
        next.value.slice(mentionQuery.start, next.value.length - tail),
        mentionQuery.start,
        mentionQuery.end,
      );
      onMentionSelect?.(item, mentionQuery.trigger);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      onKeyDown?.(e);
      if (mentionOpen && activeItem && mentionQuery && !e.nativeEvent.isComposing) {
        const at = choosable.indexOf(activeItem);
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          const step = e.key === 'ArrowDown' ? 1 : -1;
          setActiveMention((at + step + choosable.length) % choosable.length);
          return;
        }
        if ((e.key === 'Enter' && !e.shiftKey) || e.key === 'Tab') {
          e.preventDefault();
          chooseMention(activeItem);
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          // The menu takes this Escape; a dialog around the composer stays open
          e.stopPropagation();
          setDismissedAt(mentionQuery.start);
          return;
        }
      }
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        // Inert while streaming or trimmed-empty — submit() guards both.
        submit();
      }
    };

    /* The whole shell is the input affordance: clicking anywhere that is not
       a control focuses the textarea, so the click target is the visible
       shape rather than the text line inside it. */
    const handleShellClick = (e: React.MouseEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement;
      if (target.closest(`button, a, textarea, input, select, [role="button"], .${baseClass}__picker`)) return;
      textareaRef.current?.focus();
    };

    /* Drawn from the start, not from the first preview, so the first roll has words to roll out. */
    const rollsPlaceholder = placeholderPreview !== undefined && Boolean(rest.placeholder);

    const classes = [
      baseClass,
      aiGlow ? `${baseClass}--ai-glow` : '',
      aiGlow === true ? `${baseClass}--ai-glow-focus` : '',
      glass ? `${baseClass}--glass` : '',
      inline === true && size === 'compact' ? `${baseClass}--compact` : '',
      inline ? `${baseClass}--inline` : '',
      inline === 'chat' ? `${baseClass}--inline-chat` : '',
      streaming ? `${baseClass}--streaming` : '',
      disabled ? `${baseClass}--disabled` : '',
      dragging ? `${baseClass}--dragging` : '',
      mentionsArmed ? `${baseClass}--mentions` : '',
      rollsPlaceholder ? `${baseClass}--rolling-placeholder` : '',
      // The above placement moves the text onto the chip's rail; the shell
      // needs to know, since the chip is no longer inside it.
      context && contextPlacement === 'above' ? `${baseClass}--context-above` : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    // The textarea needs an accessible name; default one in when the caller
    // provides neither aria-label nor aria-labelledby.
    const ariaLabel =
      rest['aria-label'] ?? (rest['aria-labelledby'] !== undefined ? undefined : 'Message');

    /* One chip, placed by contextPlacement: inside the shell, where the
       shell's click handler already covers it, or above it as a sibling bar
       carrying the same handler, so a click still focuses the textarea. */
    const contextAbove = contextPlacement === 'above';
    const contextChip = context ? (
      <div
        className={`${baseClass}__context${contextAbove ? ` ${baseClass}__context--above` : ''}`}
        onClick={contextAbove ? handleShellClick : undefined}
      >
        {contextIcon && (
          <span className={`${baseClass}__context-icon`} aria-hidden="true">
            {typeof contextIcon === 'string' ? (
              <span className={`material-symbols-rounded ${mirrorClass(contextIcon)}`}>{contextIcon}</span>
            ) : (
              contextIcon
            )}
          </span>
        )}
        <span className={`${baseClass}__context-text`}>
          {/* A note that changes (the reader moved page, or ticked rows) swaps in place and is swept once, so the change is seen without being read out twice. */}
          {typeof context === 'string' ? <TextSwap text={context} sweep /> : context}
        </span>
        {onContextClear && (
          <IconButton
            icon="close"
            variant="tertiary"
            tone="neutral"
            size="compact"
            label={contextClearLabel}
            tooltip={false}
            className={`${baseClass}__context-clear`}
            onClick={(event) => {
              /* The chip's click focuses the textarea; clearing should not also do that twice over. */
              event.stopPropagation();
              onContextClear();
            }}
          />
        )}
      </div>
    ) : null;

    const shell = (
      <div
        ref={shellRef}
        className={classes}
        data-focused={shownFocused ? '' : undefined}
        style={{ '--ds-composer-max-rows': maxRows } as React.CSSProperties}
        onClick={handleShellClick}
        onDragEnter={armed ? handleDragEnter : undefined}
        onDragOver={armed ? handleDragOver : undefined}
        onDragLeave={armed ? handleDragLeave : undefined}
        onDrop={armed ? handleDrop : undefined}
      >
        {!contextAbove && contextChip}

        {hasFiles && (
          <ul className={`${baseClass}__tray`} ref={trayRef} aria-label={filesLabel}>
            {queued.map((file, index) => (
              <li key={file.id} className={`${baseClass}__tray-item`}>
                <AttachmentTile
                  uploadingLabel={attachmentTileLabels?.uploadingLabel}
                  errorLabel={attachmentTileLabels?.errorLabel}
                  unavailableLabel={attachmentTileLabels?.unavailableLabel}
                  progressLabel={attachmentTileLabels?.progressLabel}
                  removeLabel={attachmentTileLabels?.removeLabel?.(file.name)}
                  name={file.name}
                  kind={file.kind}
                  typeLabel={file.typeLabel}
                  status={file.status}
                  progress={file.progress}
                  error={file.error}
                  previewSrc={file.previewSrc}
                  previewAlt={file.previewAlt}
                  excerpt={file.excerpt}
                  meta={file.size === undefined ? undefined : formatBytes(file.size, locale)}
                  onClick={onFileClick ? () => onFileClick(file) : undefined}
                  onRemove={
                    onFileRemove && !disabled ? () => handleFileRemove(file.id, index) : undefined
                  }
                />
              </li>
            ))}
          </ul>
        )}

        {attachments && <div className={`${baseClass}__attachments`}>{attachments}</div>}

        <div className={`${baseClass}__content`} ref={contentRef}>
          <textarea
            {...rest}
            ref={setTextareaRef}
            className={`${baseClass}__textarea`}
            rows={1}
            value={currentValue}
            aria-label={ariaLabel}
            aria-autocomplete={mentionsArmed ? 'list' : undefined}
            aria-controls={mentionOpen ? mentionListboxId(mentionMenuId) : undefined}
            aria-activedescendant={
              activeItem ? mentionOptionId(mentionMenuId, activeItem.id) : undefined
            }
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            onSelect={handleSelect}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onScroll={handleScroll}
          />
          {(inline || rollsPlaceholder) && rest.placeholder && currentValue === '' && (
            <span className={`${baseClass}__placeholder`} aria-hidden="true">
              {rollsPlaceholder ? <TextSwap text={placeholderPreview ?? rest.placeholder} /> : rest.placeholder}
            </span>
          )}
          {mentionsArmed && (
            /* The words a person sees. The textarea beneath keeps the caret,
               the selection and every keystroke, with its own text
               transparent; this copy of the same string is where a mention
               gets its colour. Decorative: the textarea is the control. */
            <div className={`${baseClass}__backdrop`} aria-hidden="true">
              <div className={`${baseClass}__backdrop-text`} ref={backdropTextRef}>
                <MentionText text={currentValue} sources={mentionSources} />
              </div>
            </div>
          )}
        </div>

        {mentionOpen && activeItem && mentionQuery && (
          <MentionMenu
            ref={mentionMenuRef}
            id={mentionMenuId}
            className={`${baseClass}__mention-menu ${baseClass}__mention-menu--${mentionPlacement}`}
            items={mentionMatches}
            activeId={activeItem.id}
            query={mentionQuery.query}
            label={mentionSource?.label}
            onActiveChange={(id) =>
              setActiveMention(Math.max(0, choosable.findIndex((item) => item.id === id)))
            }
            onSelect={chooseMention}
          />
        )}

        {pickerOpen && pickerSource && (
          <div
            ref={pickerRef}
            className={`${baseClass}__picker ${baseClass}__picker--${mentionPlacement}`}
            onBlur={(e) => {
              // Tabbing away from the list closes it; focus has gone on by itself
              const next = e.relatedTarget as Node | null;
              if (next && !pickerRef.current?.contains(next) && next !== pickerButton()) closePicker();
            }}
          >
            <div className={`${baseClass}__picker-search`}>
              <span className="material-symbols-rounded" aria-hidden="true">
                search
              </span>
              <input
                className={`${baseClass}__picker-input`}
                type="text"
                role="combobox"
                aria-label={mentionSearchLabel}
                placeholder={mentionSearchLabel}
                aria-expanded="true"
                aria-autocomplete="list"
                aria-controls={pickerMatches.length > 0 ? mentionListboxId(pickerMenuId) : undefined}
                aria-activedescendant={pickerItem ? mentionOptionId(pickerMenuId, pickerItem.id) : undefined}
                value={pickerQuery}
                autoFocus
                onChange={(e) => {
                  setPickerQuery(e.target.value);
                  setPickerActive(0);
                }}
                onKeyDown={handlePickerKeyDown}
              />
            </div>
            <MentionMenu
              id={pickerMenuId}
              className={`${baseClass}__picker-menu`}
              items={pickerMatches}
              activeId={pickerItem?.id}
              query={pickerQuery}
              label={pickerSource.label}
              emptyText={mentionEmptyLabel}
              onActiveChange={(id) =>
                setPickerActive(Math.max(0, pickerChoosable.findIndex((item) => item.id === id)))
              }
              onSelect={choosePicked}
            />
          </div>
        )}

        {toolsShown && (
          <div ref={toolsRef} className={`${baseClass}__tools`} role="dialog" aria-label={toolsLabel}>
            {buttonSources.map((source) => (
              <Button
                key={source.trigger}
                className={`${baseClass}__tools-row`}
                iconLeft={source.button?.icon ?? <TriggerGlyph trigger={source.trigger} />}
                variant="tertiary"
                tone="neutral"
                size={size}
                label={source.button?.label ?? source.label ?? source.trigger}
                aria-haspopup="listbox"
                onClick={() => {
                  setToolsOpen(false);
                  togglePicker(source.trigger);
                }}
              />
            ))}
            {actions}
          </div>
        )}

        <div ref={footerRef} className={`${baseClass}__footer`} data-foldable={foldable ? '' : undefined} data-folded={folded && foldable ? '' : undefined}>
          {(actions || (armed && attachButton) || buttonSources.length > 0) && (
            <div
              className={[
                `${baseClass}__actions`,
                // One of its own icon buttons leads: its mark, not its box, starts on the text's rail
                !inline && ((armed && attachButton) || buttonSources.length > 0)
                  ? `${baseClass}__actions--icon-first`
                  : '',
                size === 'compact' ? `${baseClass}__actions--compact` : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {armed && attachButton && (
                <IconButton
                  icon="add"
                  variant="tertiary"
                  size={size}
                  label={attachLabel}
                  disabled={disabled}
                  onClick={() => fileInputRef.current?.click()}
                />
              )}
              {folded && foldable ? (
                <IconButton
                  ref={toolsButtonRef}
                  icon="tune"
                  variant="tertiary"
                  size={size}
                  label={toolsLabel}
                  disabled={disabled}
                  aria-haspopup="dialog"
                  aria-expanded={toolsShown}
                  onClick={() => setToolsOpen((open) => !open)}
                />
              ) : (
                <>
              {buttonSources.map((source) => (
                    <IconButton
                      key={source.trigger}
                      ref={(node: HTMLButtonElement | null) => {
                        pickerButtons.current.set(source.trigger, node);
                      }}
                      icon={source.button?.icon ?? <TriggerGlyph trigger={source.trigger} />}
                      variant="tertiary"
                      size={size}
                      label={source.button?.label ?? source.label ?? source.trigger}
                      disabled={disabled}
                      aria-haspopup="listbox"
                      aria-expanded={pickerTrigger === source.trigger}
                      onClick={() => togglePicker(source.trigger)}
                    />
                  ))}
                  {actions}
                </>
              )}
            </div>
          )}
          <div className={`${baseClass}__trailing`}>
            {trailingActions}
            {streaming ? (
              <IconButton
                icon="stop"
                variant="primary"
                size={size}
                label={stopLabel}
                disabled={disabled}
                onClick={onStop}
              />
            ) : (
              <IconButton
                icon="arrow_upward"
                variant="primary"
                size={size}
                label={sendLabel}
                disabled={!canSend}
                onClick={submit}
              />
            )}
          </div>
        </div>

        {armed && (
          <>
            {/* The picker behind the attach button. Out of the tab order and
                the accessibility tree: the button is the control. */}
            <input
              ref={fileInputRef}
              className={`${baseClass}__file-input`}
              type="file"
              accept={accept}
              multiple={multiple}
              tabIndex={-1}
              aria-hidden="true"
              onChange={handlePick}
            />
            {/* Decorative: the words describe a pointer gesture in progress */}
            <div className={`${baseClass}__drop-hint`} aria-hidden="true">
              {dropLabel}
            </div>
          </>
        )}

        {(armed || hasFiles) && (
          <span className="ds-visually-hidden" role="status">
            {announcement}
          </span>
        )}

        {mentionsArmed && (
          /* The menu opens without moving focus, so its arrival is said here */
          <span className="ds-visually-hidden" role="status">
            {mentionOpen ? formatMentionAnnouncement(choosable.length) : ''}
          </span>
        )}
      </div>
    );

    /* Above the shell, the bar and the shell travel as one block in a
       wrapper, so a host's own flex or grid gap can never land between
       them. The wrapper is plain layout; `className` stays on the shell. */
    if (contextAbove && contextChip) {
      return (
        <div className={`${baseClass}-group`}>
          {contextChip}
          {shell}
        </div>
      );
    }

    return shell;
  },
);

Composer.displayName = 'Composer';
