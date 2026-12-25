import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Drawer } from './Drawer';
import { useTrail, trailCrumbs } from '../../behaviors/useTrail';
import { AppLayout } from '../AppLayout/AppLayout';
import { AppToolbar } from '../AppToolbar/AppToolbar';
import { Avatar } from '../Avatar/Avatar';
import { Button } from '../Button/Button';
import { IconButton } from '../IconButton/IconButton';
import { Input } from '../Input/Input';
import { Checkbox } from '../Checkbox/Checkbox';

const meta = {
  title: 'Components/Drawer',
  component: Drawer,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    title: { control: 'text' },
    description: { control: 'text' },
    side: {
      control: 'select',
      options: ['left', 'right', 'top', 'bottom'],
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
    },
    dismissible: {
      control: 'boolean',
    },
    modal: {
      control: 'boolean',
    },
    layout: {
      control: 'select',
      options: ['flush', 'floating'],
    },
  },
  args: {
    open: false,
    onOpenChange: () => {},
    title: 'Drawer title',
  },
} satisfies Meta<typeof Drawer>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Trigger + drawer wrapper so stories are openable. `renderFooter` receives a
 * `close` callback so footer actions can dismiss even when `dismissible` is off.
 */
const DrawerDemo = ({
  triggerLabel = 'Open drawer',
  renderFooter,
  ...props
}: Omit<React.ComponentProps<typeof Drawer>, 'open' | 'onOpenChange' | 'footer'> & {
  triggerLabel?: string;
  renderFooter?: (close: () => void) => React.ReactNode;
}) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button label={triggerLabel} variant="secondary" onClick={() => setOpen(true)} />
      <Drawer
        {...props}
        open={open}
        onOpenChange={setOpen}
        footer={renderFooter?.(() => setOpen(false))}
      />
    </>
  );
};

export const Default: Story = {
  render: (args) => (
    <DrawerDemo {...args} title="Order details" description="Everything about order #10482.">
      <p style={{ margin: 0 }}>
        The drawer body scrolls independently, so long content never pushes the
        header or footer out of view.
      </p>
    </DrawerDemo>
  ),
  /* The panel's data-state follows the open state, so a consumer can style
     and test it without reading the modifier class. */
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Open drawer' }));
    const panel = await within(document.body).findByRole('dialog');
    await expect(panel).toHaveAttribute('data-state', 'open');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(panel).toHaveAttribute('data-state', 'closed'));
  },
};

export const Left: Story = {
  render: (args) => (
    <DrawerDemo {...args} side="left" title="Navigation" triggerLabel="Open from left">
      <p style={{ margin: 0 }}>A left-anchored drawer suits navigation on narrow screens.</p>
    </DrawerDemo>
  ),
};

export const Top: Story = {
  render: (args) => (
    <DrawerDemo {...args} side="top" title="Announcement" triggerLabel="Open from top">
      <p style={{ margin: 0 }}>Top and bottom drawers are sized by viewport height.</p>
    </DrawerDemo>
  ),
};

export const Bottom: Story = {
  render: (args) => (
    <DrawerDemo {...args} side="bottom" title="Quick actions" triggerLabel="Open from bottom">
      <p style={{ margin: 0 }}>A bottom sheet is the familiar mobile pattern.</p>
    </DrawerDemo>
  ),
};

export const WithFooter: Story = {
  render: (args) => (
    <DrawerDemo
      {...args}
      title="Filters"
      description="Narrow the results list."
      renderFooter={(close) => (
        <>
          <Button label="Reset" variant="secondary" onClick={close} />
          <Button label="Apply" variant="primary" onClick={close} />
        </>
      )}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <Input label="Search" placeholder="Keyword…" />
        <Checkbox label="In stock only" />
        <Checkbox label="On sale" />
        <Checkbox label="Free shipping" />
      </div>
    </DrawerDemo>
  ),
};

