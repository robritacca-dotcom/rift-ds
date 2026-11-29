import { useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, waitFor } from 'storybook/test';
import { AlertDialog } from './AlertDialog';
import { Button } from '../Button/Button';
import { Input } from '../Input/Input';

const meta = {
  title: 'Components/AlertDialog',
  component: AlertDialog,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    open: { control: 'boolean' },
    title: { control: 'text' },
    description: { control: 'text' },
    confirmLabel: { control: 'text' },
    cancelLabel: { control: 'text' },
    tone: {
      control: 'select',
      options: ['default', 'destructive'],
    },
  },
  args: {
    onOpenChange: fn(),
    onConfirm: fn(),
    onCancel: fn(),
  },
} satisfies Meta<typeof AlertDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    open: true,
    title: 'Confirm action',
    description: 'Are you sure you want to proceed? This action can be undone later.',
    confirmLabel: 'Confirm',
    cancelLabel: 'Cancel',
  },
};

export const Destructive: Story = {
  args: {
    open: true,
    title: 'Delete item',
    description: 'This will permanently delete the item. This action cannot be undone.',
    confirmLabel: 'Delete',
    cancelLabel: 'Cancel',
    tone: 'destructive',
  },
};

export const TitleOnly: Story = {
  args: {
    open: true,
    title: 'Discard unsaved changes?',
    confirmLabel: 'Discard',
    cancelLabel: 'Keep editing',
  },
};

export const CustomLabels: Story = {
  args: {
    open: true,
    title: 'Publish article',
    description: 'Your article will be visible to all users once published.',
    confirmLabel: 'Publish now',
    cancelLabel: 'Save as draft',
  },
};

export const Interactive: Story = {
  args: {
    open: false,
    title: 'Confirm action',
    description: 'Click the button below to open the dialog.',
  },
  render: function InteractiveStory() {
    const [open, setOpen] = useState(false);

    return (
      <>
        <Button label="Open dialog" variant="secondary" onClick={() => setOpen(true)} />
        <AlertDialog
          open={open}
          onOpenChange={setOpen}
          title="Confirm action"
          description="Are you sure you want to proceed with this action?"
          onConfirm={() => console.log('Confirmed')}
          onCancel={() => console.log('Cancelled')}
        />
      </>
    );
  },
};

export const InteractiveDestructive: Story = {
  args: {
    open: false,
    title: 'Delete item',
    description: 'Click the button below to open the destructive dialog.',
  },
  render: function InteractiveDestructiveStory() {
    const [open, setOpen] = useState(false);

    return (
      <>
        <Button label="Delete item" variant="secondary" tone="destructive" onClick={() => setOpen(true)} />
        <AlertDialog
          open={open}
          onOpenChange={setOpen}
          title="Delete item"
          description="This will permanently delete the item. This action cannot be undone."
          confirmLabel="Delete"
          tone="destructive"
          onConfirm={() => console.log('Deleted')}
        />
      </>
    );
  },
};

/**
 * A type-to-confirm delete. The field is the dialog's `children`,
 * `initialFocus` puts the caret in it, `confirmDisabled` holds Delete until
 * the name matches, and `confirmLoading` with `closeOnConfirm={false}` keeps
 * the dialog open, and closed to Cancel and Escape, while the delete runs.
 */
export const TypeToConfirm: Story = {
  args: { open: false, title: 'Delete the workspace?' },
  render: function TypeToConfirmStory() {
    const [open, setOpen] = useState(false);
    const [typed, setTyped] = useState('');
    const [deleting, setDeleting] = useState(false);
    const fieldRef = useRef<HTMLInputElement>(null);

    return (
      <>
        <Button label="Delete workspace" variant="secondary" tone="destructive" onClick={() => setOpen(true)} />
        <AlertDialog
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) setTyped('');
          }}
          title="Delete the workspace?"
          description="This removes every project in it. It cannot be undone."
          confirmLabel="Delete"
          tone="destructive"
          initialFocus={fieldRef}
          confirmDisabled={typed !== 'atlas'}
          confirmLoading={deleting}
          closeOnConfirm={false}
          onConfirm={() => setDeleting(true)}
        >
          <Input
            ref={fieldRef}
            label="Type atlas to confirm"
            value={typed}
            onValueChange={setTyped}
          />
          {deleting && (
            <Button
              label="Finish the delete"
              variant="tertiary"
              size="compact"
              onClick={() => {
                setDeleting(false);
                setOpen(false);
                setTyped('');
              }}
            />
          )}
        </AlertDialog>
      </>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Delete workspace' }));
    const field = await screen.findByRole('textbox', { name: 'Type atlas to confirm' });
    await waitFor(() => expect(field).toHaveFocus());
    const confirm = screen.getByRole('button', { name: 'Delete' });
    await expect(confirm).toBeDisabled();
    await userEvent.keyboard('atlas');
    await expect(confirm).toBeEnabled();
    await userEvent.click(confirm);
    // In flight: the dialog stays, and Escape no longer cancels it.
    const dialog = screen.getByRole('alertdialog', { name: 'Delete the workspace?' });
    await userEvent.keyboard('{Escape}');
    await expect(dialog).toBeVisible();
    await expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Finish the delete' }));
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog', { name: 'Delete the workspace?' })).toBeNull(),
    );
  },
};

/**
 * The keyboard contract: focus opens on the cancel button (the safe action),
 * Tab and Shift+Tab stay inside the panel, and Escape cancels, calling
 * `onCancel` and `onOpenChange(false)` and handing focus back to the trigger.
 */
export const KeyboardContract: Story = {
  args: {
    open: false,
    title: 'Delete project',
    description: 'This removes the project and its history.',
    confirmLabel: 'Delete',
    cancelLabel: 'Keep project',
    tone: 'destructive',
  },
  render: function KeyboardContractStory(args) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button label="Open alert" variant="secondary" onClick={() => setOpen(true)} />
        <AlertDialog
          {...args}
          open={open}
          onOpenChange={(next) => {
            args.onOpenChange(next);
            setOpen(next);
          }}
        />
      </>
    );
  },
  play: async ({ canvas, userEvent, args }) => {
    const trigger = await canvas.findByRole('button', { name: 'Open alert' });
    await userEvent.click(trigger);

    const dialog = await screen.findByRole('alertdialog', { name: 'Delete project' });
    const cancel = screen.getByRole('button', { name: 'Keep project' });
    const confirm = screen.getByRole('button', { name: 'Delete' });
    await waitFor(() => expect(cancel).toHaveFocus());

    // Tab cycles the two actions and never leaves the panel.
    await userEvent.tab();
    await expect(confirm).toHaveFocus();
    await userEvent.tab();
    await expect(cancel).toHaveFocus();
    await userEvent.tab({ shift: true });
    await expect(confirm).toHaveFocus();
    await expect(dialog.contains(document.activeElement)).toBe(true);

    await userEvent.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog', { name: 'Delete project' })).toBeNull(),
    );
    await expect(args.onCancel).toHaveBeenCalledTimes(1);
    await expect(args.onOpenChange).toHaveBeenCalledWith(false);
    await expect(args.onConfirm).not.toHaveBeenCalled();
    await expect(trigger).toHaveFocus();
  },
};
