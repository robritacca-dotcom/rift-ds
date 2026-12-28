/**
 * Every block in the catalogue, drawn from the file `npx rift-ds init block`
 * ships, so a block is rendered, checked for accessibility and looked at the
 * way a component is. The stories live here, outside
 * src/cli/templates/blocks/, because everything in that folder is copied
 * into a consumer's app. The export for a page is its block's name in the
 * registry (or the route of a block's second page) in PascalCase:
 * scripts/validate-blocks.mjs holds the two together, and each block's page
 * on the site links to its story by that name.
 */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import AppShellPage from '../cli/templates/blocks/app/starter/page';
import DashboardPage from '../cli/templates/blocks/app/dashboard/page';
import AnalyticsPage from '../cli/templates/blocks/app/analytics/page';
import ListPage from '../cli/templates/blocks/app/list/page';
import CalendarPage from '../cli/templates/blocks/app/calendar/page';
import RoadmapPage from '../cli/templates/blocks/app/roadmap/page';
import ChatPage from '../cli/templates/blocks/app/chat/page';
import NotificationsPage from '../cli/templates/blocks/app/notifications/page';
import SettingsPage from '../cli/templates/blocks/app/settings/page';
import SignInPage from '../cli/templates/blocks/app/sign-in/page';
import SignInSplitPage from '../cli/templates/blocks/app/sign-in-split/page';
import SignUpPage from '../cli/templates/blocks/app/sign-up/page';
import LandingPage from '../cli/templates/blocks/app/landing/page';
import PricingPage from '../cli/templates/blocks/app/pricing/page';
import GuidePage from '../cli/templates/blocks/app/guide/page';
import DocsPage from '../cli/templates/blocks/app/docs/page';

const meta: Meta = {
  title: 'Blocks/Pages',
  parameters: { layout: 'fullscreen' },
};
export default meta;
type Story = StoryObj;

export const AppShell: Story = { render: () => <AppShellPage /> };

/**
 * "New project" adds a row to the table. A starter opens the chat with the
 * question in it and the greeting steps aside; closing the chat brings the
 * greeting back, with focus in its field.
 */
export const Dashboard: Story = {
  render: () => <DashboardPage />,
  play: async ({ canvasElement, userEvent }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    const table = await canvas.findByRole('grid', { name: 'Projects' });
    const before = within(table).getAllByRole('row').length;
    await userEvent.click(canvas.getByRole('button', { name: 'New project' }));
    await expect(within(table).getAllByRole('row')).toHaveLength(before + 1);

    const greeting = canvas.getByRole('region', { name: 'Ask Acme AI' });
    await userEvent.click(within(greeting).getByRole('button', { name: 'What needs attention?' }));
    await page.findByText(/Two projects need a look/, undefined, { timeout: 10000 });
    await expect(greeting).not.toBeVisible();
    await expect(greeting).toHaveAttribute('inert');

    await userEvent.click(page.getByRole('button', { name: 'Close chat' }));
    await waitFor(() => expect(greeting).toBeVisible());
    await waitFor(() => expect(within(greeting).getByRole('textbox')).toHaveFocus());
  },
};

export const Analytics: Story = { render: () => <AnalyticsPage /> };

/** A row opens its record beside the page, and a new status reaches the table. */
export const List: Story = {
  render: () => <ListPage />,
  play: async ({ canvasElement, userEvent }) => {
    const page = within(canvasElement.ownerDocument.body);
    const table = await page.findByRole('table', { name: 'Customers' });
    await userEvent.click(within(table).getByText('Dunmore Freight'));
    const panel = await page.findByRole('dialog', { name: 'Dunmore Freight' });
    await userEvent.click(within(panel).getByRole('combobox', { name: 'Status' }));
    await userEvent.click(await page.findByRole('option', { name: 'Active' }));
    await expect(within(table).queryByText('Past due')).not.toBeInTheDocument();
  },
};

/** A calendar switched off in the pane leaves the schedule. */
export const Calendar: Story = {
  render: () => <CalendarPage />,
  play: async ({ canvasElement, userEvent }) => {
    const canvas = within(canvasElement);
    await expect((await canvas.findAllByText('Design review')).length).toBeGreaterThan(0);
    const pane = canvas.queryByRole('region', { name: 'Calendars' });
    if (!pane) return;
    await userEvent.click(within(pane).getByRole('checkbox', { name: 'Alex Morgan' }));
    await expect(canvas.queryByText('Design review')).not.toBeInTheDocument();
  },
};

/** What an item waits on opens from its details. */
export const Roadmap: Story = {
  render: () => <RoadmapPage />,
  play: async ({ canvasElement, userEvent }) => {
    const details = await within(canvasElement).findByRole('region', { name: 'Details' });
    await userEvent.click(within(details).getByRole('button', { name: 'New billing engine' }));
    await expect(within(details).getByRole('heading', { name: 'New billing engine' })).toBeInTheDocument();
  },
};

export const Chat: Story = { render: () => <ChatPage /> };

export const Notifications: Story = { render: () => <NotificationsPage /> };

/** A row turns into its field, and Save keeps what was typed. */
export const Settings: Story = {
  render: () => <SettingsPage />,
  play: async ({ canvasElement, userEvent }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Edit workspace name' }));
    const field = canvas.getByRole('textbox', { name: 'Workspace name' });
    await userEvent.clear(field);
    await userEvent.type(field, 'Northwind');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(await canvas.findByText('Northwind')).toBeInTheDocument();
  },
};

/** A bad email is refused in the browser; a good one reaches the page. */
export const SignIn: Story = {
  render: () => <SignInPage />,
  play: async ({ canvasElement, userEvent }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    await expect(canvas.getByText('Enter the email you signed up with.')).toBeInTheDocument();
    await userEvent.type(canvas.getByLabelText('Email'), 'sam@example.com');
    await userEvent.type(canvas.getByLabelText('Password'), 'a password');
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    await expect(canvas.getByText(/ready to sign in sam@example.com/)).toBeInTheDocument();
  },
};

/** A provider's button says which one it would start. */
export const SignInSplit: Story = {
  render: () => <SignInSplitPage />,
  play: async ({ canvasElement, userEvent }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Continue with Google' }));
    await expect(canvas.getByText(/Signing in with Google starts here/)).toBeInTheDocument();
  },
};

export const SignUp: Story = { render: () => <SignUpPage /> };
export const Landing: Story = { render: () => <LandingPage /> };
export const Pricing: Story = { render: () => <PricingPage /> };
export const Docs: Story = { render: () => <GuidePage /> };
export const DocsFront: Story = { render: () => <DocsPage /> };
