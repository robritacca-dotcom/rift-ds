import { useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, waitFor, within } from 'storybook/test';
import { Dialog } from './Dialog';
import { Drawer } from '../Drawer/Drawer';
import { acquireScrollLock, releaseScrollLock } from '../../behaviors/useScrollLock';
import { Button } from '../Button/Button';
import { Input } from '../Input/Input';
import { Popover } from '../Popover/Popover';
import { Dropdown } from '../Dropdown/Dropdown';
import { Tooltip } from '../Tooltip/Tooltip';
import { Heading } from '../Heading/Heading';

const meta = {
  title: 'Components/Dialog',
  component: Dialog,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    title: { control: 'text' },
    description: { control: 'text' },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
    },
    dismissible: {
      control: 'boolean',
    },
  },
  args: {
    open: false,
    onOpenChange: () => {},
    title: 'Dialog title',
  },
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Trigger + dialog wrapper so stories are openable */
const DialogDemo = (props: Omit<React.ComponentProps<typeof Dialog>, 'open' | 'onOpenChange'>) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button label="Open dialog" variant="secondary" onClick={() => setOpen(true)} />
      <Dialog {...props} open={open} onOpenChange={setOpen} />
    </>
  );
};

export const Default: Story = {
  render: (args) => (
    <DialogDemo
      {...args}
      title="Edit profile"
      description="Changes are saved when you press Save."
    >
      <p style={{ margin: 0 }}>
        Any content can live in the dialog body — forms, text, lists, or other
        components.
      </p>
    </DialogDemo>
  ),
  // The modal contract, end to end: open, page inert behind the panel,
  // Escape closes, focus returns to the trigger. Ends closed, so the
  // snapshot matches the resting state.
  play: async ({ canvas, canvasElement, userEvent }) => {
    const trigger = await canvas.findByRole('button', { name: 'Open dialog' });
    await userEvent.click(trigger);

    const dialog = await screen.findByRole('dialog', { name: 'Edit profile' });
    await expect(dialog).toBeVisible();

    // Everything outside the dialog's portal is inert while it is open —
    // including the story root that holds the trigger.
    const storyRoot = canvasElement.closest<HTMLElement>('body > *');
    await expect(storyRoot?.inert).toBe(true);

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Edit profile' })).toBeNull());
    await expect(storyRoot?.inert).toBe(false);
    await expect(trigger).toHaveFocus();
  },
};

export const WithFooter: Story = {
  render: (args) => {
    const Demo = () => {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Button label="Open dialog" variant="secondary" onClick={() => setOpen(true)} />
          <Dialog
            {...args}
            open={open}
            onOpenChange={setOpen}
            title="Rename project"
            footer={
              <>
                <Button label="Cancel" variant="tertiary" onClick={() => setOpen(false)} />
                <Button label="Save" variant="primary" onClick={() => setOpen(false)} />
              </>
            }
          >
            <Input label="Project name" placeholder="design-system" />
          </Dialog>
        </>
      );
    };
    return <Demo />;
  },
  // Tab is fenced inside the panel: Shift+Tab from the first stop wraps to
  // the last, Tab from the last wraps back to the first.
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Open dialog' }));

    const closeButton = await screen.findByRole('button', { name: 'Close dialog' });
    await expect(closeButton).toHaveFocus();

    await userEvent.tab({ shift: true });
    await expect(screen.getByRole('button', { name: 'Save' })).toHaveFocus();

    await userEvent.tab();
    await expect(closeButton).toHaveFocus();

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Rename project' })).toBeNull());
  },
};

export const Small: Story = {
  render: (args) => (
    <DialogDemo {...args} title="Small dialog" size="sm">
      <p style={{ margin: 0 }}>A narrow panel for short messages.</p>
    </DialogDemo>
  ),
};

/** `titleHidden` keeps the title for screen readers when the body opens with a headline of its own. */
export const TitleHidden: Story = {
  render: (args) => (
    <DialogDemo {...args} title="Connect account" titleHidden size="sm">
      <Heading level={3} align="center">Connect your account to get paid</Heading>
    </DialogDemo>
  ),
  play: async ({ canvasElement, userEvent }) => {
    await userEvent.click(within(canvasElement).getByRole('button'));
    await expect(await screen.findByRole('dialog')).toHaveAccessibleName('Connect account');
  },
};

