import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { SelectionCard } from './SelectionCard';
import { Badge } from '../Badge/Badge';
import { Icon } from '../Icon/Icon';
import { PHOTO_LANDSCAPE, PHOTO_LANDSCAPE_MONO } from '../../stories/attachment-fixtures';

const meta: Meta<typeof SelectionCard> = {
  title: 'Components/SelectionCard',
  component: SelectionCard,
  tags: ['autodocs'],
  parameters: { layout: 'centered' },
  argTypes: {
    mode: { control: 'radio', options: ['radio', 'checkbox', 'toggle'] },
  },
  decorators: [
    (Story) => (
      <div style={{ width: '400px' }}>
        <Story />
      </div>
    ),
  ],
};
export default meta;

type Story = StoryObj<typeof SelectionCard>;

/* ============================================
   RADIO (SINGLE SELECT)
   ============================================ */

export const Radio: Story = {
  args: {
    mode: 'radio',
    'aria-label': 'Compute Environment',
    name: 'compute_environment',
    value: 'kubernetes',
    options: [
      {
        value: 'kubernetes',
        label: 'Kubernetes',
        description: 'Run GPU workloads on a K8s configured cluster. This is the default.',
      },
      {
        value: 'vm',
        label: 'Virtual Machine',
        description: 'Access a VM configured cluster to run workloads.',
      },
    ],
  },
};

/* ============================================
   CHECKBOX (MULTI SELECT)
   ============================================ */

export const Checkbox: Story = {
  args: {
    mode: 'checkbox',
    'aria-label': 'Features',
    name: 'features',
    value: ['monitoring'],
    options: [
      {
        value: 'monitoring',
        label: 'Monitoring',
        description: 'Enable real-time monitoring and alerting for your cluster.',
      },
      {
        value: 'logging',
        label: 'Logging',
        description: 'Centralised log aggregation and search.',
      },
      {
        value: 'backups',
        label: 'Backups',
        description: 'Automated daily backups with point-in-time recovery.',
      },
    ],
  },
};

/* ============================================
   WITH DISABLED OPTION
   ============================================ */

export const WithDisabled: Story = {
  args: {
    mode: 'radio',
    'aria-label': 'Plan',
    name: 'plan',
    value: 'pro',
    options: [
      {
        value: 'pro',
        label: 'Pro',
        description: 'For teams and growing businesses.',
      },
      {
        value: 'enterprise',
        label: 'Enterprise',
        description: 'Custom solutions for large organisations.',
        disabled: true,
      },
    ],
  },
};

/* ============================================
   NO DESCRIPTION
   ============================================ */

export const NoDescription: Story = {
  args: {
    mode: 'radio',
    'aria-label': 'Theme',
    name: 'theme',
    value: 'dark',
    options: [
      { value: 'light', label: 'Light' },
      { value: 'dark', label: 'Dark' },
      { value: 'system', label: 'System' },
    ],
  },
};

/* ============================================
   MANY OPTIONS (CHECKBOX)
   ============================================ */

export const ManyOptions: Story = {
  args: {
    mode: 'checkbox',
    'aria-label': 'Notifications',
    name: 'notifications',
    value: ['email', 'push'],
    options: [
      { value: 'email', label: 'Email', description: 'Receive notifications via email.' },
      { value: 'push', label: 'Push', description: 'Receive push notifications on your device.' },
      { value: 'sms', label: 'SMS', description: 'Receive text message notifications.' },
      { value: 'slack', label: 'Slack', description: 'Receive notifications in Slack channels.' },
    ],
  },
};

/* ============================================
   TOGGLE (ON/OFF SWITCHES)
   ============================================ */

export const Toggle: Story = {
  args: {
    mode: 'toggle',
    'aria-label': 'Settings',
    name: 'settings',
    value: ['notifications', 'analytics'],
    options: [
      {
        value: 'notifications',
        label: 'Notifications',
        description: 'Enable push notifications for important updates.',
      },
      {
        value: 'analytics',
        label: 'Analytics',
        description: 'Share anonymous usage data to help improve the product.',
      },
      {
        value: 'beta',
        label: 'Beta features',
        description: 'Get early access to experimental features.',
      },
    ],
  },
};

/* ============================================
   RADIO KEYBOARD
   ============================================ */

/**
 * In radio mode the cards are one tab stop. Tab lands on the chosen card,
 * the arrow keys move to the next or previous card and choose it, skipping a
 * disabled one, and Home and End reach the ends.
 */
