import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { Dropdown } from './Dropdown';

const sampleOptions = [
  { label: 'Red', value: 'red' },
  { label: 'Teal', value: 'teal' },
  { label: 'Purple', value: 'purple' },
  { label: 'Yellow', value: 'yellow' },
  { label: 'Green', value: 'green' },
];

const meta = {
  title: 'Components/Dropdown',
  component: Dropdown,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    label: { control: 'text' },
    placeholder: { control: 'text' },
    value: { control: 'text' },
    disabled: { control: 'boolean' },
    required: { control: 'boolean' },
    error: { control: 'boolean' },
    helperText: { control: 'text' },
  },
  args: {
    onValueChange: fn(),
    options: sampleOptions,
  },
  decorators: [
    (Story) => (
      <div style={{ width: '320px', minHeight: '300px' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Dropdown>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    label: 'Colour',
    placeholder: 'Select a colour',
  },
};

export const WithValue: Story = {
  args: {
    label: 'Colour',
    value: 'teal',
  },
};

/** No `value`: the dropdown keeps its own selection, starting from `defaultValue`. */
export const Uncontrolled: Story = {
  args: {
    label: 'Colour',
    defaultValue: 'teal',
  },
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('combobox', { name: 'Colour' });
    await expect(trigger).toHaveTextContent('Teal');
    await userEvent.click(trigger);
    await userEvent.click(canvas.getByRole('option', { name: 'Purple' }));
    await expect(trigger).toHaveTextContent('Purple');
  },
};

/**
 * Type-to-find, as a native select has it. Closed, a letter chooses the
 * next option named with it; open, it moves the highlight and Enter chooses.
 */
export const Typeahead: Story = {
  args: {
    label: 'Colour',
    defaultValue: 'teal',
  },
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('combobox', { name: 'Colour' });
    trigger.focus();
    await userEvent.keyboard('g');
    await expect(trigger).toHaveTextContent('Green');
    await userEvent.keyboard('{ArrowDown}');
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('pu');
    await userEvent.keyboard('{Enter}');
    await expect(trigger).toHaveTextContent('Purple');
  },
};

export const WithHelperText: Story = {
  args: {
    label: 'Theme',
    placeholder: 'Choose a theme',
    helperText: 'This sets the primary colour',
  },
};

export const Required: Story = {
  args: {
    label: 'Country',
    placeholder: 'Select your country',
    required: true,
    options: [
      { label: 'Canada', value: 'ca' },
      { label: 'United States', value: 'us' },
      { label: 'United Kingdom', value: 'uk' },
      { label: 'Australia', value: 'au' },
    ],
  },
};

export const Error: Story = {
  args: {
    label: 'Priority',
    placeholder: 'Select priority',
    error: true,
    helperText: 'Please select a priority level',
  },
};

export const WithDisabledOption: Story = {
  args: {
    label: 'Plan',
    value: 'pro',
    options: [
      { label: 'Free', value: 'free' },
      { label: 'Pro', value: 'pro' },
      { label: 'Enterprise (coming soon)', value: 'enterprise', disabled: true },
    ],
  },
};

export const Disabled: Story = {
  args: {
    label: 'Colour',
    value: 'teal',
    disabled: true,
  },
};

/** The compact size, for dense forms and toolbars. */
export const Compact: Story = {
  args: {
    label: 'Colour',
    placeholder: 'Select a colour',
    size: 'compact',
  },
};

export const ManyOptions: Story = {
  args: {
    label: 'Icon',
    placeholder: 'Choose an icon',
    options: [
      { label: 'Home', value: 'home' },
      { label: 'Search', value: 'search' },
      { label: 'Settings', value: 'settings' },
      { label: 'Account', value: 'account_circle' },
      { label: 'Notifications', value: 'notifications' },
      { label: 'Mail', value: 'mail' },
      { label: 'Chat', value: 'chat' },
      { label: 'Calendar', value: 'calendar_today' },
      { label: 'Star', value: 'star' },
      { label: 'Bookmark', value: 'bookmark' },
      { label: 'Download', value: 'download' },
      { label: 'Upload', value: 'upload' },
    ],
  },
};

export const NoLabel: Story = {
  args: {
    placeholder: 'Filter by...',
    'aria-label': 'Filter options',
  },
};

export const Grouped: Story = {
  args: {
    label: 'Font',
    placeholder: 'Choose a font',
    options: [],
    groups: [
      {
        label: 'Sans-serif',
        options: [
          { label: 'Inter', value: 'inter' },
          { label: 'Roboto', value: 'roboto' },
          { label: 'Open Sans', value: 'open-sans' },
        ],
      },
      {
        label: 'Serif',
        options: [
          { label: 'Georgia', value: 'georgia' },
          { label: 'Merriweather', value: 'merriweather' },
        ],
      },
      {
        label: 'Monospace',
        options: [
          { label: 'Fira Code', value: 'fira-code' },
          { label: 'JetBrains Mono', value: 'jetbrains-mono' },
        ],
      },
    ],
  },
};

/* Each option carries its own `font`, so the typeface previews itself —
   system-available faces, no webfonts needed in the sandbox. */