/** A mark before the title, for a panel about one company or person: the description sits under the title, never under the mark. */
export const WithMedia: Story = {
  render: (args) => (
    <DrawerDemo {...args} title="Northwind" description="Wholesale, customer since 2024" media={<Avatar name="Northwind" size="lg" />} triggerLabel="Open customer">
      <p style={{ margin: 0 }}>Six orders this year.</p>
    </DrawerDemo>
  ),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Open customer' }));
    const panel = within(document.body);
    const title = (await panel.findByRole('heading', { name: 'Northwind' })).getBoundingClientRect();
    const words = panel.getByText('Wholesale, customer since 2024').getBoundingClientRect();
    await expect(Math.abs(title.left - words.left)).toBeLessThanOrEqual(1);
  },
};

/**
 * A logo in place of the title text: `heading` draws it, and `title` still
 * names the dialog from a visually hidden heading.
 */
export const WithHeading: Story = {
  render: (args) => (
    <DrawerDemo
      {...args}
      side="start"
      size="sm"
      title="Menu"
      triggerLabel="Open menu"
      heading={
        <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--gap-200)', fontWeight: 600 }}>
          <span className="material-symbols-rounded" aria-hidden="true">
            deployed_code
          </span>
          Acme
        </span>
      }
    >
      <p style={{ margin: 0 }}>The dialog is still named Menu for assistive tech.</p>
    </DrawerDemo>
  ),
};

export const Small: Story = {
  render: (args) => (
    <DrawerDemo {...args} size="sm" title="Small drawer" triggerLabel="Open small">
      <p style={{ margin: 0 }}>320px wide — enough for a compact detail panel.</p>
    </DrawerDemo>
  ),
};

export const Large: Story = {
  render: (args) => (
    <DrawerDemo {...args} size="lg" title="Large drawer" triggerLabel="Open large">
      <p style={{ margin: 0 }}>560px wide — room for forms or side-by-side content.</p>
    </DrawerDemo>
  ),
};

export const LongContent: Story = {
  render: (args) => (
    <DrawerDemo
      {...args}
      title="Activity log"
      renderFooter={(close) => <Button label="Close" variant="secondary" onClick={close} />}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {Array.from({ length: 30 }, (_, i) => (
          <p key={i} style={{ margin: 0 }}>
            Event {i + 1} — the body scrolls while the header and footer stay put.
          </p>
        ))}
      </div>
    </DrawerDemo>
  ),
};

export const NonDismissible: Story = {
  render: (args) => (
    <DrawerDemo
      {...args}
      title="Finish setup"
      description="Complete these steps before continuing."
      dismissible={false}
      triggerLabel="Open non-dismissible"
      renderFooter={(close) => <Button label="Done" variant="primary" onClick={close} />}
    >
      <p style={{ margin: 0 }}>
        ESC, the scrim, and the close button are all disabled — the footer action is
        the only way out.
      </p>
    </DrawerDemo>
  ),
};

/**
 * `initialFocus` names where focus lands on open, so a filter drawer starts
 * in its search field instead of on the close button.
 */
export const InitialFocus: Story = {
  render: function InitialFocusStory(args) {
    const fieldRef = React.useRef<HTMLInputElement>(null);
    return (
      <DrawerDemo {...args} title="Filter orders" triggerLabel="Open filters" initialFocus={fieldRef}>
        <Input ref={fieldRef} label="Search customers" />
      </DrawerDemo>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Open filters' }));
    const field = await within(document.body).findByRole('textbox', { name: 'Search customers' });
    await waitFor(() => expect(field).toHaveFocus());
    await userEvent.keyboard('{Escape}');
  },
};

/**
 * `layout="floating"` holds the panel off every edge as a raised card. It
 * is still modal here: the scrim, the focus trap and the scroll lock stay.
 */
export const Floating: Story = {
  render: (args) => (
    <DrawerDemo {...args} layout="floating" title="Order details" triggerLabel="Open floating">
      <p style={{ margin: 0 }}>The same drawer, held off the edge by the shell's float gap.</p>
    </DrawerDemo>
  ),
};

const records = ['Northwind order', 'Contoso renewal', 'Fabrikam refund'];

const NonModalDemo = () => {
  const [record, setRecord] = useState(records[0]);
  const [open, setOpen] = useState(false);
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--gap-200)' }}>
        {records.map((name) => (
          <Button
            key={name}
            label={name}
            variant="secondary"
            onClick={() => {
              setRecord(name);
              setOpen(true);
            }}
          />
        ))}
      </div>
      <Drawer
        open={open}
        onOpenChange={setOpen}
        modal={false}
        layout="floating"
        size="sm"
        title={record}
        description="The list beside this panel stays live."
      >
        <p style={{ margin: 0 }}>Choose another row to follow it here, or press Escape to close.</p>
      </Drawer>
    </>
  );
};