export const RadioKeyboard: Story = {
  args: {
    mode: 'radio',
    'aria-label': 'Region',
    defaultValue: 'eu',
    options: [
      { value: 'us', label: 'United States', description: 'Hosted in Virginia.' },
      { value: 'eu', label: 'Europe', description: 'Hosted in Frankfurt.' },
      { value: 'in', label: 'India', description: 'Not open yet.', disabled: true },
      { value: 'ap', label: 'Asia Pacific', description: 'Hosted in Singapore.' },
    ],
  },
  play: async ({ canvas, userEvent }) => {
    const card = (name: RegExp) => canvas.getByRole('radio', { name });
    await userEvent.tab();
    await expect(card(/Europe/)).toHaveFocus();
    await expect(card(/United States/)).toHaveAttribute('tabindex', '-1');
    await userEvent.keyboard('{ArrowDown}');
    await expect(card(/Asia Pacific/)).toHaveFocus();
    await expect(card(/Asia Pacific/)).toHaveAttribute('aria-checked', 'true');
    await expect(card(/Europe/)).toHaveAttribute('aria-checked', 'false');
    await userEvent.keyboard('{ArrowUp}');
    await expect(card(/Europe/)).toHaveFocus();
    await userEvent.keyboard('{Home}');
    await expect(card(/United States/)).toHaveAttribute('aria-checked', 'true');
    await userEvent.keyboard('{End}');
    await expect(card(/Asia Pacific/)).toHaveFocus();
  },
};

/* ============================================
   RICH OPTIONS
   ============================================ */

/** A plan picker: `meta` carries each plan's price at the end of the label's line, and `badge` marks the current plan. */
export const RichOptions: Story = {
  args: {
    mode: 'radio',
    'aria-label': 'Plan',
    defaultValue: 'team',
    options: [
      { value: 'solo', label: 'Solo', description: 'One seat, three projects.', meta: '$0' },
      {
        value: 'team',
        label: 'Team',
        description: 'Ten seats, unlimited projects.',
        meta: '$24 a month',
        badge: <Badge variant="info" label="Current" />,
      },
      { value: 'scale', label: 'Scale', description: 'Unlimited seats and audit logs.', meta: '$96 a month' },
    ],
  },
};

/** A mark at each card's start, from `icon`, for choices a reader knows by sight. The label still names the card. */
export const WithIcons: Story = {
  args: {
    mode: 'radio',
    'aria-label': 'Payout method',
    defaultValue: 'bank',
    options: [
      { value: 'bank', label: 'Bank transfer', description: 'Two business days.', icon: <Icon name="account_balance" tile inline accent="cobalt" /> },
      { value: 'card', label: 'Debit card', description: 'Within the hour.', icon: <Icon name="credit_card" tile inline accent="cobalt" /> },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: /^Bank transfer/ })).toBeChecked();
  },
};

/** A picture of each choice across the card's top, from `media`, for choices told apart by how they look. It is decorative, so the label still names the card. */
export const WithMedia: Story = {
  args: {
    mode: 'radio',
    'aria-label': 'Photo style',
    defaultValue: 'colour',
    layout: 'grid',
    options: [
      { value: 'colour', label: 'Colour', description: 'As it was taken.', media: <img src={PHOTO_LANDSCAPE} alt="" /> },
      { value: 'mono', label: 'Black and white', description: 'The colour taken out.', media: <img src={PHOTO_LANDSCAPE_MONO} alt="" /> },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: /^Colour/ })).toBeChecked();
  },
};

/* ============================================
   UNCONTROLLED
   ============================================ */

/** No `value`: the group keeps its own selection, starting from `defaultValue`. */
export const Uncontrolled: Story = {
  args: {
    mode: 'checkbox',
    'aria-label': 'Notifications',
    name: 'notifications',
    defaultValue: ['email'],
    options: [
      { value: 'email', label: 'Email', description: 'A digest once a day.' },
      { value: 'sms', label: 'SMS', description: 'Urgent alerts only.' },
    ],
  },
  play: async ({ canvas, userEvent }) => {
    const sms = canvas.getByRole('checkbox', { name: /SMS/ });
    await userEvent.click(sms);
    await expect(sms).toHaveAttribute('aria-checked', 'true');
    await expect(canvas.getByRole('checkbox', { name: /Email/ })).toHaveAttribute('aria-checked', 'true');
  },
};