export const Large: Story = {
  render: (args) => (
    <DialogDemo {...args} title="Large dialog" size="lg">
      <p style={{ margin: 0 }}>
        A wide panel for richer content like tables, previews, or multi-column
        forms.
      </p>
    </DialogDemo>
  ),
};

export const NonDismissible: Story = {
  render: (args) => {
    const Demo = () => {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Button label="Open dialog" variant="secondary" onClick={() => setOpen(true)} />
          <Dialog
            {...args}
            open={open}
            onOpenChange={setOpen}
            title="Action required"
            description="This dialog only closes through the footer action."
            dismissible={false}
            footer={<Button label="Acknowledge" variant="primary" onClick={() => setOpen(false)} />}
          >
            <p style={{ margin: 0 }}>
              ESC, backdrop clicks, and the close button are disabled.
            </p>
          </Dialog>
        </>
      );
    };
    return <Demo />;
  },
  // A non-dismissible dialog swallows Escape; only its own action closes it.
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Open dialog' }));

    const dialog = await screen.findByRole('dialog', { name: 'Action required' });
    await userEvent.keyboard('{Escape}');
    await expect(dialog).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: 'Acknowledge' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Action required' })).toBeNull(),
    );
  },
};

/**
 * `initialFocus` names where focus lands on open, so a type-to-confirm field
 * takes the caret instead of the close button. The dialog stays mounted while
 * closed, so the ref works on every open where `autoFocus` could not.
 */
export const InitialFocus: Story = {
  render: (args) => {
    const Demo = () => {
      const [open, setOpen] = useState(false);
      const fieldRef = useRef<HTMLInputElement>(null);
      return (
        <>
          <Button label="Delete project" variant="secondary" onClick={() => setOpen(true)} />
          <Dialog
            {...args}
            open={open}
            onOpenChange={setOpen}
            title="Delete the project?"
            description="Type the project's name to confirm."
            initialFocus={fieldRef}
            footer={<Button label="Delete" variant="primary" tone="destructive" onClick={() => setOpen(false)} />}
          >
            <Input ref={fieldRef} label="Project name" />
          </Dialog>
        </>
      );
    };
    return <Demo />;
  },
  play: async ({ canvas, userEvent }) => {
    const opener = await canvas.findByRole('button', { name: 'Delete project' });
    await userEvent.click(opener);
    const field = await screen.findByRole('textbox', { name: 'Project name' });
    await waitFor(() => expect(field).toHaveFocus());
    // The second open lands there too: nothing was remounted in between.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(opener).toHaveFocus());
    await userEvent.click(opener);
    await waitFor(() => expect(field).toHaveFocus());
    await userEvent.keyboard('{Escape}');
  },
};

/**
 * A save in flight turns `dismissible` off and back on. The header keeps the
 * close button's box either way, so the title does not move or rewrap.
 */
export const DismissibleFlips: Story = {
  render: (args) => {
    const Demo = () => {
      const [open, setOpen] = useState(false);
      const [saving, setSaving] = useState(false);
      return (
        <>
          <Button label="Open dialog" variant="secondary" onClick={() => setOpen(true)} />
          <Dialog
            {...args}
            open={open}
            onOpenChange={setOpen}
            title="Rename the workspace"
            dismissible={!saving}
            footer={
              <Button
                label={saving ? 'Saving' : 'Save'}
                variant="primary"
                onClick={() => setSaving((value) => !value)}
              />
            }
          >
            <p style={{ margin: 0 }}>Saving holds the dialog open until it finishes.</p>
          </Dialog>
        </>
      );
    };
    return <Demo />;
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Open dialog' }));
    const dialog = await screen.findByRole('dialog', { name: 'Rename the workspace' });
    const title = within(dialog).getByRole('heading', { name: 'Rename the workspace' });
    const header = title.closest('.ds-dialog__header') as HTMLElement;
    await waitFor(() => expect(dialog).toBeVisible());
    const before = { height: header.offsetHeight, width: title.offsetWidth };
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(within(dialog).queryByRole('button', { name: 'Close dialog' })).toBeNull());
    await expect({ height: header.offsetHeight, width: title.offsetWidth }).toEqual(before);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Saving' }));
    await userEvent.keyboard('{Escape}');
  },
};

