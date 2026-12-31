import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { Composer } from './Composer';
import type { ComposerProps } from './Composer';
import { useAttachments } from '../Attachment/useAttachments';
import type { AttachmentItem } from '../Attachment/fileTypes';
import { IconButton } from '../IconButton/IconButton';
import { ModelPicker } from '../ModelPicker/ModelPicker';
import { DOCUMENT_FIRST_PAGE, PHOTO_LANDSCAPE } from '../../stories/attachment-fixtures';
import { PromptSuggestions } from '../PromptSuggestions/PromptSuggestions';

const meta = {
  title: 'Components/Composer',
  component: Composer,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
  argTypes: {
    value: { control: 'text' },
    defaultValue: { control: 'text' },
    streaming: { control: 'boolean' },
    aiGlow: { control: 'inline-radio', options: [false, true, 'streaming'] },
    maxRows: { control: 'number' },
    sendLabel: { control: 'text' },
    stopLabel: { control: 'text' },
  },
  args: {
    placeholder: 'Message the agent',
  },
  decorators: [
    (Story) => (
      <div style={{ width: '560px', maxWidth: '100%' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Composer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/**
 * `aiGlow` as `true`, the opt-in focus form: focusing the composer replaces
 * the plain selected border with AiButton's signature. The glow blooms out
 * of the send corner and the ring fades up a beat behind it; blur collapses
 * it back. Click into the field to see it. By default the ring shows only
 * while a response streams (see GlowOnlyWhileStreaming).
 */
export const AiGlow: Story = {
  args: {
    aiGlow: true,
  },
};

/** `glass`: the shell as glass over a picture, the glass fill over a backdrop blur, so the picture shows through softened. Off by default. */
export const Glass: Story = {
  args: {
    glass: true,
  },
  decorators: [
    (Story) => (
      <div
        style={{
          padding: 48,
          backgroundImage: `url(${PHOTO_LANDSCAPE})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <Story />
      </div>
    ),
  ],
};

/** The mini composer: one row at the control height, for AI input inside other content such as a table. Never a chat's composer. */
export const Inline: Story = {
  args: {
    inline: true,
    attachButton: false,
  },
};

/** Inline for a chat: one row with a full-size send button and room around it, for a chat with nothing to seat in a footer. */
export const InlineChat: Story = {
  args: {
    inline: 'chat',
    attachButton: false,
    placeholder: 'Ask anything',
  },
};

/** Inline for a chat with a context note: the note takes a line of its own over the one row, so a note alone never brings the footer's empty row. */
export const InlineChatContext: Story = {
  args: {
    inline: 'chat',
    attachButton: false,
    placeholder: 'Ask anything',
    context: 'Looking at “Sales”',
    contextIcon: 'description',
  },
};

/** Inline at the compact density, the height of a compact Input or table toolbar. */
export const InlineCompact: Story = {
  args: {
    inline: true,
    size: 'compact',
    attachButton: false,
  },
};

/** While a response streams, send becomes stop and Enter is inert. */
export const Streaming: Story = {
  args: {
    streaming: true,
    onStop: () => {},
  },
};

/**
 * While `streaming`, the gradient ring stays lit and keeps turning, whether
 * or not the field holds focus. This holds on the default and on `aiGlow`
 * as `true`; only `aiGlow={false}` keeps the ring dark.
 */
export const WorkingGlow: Story = {
  args: {
    aiGlow: true,
    streaming: true,
    onStop: () => {},
  },
};

/**
 * The default, `aiGlow="streaming"`: the ring is for the agent at work
 * alone. Focus keeps the plain selected border; the ring lights only while
 * `streaming`, so a resting composer never competes with a reply's live
 * status.
 */
export const GlowOnlyWhileStreaming: Story = {
  args: {
    placeholder: 'Focus me: no ring until a reply streams',
  },
  play: async ({ canvasElement }) => {
    const shell = canvasElement.querySelector('.ds-composer') as HTMLElement;
    await expect(shell.className).toContain('ds-composer--ai-glow');
    await expect(shell.className).not.toContain('ds-composer--ai-glow-focus');
    shell.querySelector('textarea')?.focus();
    await expect(getComputedStyle(shell, '::before').opacity).toBe('0');
  },
};

/**
 * `focused`: the look of a focused composer, held by the host with no focus
 * moved, for a recording that types into it. The shell wears the selected
 * border while the page's focus stays where it was.
 */
export const Focused: Story = {
  args: {
    focused: true,
    placeholder: 'Shown as focused, with focus left alone',
  },
  play: async ({ canvasElement }) => {
    const shell = canvasElement.querySelector('.ds-composer') as HTMLElement;
    /* What the selected and the resting border resolve to in this theme. */
    const probe = document.createElement('div');
    canvasElement.appendChild(probe);
    const resolve = (token: string) => {
      probe.style.borderTop = `1px solid var(${token})`;
      return getComputedStyle(probe).borderTopColor;
    };
    const idle = resolve('--color-input-border-primary');
    const selected = resolve('--color-input-border-selected');
    probe.remove();
    await expect(shell).toHaveAttribute('data-focused');
    await expect(selected).not.toBe(idle);
    await waitFor(() => expect(getComputedStyle(shell).borderTopColor).toBe(selected));
    await expect(shell.contains(document.activeElement)).toBe(false);
  },
};

/**
 * The `context` chip: a full-width, non-interactive note at the top of the
 * shell telling the person what the model is currently looking at. Composer
 * owns the chrome; the caller passes the text.
 */
export const WithContext: Story = {
  args: {
    aiGlow: true,
    context: 'Looking at “Release notes”',
    contextIcon: 'description',
  },
};

/** With `onContextClear` the chip ends in a clear button, for a note that follows a selection and can go back to the page. Its name is `contextClearLabel`. */
export const WithContextClear: Story = {
  args: {
    inline: 'chat',
    attachButton: false,
    placeholder: 'Ask anything',
    context: 'Looking at ORD-1000116',
    contextIcon: 'table_rows',
    onContextClear: fn(),
  },
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Clear context' }));
    await expect(args.onContextClear).toHaveBeenCalledTimes(1);
  },
};

/** A note longer than the shell ends in an ellipsis inside it, clear button included, rather than widening the chip past the shell. */
export const WithLongContext: Story = {
  args: {
    inline: 'chat',
    attachButton: false,
    placeholder: 'Ask anything',
    context: 'Looking at “$51.7M Net revenue +59.0% 2,072 Orders +55.9% $25,494 Average order +1.2%” · Net revenue',
    contextIcon: 'format_quote',
    onContextClear: fn(),
  },
  decorators: [
    (Story) => (
      <div style={{ width: 360 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const shell = canvasElement.querySelector('.ds-composer') as HTMLElement;
    const chip = canvasElement.querySelector('.ds-composer__context') as HTMLElement;
    await expect(chip.getBoundingClientRect().right).toBeLessThanOrEqual(shell.getBoundingClientRect().right);
  },
};

const CONTEXT_PAGES = ['Looking at “Sales”', 'Looking at “Customers”', 'Looking at “Products”'];

function ContextChangeDemo(args: ComposerProps) {
  const [at, setAt] = useState(0);
  return (
    <div style={{ display: 'grid', gap: 12, width: 360 }}>
      <button type="button" onClick={() => setAt((at + 1) % CONTEXT_PAGES.length)}>
        Next page
      </button>
      <Composer {...args} context={CONTEXT_PAGES[at]} />
    </div>
  );
}

/**
 * A note that changes swaps in place: the old words rise out as the new rise
 * in, then one shimmer passes across them (TextSwap). The first note does not
 * animate; only a change does.
 */
export const ContextChange: Story = {
  args: {
    inline: 'chat',
    attachButton: false,
    placeholder: 'Ask anything',
    contextIcon: 'description',
  },
  render: (args) => <ContextChangeDemo {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const chip = () => canvasElement.querySelector('.ds-composer__context') as HTMLElement;
    await expect(chip().querySelector('.ds-text-swap__text--in')).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Next page' }));
    await expect(chip().querySelector('.ds-text-swap__text--out')?.textContent).toBe(CONTEXT_PAGES[0]);
    /* It settles on the new words alone, with no motion class left on them. */
    await waitFor(() => {
      const lines = chip().querySelectorAll('.ds-text-swap__text');
      expect(lines).toHaveLength(1);
      expect(lines[0].textContent).toBe(CONTEXT_PAGES[1]);
      expect(lines[0].className).not.toMatch(/--(in|out|sweep)/);
    }, { timeout: 4000 });
  },
};

/** The context chip lifted out of the shell into its own bar above it. */
export const WithContextAbove: Story = {
  args: {
    aiGlow: true,
    context: 'Looking at “Release notes”',
    contextIcon: 'description',
    contextPlacement: 'above',
  },
};

const QUEUED: AttachmentItem[] = [
  { id: 'photo', name: 'site-visit.png', kind: 'image', size: 830_000, status: 'ready', previewSrc: PHOTO_LANDSCAPE },
  { id: 'brief', name: 'launch-brief.pdf', kind: 'pdf', size: 1_200_000, status: 'ready', previewSrc: DOCUMENT_FIRST_PAGE },
  { id: 'costs', name: 'costs-q3.xlsx', kind: 'spreadsheet', size: 88_000, status: 'ready' },
  { id: 'deck', name: 'Q4 kickoff deck.pptx', kind: 'presentation', size: 5_600_000, status: 'ready' },
  { id: 'plan', name: 'Q4 plan.key', kind: 'generic', size: 3_400_000, status: 'ready' },
];

/**
 * The queue is controlled: Composer draws `files` and reports what was
 * picked, pasted, dropped or removed. `useAttachments` owns the list here,
 * as it would in an app.
 */
const FilesDemo = (args: ComposerProps) => {
  const [value, setValue] = useState('');
  const attachments = useAttachments();
  return (
    <Composer
      placeholder="Ask about these files"
      {...args}
      value={value}
      onValueChange={setValue}
      files={attachments.items}
      onFilesSelected={(files) => {
        args.onFilesSelected?.(files);
        attachments.add(files);
      }}
      onFileRemove={attachments.remove}
      pasteThreshold={args.pasteThreshold}
      onPasteAsAttachment={(text) => {
        args.onPasteAsAttachment?.(text);
        attachments.addText(text);
      }}
      onSubmit={(text) => {
        args.onSubmit?.(text);
        attachments.clear();
        setValue('');
      }}
    />
  );
};

/** Queued files sit in a row of square tiles that scrolls sideways. */
export const WithFiles: Story = {
  render: () => {
    const Demo = () => {
      const [files, setFiles] = useState(QUEUED);
      return (
        <Composer
          placeholder="Ask about these files"
          files={files}
          onFilesSelected={() => {}}
          onFileRemove={(id) => setFiles((prev) => prev.filter((file) => file.id !== id))}
          actions={<ModelPicker models={[{ value: 'a', label: 'Sonnet 5.5' }]} placement="top" />}
        />
      );
    };
    return <Demo />;
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const list = canvas.getByRole('list', { name: 'Attachments' });
    await expect(within(list).getAllByRole('listitem')).toHaveLength(5);

    // Removing a file moves focus to the one that took its place
    await userEvent.click(canvas.getByRole('button', { name: 'Remove launch-brief.pdf' }));
    await expect(within(list).getAllByRole('listitem')).toHaveLength(4);
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Remove costs-q3.xlsx' })).toHaveFocus(),
    );
    await expect(canvas.getByRole('status')).toHaveTextContent('Removed launch-brief.pdf');
    (document.activeElement as HTMLElement).blur();
  },
};

/** While a file uploads, the send button waits for it. */
export const Uploading: Story = {
  args: {
    defaultValue: 'Summarise the brief',
    onFilesSelected: fn(),
    files: [
      QUEUED[1],
      { id: 'up', name: 'costs-q3.xlsx', kind: 'spreadsheet', status: 'uploading', progress: 40 },
      { id: 'bad', name: 'old-export.csv', kind: 'spreadsheet', status: 'error' },
    ],
    onFileRemove: fn(),
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button', { name: 'Send message' })).toBeDisabled();
  },
};

/** The attach button opens the picker; what is chosen comes back through `onFilesSelected`. */
export const PickingFiles: Story = {
  args: { onFilesSelected: fn(), onSubmit: fn() },
  render: (args) => <FilesDemo {...args} />,
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'Attach files' })).toBeInTheDocument();
    const send = canvas.getByRole('button', { name: 'Send message' });
    await expect(send).toBeDisabled();

    const input = canvasElement.querySelector('.ds-composer__file-input') as HTMLInputElement;
    const file = new File(['%PDF'], 'contract.pdf', { type: 'application/pdf' });
    await userEvent.upload(input, file);
    await expect(args.onFilesSelected).toHaveBeenCalledWith([file]);
    await expect(await canvas.findByText('contract.pdf', { selector: '.ds-visually-hidden' })).toBeInTheDocument();

    // A file alone is a message: send is live with no text, and submits an empty string
    await waitFor(() => expect(send).toBeEnabled());
    await userEvent.click(send);
    await expect(args.onSubmit).toHaveBeenCalledWith('');
    await waitFor(() => expect(canvas.queryByRole('list', { name: 'Attachments' })).not.toBeInTheDocument());
  },
};

const transfer = (files: File[], text?: string) => {
  const data = new DataTransfer();
  for (const file of files) data.items.add(file);
  if (text !== undefined) data.setData('text/plain', text);
  return data;
};

/* Real events, dispatched by hand: the test library's fireEvent records its
   arguments by cloning them, and a DataTransfer does not survive the copy. */
const paste = (target: Element, files: File[], text?: string) =>
  target.dispatchEvent(
    new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: transfer(files, text) }),
  );

const drag = (target: Element, type: 'dragenter' | 'drop', files: File[]) =>
  target.dispatchEvent(
    new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: transfer(files) }),
  );

/** Files can be pasted into the textarea or dropped on the shell. */
export const PasteAndDrop: Story = {
  args: { onFilesSelected: fn() },
  render: (args) => <FilesDemo {...args} />,
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const textarea = canvas.getByRole('textbox');
    const shell = canvasElement.querySelector('.ds-composer') as HTMLElement;

    const pasted = new File(['a'], 'screenshot.png', { type: 'image/png' });
    paste(textarea, [pasted]);
    await waitFor(() =>
      expect(args.onFilesSelected).toHaveBeenLastCalledWith([expect.objectContaining({ name: 'screenshot.png' })]),
    );

    const dropped = new File(['b'], 'notes.md', { type: 'text/markdown' });
    drag(shell, 'dragenter', [dropped]);
    await waitFor(() => expect(shell).toHaveClass('ds-composer--dragging'));
    drag(shell, 'drop', [dropped]);
    await waitFor(() =>
      expect(args.onFilesSelected).toHaveBeenLastCalledWith([expect.objectContaining({ name: 'notes.md' })]),
    );
    await waitFor(() => expect(shell).not.toHaveClass('ds-composer--dragging'));

    const list = await canvas.findByRole('list', { name: 'Attachments' });
    await expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    await expect(canvas.getByRole('status')).toHaveTextContent('Attached notes.md');
  },
};

/** With `pasteThreshold` set, a long paste becomes a tile instead of flooding the field. */
export const LongPaste: Story = {
  args: { onFilesSelected: fn(), pasteThreshold: 200, onPasteAsAttachment: fn() },
  render: (args) => <FilesDemo {...args} />,
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const textarea = canvas.getByRole('textbox') as HTMLTextAreaElement;
    const long = 'Paid time off policy (2026). '.repeat(12);

    paste(textarea, [], 'short note');
    await expect(args.onPasteAsAttachment).not.toHaveBeenCalled();

    paste(textarea, [], long);
    await expect(args.onPasteAsAttachment).toHaveBeenCalledWith(long);
    await expect(textarea.value).toBe('');
    await expect(await canvas.findByRole('list', { name: 'Attachments' })).toBeInTheDocument();
  },
};

/**
 * Both action slots: leading actions on the left of the bar, trailing
 * actions on the right beside the send button.
 */
export const WithActions: Story = {
  args: {
    actions: <IconButton icon="tune" variant="tertiary" label="Options" />,
    trailingActions: <IconButton icon="mic" variant="tertiary" label="Dictate" />,
  },
};

/**
 * A bar too narrow for its buttons folds them behind one tools button, and the
 * tools open as a menu: one thing to a row, never two side by side. Each source
 * is a row with its icon and its name, and what the host passed as `actions`
 * (a model picker here) fills a row of its own. The fold is only ever for want
 * of room, so the same bar given the room unfolds.
 */
export const FoldedToolsMenu: Story = {
  args: {
    placeholder: 'Ask anything',
    mentions: [
      { trigger: '@', label: 'People', items: [{ id: 'mira', label: 'Mira Castellan', icon: 'person' }], button: { label: 'Mention a person' } },
      { trigger: '/', label: 'Skills', items: [{ id: 'summarise', label: 'Summarise', icon: 'bolt' }], button: { label: 'Use a skill' } },
    ],
    actions: <ModelPicker models={[{ value: 'a', label: 'Sonnet 5.5' }]} placement="top" />,
  },
  decorators: [
    (Story) => (
      <div data-testid="narrow" style={{ width: '220px', paddingTop: '200px' }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tools = await canvas.findByRole('button', { name: 'Tools' });
    await userEvent.click(tools);
    const panel = await canvas.findByRole('dialog', { name: 'Tools' });

    /* A source's row carries its name in words, not only as an accessible name. */
    const person = within(panel).getByRole('button', { name: 'Mention a person' });
    await expect(person).toHaveTextContent('Mention a person');
    await expect(within(panel).getByRole('button', { name: 'Use a skill' })).toHaveTextContent('Use a skill');

    /* One thing to a row: every row starts lower than the one before it, and each is as wide as the panel's content. */
    const rows = [...panel.children] as HTMLElement[];
    await expect(rows).toHaveLength(3);
    const boxes = rows.map((row) => row.getBoundingClientRect());
    for (let at = 1; at < boxes.length; at += 1) {
      await expect(boxes[at].top).toBeGreaterThanOrEqual(boxes[at - 1].bottom);
      await expect(Math.round(boxes[at].width)).toBe(Math.round(boxes[0].width));
    }

    /* Given the room, the bar unfolds: the sources' buttons are back in it and the tools button is gone. Then it folds again for want of it. Crossed several times over, because the first crossings can be unfolded by a font arriving or by the one retry of a new measure: by the last, it is the width alone that does it. */
    await userEvent.keyboard('{Escape}');
    const narrow = canvas.getByTestId('narrow');
    for (let crossing = 0; crossing < 4; crossing += 1) {
      narrow.style.width = '';
      await waitFor(() => expect(canvas.queryByRole('button', { name: 'Tools' })).not.toBeInTheDocument());
      await expect(canvas.getByRole('button', { name: 'Use a skill' })).toBeVisible();
      narrow.style.width = '220px';
      await canvas.findByRole('button', { name: 'Tools' });
    }
  },
};

/** Past `maxRows` the textarea stops growing and scrolls internally. */
export const MaxRows: Story = {
  args: {
    maxRows: 4,
    defaultValue: [
      'Draft the release notes for 2.4.',
      'Cover the new alignment options,',
      'the keyboard shortcuts,',
      'the fixed focus trap,',
      'and the deprecation of the old palette prop.',
      'Keep it under 200 words.',
    ].join('\n'),
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
    defaultValue: 'Waiting for the session to reconnect',
  },
};

/** The intended stack: a PromptSuggestions row above the Composer. */
const FullChatFooterDemo = () => {
  const [value, setValue] = useState('');

  const suggestions = [
    { id: 'summarise', label: 'Summarise this thread' },
    { id: 'draft', label: 'Draft a reply' },
    { id: 'actions', label: 'List action items' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <PromptSuggestions
        suggestions={suggestions}
        onValueChange={(id) =>
          setValue(suggestions.find((s) => s.id === id)?.label ?? '')
        }
      />
      <Composer
        placeholder="Message the agent"
        value={value}
        onValueChange={setValue}
        onSubmit={() => setValue('')}
      />
    </div>
  );
};

export const FullChatFooter: Story = {
  render: () => <FullChatFooterDemo />,
};

const PlaceholderPreviewDemo = () => {
  const [preview, setPreview] = useState<string | null>(null);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Composer placeholder="Ask anything" placeholderPreview={preview} />
      <PromptSuggestions
        suggestions={[
          { id: 'summarise', label: 'Summarise this thread' },
          { id: 'draft', label: 'Draft a reply' },
        ]}
        onPreviewChange={(suggestion) => setPreview(suggestion?.label ?? null)}
        onValueChange={() => {}}
      />
    </div>
  );
};

/** The starter under the pointer or the keyboard rolls into the empty field, and the placeholder rolls back once it leaves. */
export const PlaceholderPreview: Story = {
  render: () => <PlaceholderPreviewDemo />,
  play: async ({ canvas, canvasElement }) => {
    const words = () => canvasElement.querySelector('.ds-composer__placeholder .ds-text-swap__text:not([aria-hidden])')?.textContent;
    await expect(words()).toBe('Ask anything');
    await userEvent.hover(canvas.getByRole('button', { name: 'Draft a reply' }));
    await waitFor(() => expect(words()).toBe('Draft a reply'));
    /* What a screen reader is told stays the field's own. */
    await expect(canvas.getByRole('textbox')).toHaveAttribute('placeholder', 'Ask anything');
    await userEvent.unhover(canvas.getByRole('button', { name: 'Draft a reply' }));
    await waitFor(() => expect(words()).toBe('Ask anything'));
    /* The keyboard previews too, and typing puts the words away. */
    canvas.getByRole('button', { name: 'Summarise this thread' }).focus();
    await waitFor(() => expect(words()).toBe('Summarise this thread'));
    await userEvent.type(canvas.getByRole('textbox'), 'Hi');
    await expect(words()).toBeUndefined();
  },
};

/** The composer from the keyboard: Shift and Enter adds a line, and Enter alone sends. */
export const Keyboard: Story = {
  args: { onSubmit: fn() },
  play: async ({ args, canvasElement }) => {
    const field = within(canvasElement).getByRole('textbox');
    await userEvent.click(field);
    await userEvent.keyboard('Hello');
    await userEvent.keyboard('{Shift>}{Enter}{/Shift}');
    await expect(args.onSubmit).not.toHaveBeenCalled();
    await userEvent.keyboard('there');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(args.onSubmit).toHaveBeenCalledWith('Hello\nthere'));
  },
};