export const FontPreview: Story = {
  args: {
    label: 'Typeface',
    value: 'georgia',
    options: [
      { label: 'Georgia', value: 'georgia', font: "Georgia, 'Times New Roman', serif" },
      { label: 'Verdana', value: 'verdana', font: 'Verdana, sans-serif' },
      { label: 'Courier New', value: 'courier', font: "'Courier New', monospace" },
      { label: 'Arial', value: 'arial', font: 'Arial, sans-serif' },
    ],
  },
  play: async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('.ds-dropdown__trigger');
    trigger?.click();
  },
};

const ERROR_MESSAGE = 'Choose a theme to continue.';

/** The error message under the control, with the helper text kept beside it. Setting `errorText` marks the control invalid on its own. */
export const WithErrorText: Story = {
  args: {
    label: 'Theme',
    placeholder: 'Choose a theme',
    helperText: 'This sets the primary colour',
    errorText: ERROR_MESSAGE,
  },
  play: async ({ canvas }) => {
    const control = canvas.getByLabelText('Theme');
    await expect(control).toHaveAttribute('aria-invalid', 'true');
    await expect(canvas.getByText(ERROR_MESSAGE)).toBeVisible();
  },
};

/**
 * A rich row: a leading mark, a second line under the label, and a value at
 * the row's end before the chosen mark. The closed trigger shows the mark
 * and the label only, and typing still finds an option by its label.
 */
export const RichOptions: Story = {
  args: {
    label: 'Workspace',
    placeholder: 'Choose a workspace',
    defaultOpen: true,
    defaultValue: 'design',
    options: [
      { label: 'Design', value: 'design', icon: 'palette', description: 'Lisbon', trailing: '12 members' },
      { label: 'Engineering', value: 'engineering', icon: 'terminal', description: 'Toronto', trailing: '48 members' },
      { label: 'Research', value: 'research', icon: 'science', description: 'Nairobi', trailing: '7 members', disabled: true },
    ],
  },
  play: async ({ canvasElement }) => {
    const options = within(canvasElement).getAllByRole('option');
    await expect(options[1]).toHaveTextContent('Engineering');
    await expect(options[1]).toHaveTextContent('Toronto');
    await expect(options[1]).toHaveTextContent('48 members');
    // The trigger keeps to the mark and the label.
    await expect(within(canvasElement).getByRole('combobox')).not.toHaveTextContent('Lisbon');
  },
};

/**
 * Options that are statuses: each one's icon takes its colour in the list, and
 * the closed trigger takes the selected one's. The label still says it in words.
 */
export const StatusOptions: Story = {
  args: {
    label: 'Send invoice',
    defaultValue: 'ask',
    options: [
      { label: 'Blocked', value: 'block', icon: 'block', variant: 'error' },
      { label: 'Ask first', value: 'ask', icon: 'front_hand', variant: 'warning' },
      { label: 'Always allow', value: 'always', icon: 'done_all', variant: 'positive' },
    ],
  },
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('combobox');
    await expect(trigger).toHaveClass('ds-dropdown__status--warning');
    await userEvent.click(trigger);
    await userEvent.click(within(canvasElement).getByRole('option', { name: /Blocked/ }));
    await expect(trigger).toHaveClass('ds-dropdown__status--error');
    await expect(trigger).not.toHaveClass('ds-dropdown__status--warning');
    // The icon and the words share the box's centre line.
    const centre = (element: Element) => {
      const { top, height } = element.getBoundingClientRect();
      return top + height / 2;
    };
    const icon = trigger.querySelector('.ds-dropdown__value-icon')!;
    await expect(Math.abs(centre(icon) - centre(trigger))).toBeLessThan(0.5);
  },
};

/** Several choices: a checkbox leads each row, the list stays open while they are ticked, and the field names them all. The option that means every one stands alone. */
export const Multiple: Story = {
  args: {
    label: 'Storefronts',
    multiple: true,
    defaultValues: ['all'],
    onValuesChange: fn(),
    options: [
      { label: 'Every storefront', value: 'all', exclusive: true },
      { label: 'Website', value: 'website', icon: 'language' },
      { label: 'Market stall', value: 'stall', icon: 'storefront' },
      { label: 'Phone', value: 'phone', icon: 'call' },
    ],
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('combobox');
    await userEvent.click(trigger);
    await expect(canvas.getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');
    /* In the options' order, whichever was ticked first, and the one that means all of them lets go. */
    await userEvent.click(canvas.getByRole('option', { name: 'Phone' }));
    await userEvent.click(canvas.getByRole('option', { name: 'Website' }));
    await expect(args.onValuesChange).toHaveBeenLastCalledWith(['website', 'phone']);
    await expect(trigger).toHaveTextContent('Website, Phone');
    await expect(canvas.getByRole('option', { name: 'Every storefront' })).toHaveAttribute('aria-selected', 'false');
    /* The keyboard ticks as the pointer does, and the list stays open. */
    await userEvent.keyboard('{ArrowDown} ');
    await expect(args.onValuesChange).toHaveBeenLastCalledWith(['website', 'stall', 'phone']);
    for (const name of ['Website', 'Market stall', 'Phone']) await userEvent.click(canvas.getByRole('option', { name }));
    await expect(args.onValuesChange).toHaveBeenLastCalledWith(['all']);
    await userEvent.keyboard('{Escape}');
    await expect(canvas.queryByRole('listbox')).toBeNull();
    await expect(trigger).toHaveTextContent('Every storefront');
  },
};