/** Part of the app shell: the page gives it room under the bar, and Escape gives it back. */
export const Docked: Story = {
  args: { title: 'Trailhead signs', description: 'Ready for review', open: false, onOpenChange: () => {} },
  parameters: { layout: 'fullscreen' },
  render: function DockedStory() {
    const [open, setOpen] = useState(false);
    return (
      <AppLayout theme="inherit" sections={[{ items: [{ key: 'work', icon: 'task_alt', label: 'Work' }] }]} activeKey="work" toolbar={<AppToolbar onSearch={() => {}} />}>
        <div>
          <Button label="Open the details" onClick={() => setOpen(true)} />
        </div>
        <Drawer open={open} onOpenChange={setOpen} layout="docked" title="Trailhead signs" description="Ready for review" actions={<IconButton size="compact" variant="tertiary" tone="neutral" icon="open_in_full" label="Open the full page" />}>
          Twelve new signs for the north trail.
        </Drawer>
      </AppLayout>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const opener = canvas.getByRole('button', { name: 'Open the details' });
    await userEvent.click(opener);
    const panel = await canvas.findByRole('dialog', { name: 'Trailhead signs' });
    await expect(panel).not.toHaveAttribute('aria-modal');
    await expect(panel.closest('.ds-app-layout__seat')).not.toBeNull();
    /* The header's own controls come before the close, which still takes first focus. */
    await expect(within(panel).getByRole('button', { name: 'Open the full page' })).toBeVisible();
    await expect(within(panel).getByRole('button', { name: 'Close drawer' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(panel).toHaveAttribute('data-state', 'closed'));
    await expect(opener).toHaveFocus();
  },
};

/** Where the page cannot spare the panel's own width, the panel narrows with the room and covers none of the page. */
export const DockedNarrowsWithRoom: Story = {
  args: { title: 'Trailhead signs', open: true, onOpenChange: () => {} },
  parameters: { layout: 'fullscreen' },
  render: () => (
    /* A 1060px host: beside the folded rail the page keeps its 576px, which leaves the panel less than its own 420px. */
    <div style={{ inlineSize: 1060 }}>
      <AppLayout theme="inherit" defaultExpanded={false} sections={[{ items: [{ key: 'work', icon: 'task_alt', label: 'Work' }] }]} activeKey="work" toolbar={<AppToolbar onSearch={() => {}} />}>
        <div>The page</div>
        <Drawer open onOpenChange={() => {}} layout="docked" title="Trailhead signs">
          Twelve new signs for the north trail.
        </Drawer>
      </AppLayout>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const panel = await canvas.findByRole('dialog', { name: 'Trailhead signs' });
    const seat = panel.closest<HTMLElement>('.ds-app-layout__seat')!;
    const page = canvasElement.querySelector<HTMLElement>('.ds-app-layout__scroller')!;
    await waitFor(() => {
      const width = panel.getBoundingClientRect().width;
      /* Narrower than its own width, never under the small one. */
      expect(width).toBeLessThan(420);
      expect(width).toBeGreaterThanOrEqual(320);
      /* It fills its seat exactly, so it laps nothing. */
      expect(Math.abs(width - seat.getBoundingClientRect().width)).toBeLessThan(1);
      expect(Math.round(page.getBoundingClientRect().width)).toBeGreaterThanOrEqual(576);
      expect(seat.getBoundingClientRect().left).toBeGreaterThanOrEqual(page.getBoundingClientRect().right - 1);
    });
  },
};

const TightShell = () => {
  const [open, setOpen] = useState(false);
  return (
    /* 1060px: room for the page and the panel beside a folded rail, and not beside an expanded one. */
    <div style={{ inlineSize: 1060, maxInlineSize: '100%' }}>
      <AppLayout theme="inherit" sections={[{ items: [{ key: 'work', icon: 'task_alt', label: 'Work' }] }]} activeKey="work" toolbar={<AppToolbar onSearch={() => {}} />}>
        <Button label="Open signs" onClick={() => setOpen(true)} />
        <Drawer open={open} onOpenChange={setOpen} layout="docked" title="Trailhead signs">
          Twelve new signs for the north trail.
        </Drawer>
      </AppLayout>
    </div>
  );
};

/** Where the page and the panel do not fit beside an expanded rail, the rail folds first and comes back when the panel closes. One the reader opens again by hand stays open. */
export const DockedFoldsTheRail: Story = {
  args: { title: 'Trailhead signs', open: false, onOpenChange: () => {} },
  parameters: { layout: 'fullscreen' },
  render: () => <TightShell />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const shell = canvasElement.querySelector<HTMLElement>('.ds-app-layout')!;
    const rail = (expanded: boolean) => waitFor(() => expect(shell.classList.contains('ds-app-layout--expanded')).toBe(expanded));
    /* Closed once the seat has given its room back: a panel opened again within the same frame was never closed to the shell. */
    const close = async () => {
      await userEvent.click(within(await canvas.findByRole('dialog')).getByRole('button', { name: /close/i }));
      await waitFor(() => expect(canvasElement.querySelector<HTMLElement>('.ds-app-layout__seat')!.offsetWidth).toBe(0));
      await new Promise((resolve) => setTimeout(resolve, 100));
    };
    await rail(true);
    await userEvent.click(canvas.getByRole('button', { name: 'Open signs' }));
    await rail(false);
    const panel = await canvas.findByRole('dialog', { name: 'Trailhead signs' });
    const page = canvasElement.querySelector<HTMLElement>('.ds-app-layout__scroller') ?? canvasElement.querySelector<HTMLElement>('.ds-app-layout__main')!;
    await waitFor(() => expect(panel.getBoundingClientRect().left).toBeGreaterThanOrEqual(page.getBoundingClientRect().right - 1));
    await close();
    await rail(true);
    await userEvent.click(canvas.getByRole('button', { name: 'Open signs' }));
    await rail(false);
    await userEvent.click(canvas.getAllByRole('button', { name: 'Expand sidebar' })[0]);
    await rail(true);
    await new Promise((resolve) => setTimeout(resolve, 400));
    await rail(true);
    await close();
    /* A chat dragged wider settles when its grip is let go, which resizes nothing itself. */
    const host = shell.parentElement!;
    host.style.inlineSize = '1190px';
    await userEvent.click(canvas.getByRole('button', { name: 'Open signs' }));
    await new Promise((resolve) => setTimeout(resolve, 400));
    await rail(true);
    document.documentElement.setAttribute('data-chat-resizing', '');
    host.style.inlineSize = '1060px';
    await new Promise((resolve) => setTimeout(resolve, 400));
    await rail(true);
    document.documentElement.removeAttribute('data-chat-resizing');
    await rail(false);
    await close();
  },
};

/** On a phone a docked panel is a page of its own: the whole screen, edge to edge, with focus held inside it. */
export const DockedOnAPhone: Story = {
  args: { title: 'Trailhead signs', open: false, onOpenChange: () => {} },
  parameters: { layout: 'fullscreen' },
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  render: () => <TightShell />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Open signs' }));
    const panel = await within(document.body).findByRole('dialog', { name: 'Trailhead signs' });
    expect(panel).toHaveAttribute('aria-modal', 'true');
    await waitFor(() => {
      const box = panel.getBoundingClientRect();
      expect([Math.round(box.left), Math.round(box.top), Math.round(box.width), Math.round(box.height)]).toEqual([0, 0, window.innerWidth, window.innerHeight]);
      expect(panel.contains(document.activeElement)).toBe(true);
    });
    /* The page it covers is out of reach of a screen reader too, though the panel stands inside the same shell. */
    const opener = canvas.getByRole('button', { name: 'Open signs', hidden: true });
    expect(opener.closest('[inert]')).not.toBeNull();
    expect(panel.closest('[inert]')).toBeNull();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Open signs' })).toHaveFocus());
  },
};

/**
 * `modal={false}` leaves the page live beside the panel: no scrim, no focus
 * trap, and a press outside never closes it. The detail view of a list,
 * where the next row opens without closing the panel first.
 */
/* A panel whose content links on: a client, then one of its orders. The trail's links open their record in the panel rather than leaving the page. */
const TRAIL_RECORDS: Record<string, { title: string; next?: string }> = {
  '#northwind': { title: 'Northwind', next: '#order-10482' },
  '#order-10482': { title: 'Order 10482' },
};

/* A crumb is a link to its record; pressed plainly, it steps into it in the panel. */
const TrailStepContext = React.createContext<(href: string) => void>(() => {});
const TrailLink = ({ href, onClick, ...rest }: React.ComponentPropsWithRef<'a'> & { href: string }) => {
  const into = React.useContext(TrailStepContext);
  return (
    <a
      {...rest}
      href={href}
      onClick={(event) => {
        onClick?.(event);
        event.preventDefault();
        into(href);
      }}
    />
  );
};

const BreadcrumbDemo = () => {
  const { trail, current, open, into, close } = useTrail<string>();
  const shown = TRAIL_RECORDS[current ?? '#northwind'];
  return (
    <TrailStepContext.Provider value={into}>
      <Button label="Northwind" variant="secondary" onClick={() => open('#northwind')} />
      <Drawer
        open={current !== null}
        onOpenChange={(next) => !next && close()}
        modal={false}
        layout="floating"
        size="sm"
        title={shown.title}
        breadcrumb={trailCrumbs(trail, { label: (href) => TRAIL_RECORDS[href].title, href: (href) => href })}
        linkComponent={TrailLink}
      >
        {shown.next ? <Button label={TRAIL_RECORDS[shown.next].title} variant="secondary" onClick={() => into(shown.next!)} /> : <p style={{ margin: 0 }}>The trail above leads back.</p>}
      </Drawer>
    </TrailStepContext.Provider>
  );
};

/** `breadcrumb` is the way the reader came through the panel, at the start of its header's row of buttons; a crumb steps back. */
export const WithBreadcrumb: Story = {
  render: () => <BreadcrumbDemo />,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Northwind' }));
    const panel = await within(document.body).findByRole('dialog');
    // One record: no trail yet.
    await expect(within(panel).queryByRole('navigation')).toBeNull();
    await userEvent.click(within(panel).getByRole('button', { name: 'Order 10482' }));
    await expect(panel).toHaveAccessibleName('Order 10482');
    const trail = within(panel).getByRole('navigation', { name: 'Panel breadcrumb' });
    await expect(within(trail).getByText('Order 10482')).toHaveAttribute('aria-current', 'page');
    // A crumb steps back, and the trail of one is gone again.
    await userEvent.click(within(trail).getByRole('link', { name: 'Northwind' }));
    await expect(panel).toHaveAccessibleName('Northwind');
    await expect(within(panel).queryByRole('navigation')).toBeNull();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(panel).toHaveAttribute('data-state', 'closed'));
  },
};

export const NonModal: Story = {
  render: () => <NonModalDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Northwind order' }));
    const panel = await within(document.body).findByRole('dialog');
    await expect(panel).not.toHaveAttribute('aria-modal');
    await expect(panel).toHaveAccessibleName('Northwind order');
    // Focus moves into the panel on open.
    await waitFor(() => expect(panel.contains(document.activeElement)).toBe(true));
    // The page beside it is still live, and pressing it does not close the panel.
    await userEvent.click(canvas.getByRole('button', { name: 'Contoso renewal' }));
    await expect(panel).toHaveAccessibleName('Contoso renewal');
    await expect(panel).toHaveAttribute('data-state', 'open');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(panel).toHaveAttribute('data-state', 'closed'));
    // Focus the reader put on the page stays where they put it.
    await expect(canvas.getByRole('button', { name: 'Contoso renewal' })).toHaveFocus();
  },
};
