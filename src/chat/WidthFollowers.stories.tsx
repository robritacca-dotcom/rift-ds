import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';
import { AppLayout } from '../components/AppLayout/AppLayout';
import { ChatLauncher } from './ChatLauncher';
import { ChatProvider } from './ChatProvider';

/**
 * The docked chat's edge, dragged. What a page sizes from `--ds-chat-width`
 * follows the edge without `<html>` being written until the grip is let go
 * (src/chat/widthFollowers.ts), so a drag never restyles the whole page.
 */
const meta: Meta<typeof ChatLauncher> = {
  title: 'Chat/ChatLauncher/Edge drag',
  component: ChatLauncher,
  parameters: {
    layout: 'fullscreen',
    viewport: { options: { dock: { name: 'Dock', styles: { width: '1600px', height: '900px' } } } },
  },
  globals: { viewport: { value: 'dock' } },
};
export default meta;

const reply = async function* () {
  yield { type: 'done' as const };
};

/** An app shell, a notice of the host's own kept clear of the panel through a property made from the width, and both held to the edge mid-drag. */
export const FollowsTheEdge: StoryObj<typeof ChatLauncher> = {
  render: () => (
    <ChatProvider transport={reply} followups={false} feedback={false}>
      <style>{`:root { --notice-clear: calc(var(--ds-chat-width) + 40px); } .edge-notice { position: fixed; bottom: 20px; right: var(--notice-clear); }`}</style>
      <AppLayout theme="inherit" logoText="Acme" sections={[{ items: [{ key: 'home', label: 'Home', icon: 'home' }] }]} activeKey="home">
        <p style={{ margin: 0 }}>The page.</p>
      </AppLayout>
      <p className="edge-notice">Saved</p>
      <ChatLauncher label="Ask Acme" widget={{ closeEnabled: true }} />
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Ask Acme' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Close chat' })).toBeInTheDocument(), { timeout: 4000 });
    const root = document.documentElement;
    if (root.getAttribute('data-chat') !== 'docked') return;
    const find = (selector: string) => canvasElement.ownerDocument.querySelector<HTMLElement>(selector)!;
    const panel = find('.ds-chat-launcher__panel');
    const measured = () => ({
      panel: panel.getBoundingClientRect().left,
      page: find('.ds-app-layout__main').getBoundingClientRect().right,
      notice: find('.edge-notice').getBoundingClientRect().right,
    });
    const edges = () => {
      const now = measured();
      return { panel: Math.round(now.panel), page: Math.round(now.page), notice: Math.round(now.notice) };
    };
    // Held to the unrounded edges: the tail of the opening transition moves a
    // fraction of a pixel between two reads, which rounds the same both times
    // and then lands a pixel away.
    const settled = async () => {
      let last = '';
      await waitFor(() => {
        const now = JSON.stringify(measured());
        const same = now === last;
        last = now;
        expect(same).toBe(true);
      }, { timeout: 4000, interval: 120 });
      return edges();
    };
    const rest = await settled();
    const grip = find('.ds-chat-launcher__dock-handle');
    const pointer = (clientX: number) => ({ clientX, clientY: 400, pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1 });
    const written = () => root.style.getPropertyValue('--ds-chat-width');
    const before = written();

    fireEvent.pointerDown(grip, pointer(1000));
    fireEvent.pointerMove(grip, pointer(940));
    const held = edges();
    await expect(held).toEqual({ panel: rest.panel - 60, page: rest.page - 60, notice: rest.notice - 60 });
    await expect(written()).toBe(before);

    fireEvent.pointerUp(grip, pointer(940));
    await expect(written()).not.toBe(before);
    await expect(await settled()).toEqual(held);
    await expect(find('.edge-notice').style.right).toBe('');

    // Closed under a held grip, the drag lets go of everything it moved.
    fireEvent.pointerDown(grip, pointer(940));
    fireEvent.pointerMove(grip, pointer(920));
    panel.querySelector<HTMLElement>('button')?.focus();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(root.hasAttribute('data-chat-resizing')).toBe(false));
    await expect(find('.edge-notice').style.right).toBe('');
    root.style.removeProperty('--ds-chat-width');
  },
};