export const StackedOnDrawer: Story = {
  render: (args) => {
    const Demo = () => {
      const [drawerOpen, setDrawerOpen] = useState(false);
      const [dialogOpen, setDialogOpen] = useState(false);
      return (
        <>
          <Button label="Open drawer" variant="secondary" onClick={() => setDrawerOpen(true)} />
          <Drawer
            open={drawerOpen}
            onOpenChange={setDrawerOpen}
            title="Filters"
            description="A dialog can stack on top of this drawer."
          >
            <Button label="Open dialog" variant="primary" onClick={() => setDialogOpen(true)} />
          </Drawer>
          <Dialog {...args} open={dialogOpen} onOpenChange={setDialogOpen} title="Confirm changes">
            <p style={{ margin: 0 }}>
              Escape closes this dialog first; the drawer underneath stays open
              and keeps its scroll lock.
            </p>
          </Dialog>
        </>
      );
    };
    return <Demo />;
  },
  // The stacking contract: Escape closes only the topmost overlay, the
  // drawer's scroll lock survives the dialog's close (the counted lock), and
  // focus restores through the chain.
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Open drawer' }));

    const openDialogButton = await screen.findByRole('button', { name: 'Open dialog' });
    await userEvent.click(openDialogButton);
    await screen.findByRole('dialog', { name: 'Confirm changes' });
    await expect(document.body.style.position).toBe('fixed');

    await userEvent.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Confirm changes' })).toBeNull(),
    );
    await expect(screen.getByRole('dialog', { name: 'Filters' })).toBeVisible();
    await expect(document.body.style.position).toBe('fixed');
    await expect(openDialogButton).toHaveFocus();

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Filters' })).toBeNull());
    await expect(document.body.style.position).toBe('');
    await expect(document.body.style.overflow).toBe('');
    await expect(canvas.getByRole('button', { name: 'Open drawer' })).toHaveFocus();
  },
};

export const SharedLockWithHostChrome: Story = {
  render: (args) => (
    <DialogDemo {...args} title="Confirm changes">
      <p style={{ margin: 0 }}>
        The page scroll lock is one shared counter: an app&apos;s own overlay
        (a nav drawer, a chat panel) can hold it through{' '}
        <code>acquireScrollLock</code> / <code>releaseScrollLock</code>, and
        closing that overlay under an open dialog must not unlock the page.
      </p>
    </DialogDemo>
  ),
  // The cross-module contract the imperative pair exists for: host chrome
  // (imagine a site nav drawer) pins the page, a dialog opens on top, the
  // chrome closes first — the page stays pinned until the dialog, the last
  // holder, closes. Two independent locks used to unlock it right here.
  play: async ({ canvas, userEvent }) => {
    acquireScrollLock();
    await expect(document.body.style.position).toBe('fixed');
    await expect(document.body.style.overflow).toBe('hidden');

    await userEvent.click(await canvas.findByRole('button', { name: 'Open dialog' }));
    await screen.findByRole('dialog', { name: 'Confirm changes' });

    releaseScrollLock();
    await expect(document.body.style.position).toBe('fixed');
    await expect(document.body.style.overflow).toBe('hidden');

    await userEvent.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Confirm changes' })).toBeNull(),
    );
    await expect(document.body.style.position).toBe('');
    await expect(document.body.style.overflow).toBe('');
  },
};

export const LongContent: Story = {
  render: (args) => (
    <DialogDemo
      {...args}
      title="Terms of service"
      description="The body scrolls while the header stays pinned."
    >
      {Array.from({ length: 12 }, (_, i) => (
        <p key={i} style={{ marginTop: 0 }}>
          Section {i + 1}. Lorem ipsum dolor sit amet, consectetur adipiscing
          elit. Integer posuere erat a ante venenatis dapibus posuere velit
          aliquet. Cras mattis consectetur purus sit amet fermentum.
        </p>
      ))}
    </DialogDemo>
  ),
};

/*
 * One press, one layer, for the non-modal overlays. Before 2026-10-21 a
 * popover, menu or tooltip open inside a modal owned its own document
 * listener, so one Escape closed it and the modal together, and a press on
 * the backdrop closed both. They now ride the shared layer stack
 * (src/behaviors/useLayer); these stories hold that.
 */
export const PopoverInDialog: Story = {
  render: (args) => {
    const Demo = () => {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Button label="Open dialog" variant="secondary" onClick={() => setOpen(true)} />
          <Dialog {...args} open={open} onOpenChange={setOpen} title="Share settings">
            <p style={{ margin: 0 }}>Body text outside the popover.</p>
            <Popover aria-label="Link details" content={<span>Anyone with the link can view.</span>}>
              <Button label="Details" variant="tertiary" />
            </Popover>
          </Dialog>
        </>
      );
    };
    return <Demo />;
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Open dialog' }));
    const dialog = await screen.findByRole('dialog', { name: 'Share settings' });
    const openPopover = async () => {
      await userEvent.click(screen.getByRole('button', { name: 'Link details' }));
      await screen.findByRole('dialog', { name: 'Link details' });
    };
    const popoverClosed = () =>
      waitFor(() => expect(screen.queryByRole('dialog', { name: 'Link details' })).toBeNull());

    // Escape closes the popover and only the popover.
    await openPopover();
    await userEvent.keyboard('{Escape}');
    await popoverClosed();
    await expect(dialog).toBeVisible();

    // A press on the dialog's own body light-dismisses the popover above it.
    await openPopover();
    await userEvent.click(screen.getByText('Body text outside the popover.'));
    await popoverClosed();
    await expect(dialog).toBeVisible();

    // A press on the backdrop was the popover's press: the dialog stays.
    await openPopover();
    await userEvent.click(document.querySelector<HTMLElement>('.ds-dialog__backdrop')!);
    await popoverClosed();
    await expect(screen.getByRole('dialog', { name: 'Share settings' })).toBeVisible();

    // With nothing above it, the dialog takes the next Escape.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Share settings' })).toBeNull());
  },
};

export const DropdownInDrawer: Story = {
  render: () => {
    const Demo = () => {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Button label="Open drawer" variant="secondary" onClick={() => setOpen(true)} />
          <Drawer open={open} onOpenChange={setOpen} title="Filters">
            <Dropdown
              label="Status"
              placeholder="Any status"
              options={[
                { label: 'Open', value: 'open' },
                { label: 'Closed', value: 'closed' },
              ]}
            />
          </Drawer>
        </>
      );
    };
    return <Demo />;
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Open drawer' }));
    const drawer = await screen.findByRole('dialog', { name: 'Filters' });
    const combobox = screen.getByRole('combobox', { name: 'Status' });

    await userEvent.click(combobox);
    await expect(combobox).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(combobox).toHaveAttribute('aria-expanded', 'false'));
    await expect(drawer).toBeVisible();

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Filters' })).toBeNull());
  },
};

export const TooltipInDialog: Story = {
  render: (args) => {
    const Demo = () => {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Button label="Open dialog" variant="secondary" onClick={() => setOpen(true)} />
          <Dialog {...args} open={open} onOpenChange={setOpen} title="Rename file">
            <Input label="Name" />
            <Tooltip content="Keeps the original extension">
              <Button label="Keep extension" variant="tertiary" />
            </Tooltip>
          </Dialog>
        </>
      );
    };
    return <Demo />;
  },
  // A visible tooltip is a layer (WCAG 1.4.13: dismissible without moving
  // focus), so the first Escape clears it and the second closes the dialog.
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Open dialog' }));
    const dialog = await screen.findByRole('dialog', { name: 'Rename file' });
    await userEvent.hover(screen.getByRole('button', { name: 'Keep extension' }));
    const tooltip = screen.getByRole('tooltip', { hidden: true });
    await waitFor(() => expect(tooltip).toBeVisible());

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(tooltip).not.toBeVisible());
    await expect(dialog).toBeVisible();

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Rename file' })).toBeNull());
  },
};
