'use client';

/**
 * Connects an outside agent over MCP: name it, and take the command that adds it.
 * The key is shown once, as it is made, and acts for the person who made it within
 * what they allow that agent. This file is yours.
 */

import { useState } from 'react';
import { Banner } from 'rift-ds/components/Banner/Banner';
import { Button } from 'rift-ds/components/Button/Button';
import { CodeBlock } from 'rift-ds/components/CodeBlock/CodeBlock';
import { Dialog } from 'rift-ds/components/Dialog/Dialog';
import { Input } from 'rift-ds/components/Input/Input';
import { Stack } from 'rift-ds/components/Stack/Stack';
import { useApp, type AppAgent } from 'rift-ds/app/client';

/** Where the app's MCP route is mounted, unless `mcpPath` names another. */
const MCP_PATH = '/api/mcp';

const commandFor = (app: string, key: string, path: string) =>
  `claude mcp add --transport http ${app.toLowerCase().replace(/[^a-z0-9]+/g, '-')} ${window.location.origin}${path} --header "Authorization: Bearer ${key}"`;

/** The button, and its dialog. `onConnected` is called with the agent's id once its key has been taken. */
export function ConnectAgent({ agent, onConnected, mcpPath = MCP_PATH }: { /** A disconnected agent to connect again, with a new key. */ agent?: AppAgent; onConnected?: (id: string) => void; /** The path of the app's MCP route, when it is mounted somewhere other than /api/mcp. */ mcpPath?: string }) {
  const { state, connectAgent } = useApp();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(agent?.name ?? 'Claude');
  const [made, setMade] = useState<{ id: string; key: string } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const key = made?.key;
  const connect = () => connectAgent(name, agent ? { agent: agent.id } : {}).then(setMade, (error: Error) => setProblem(error.message));
  const close = () => {
    setOpen(false);
    setMade(null);
    setProblem(null);
    if (made) onConnected?.(made.id);
  };
  return (
    <>
      {/* Connected again, the agent needs no button, and the dialog stays until its key is taken. */}
      {agent?.status === 'connected' ? null : (
        <Button size="compact" iconLeft="add_link"
          label={agent ? 'Reconnect agent' : 'Connect an agent'}
          disabled={!state}
          onClick={() => {
            setOpen(true);
            if (agent) void connect();
          }}
        />
      )}
      <Dialog
        open={open}
        onOpenChange={(next) => !next && close()}
        size="lg"
        title={key || agent ? `${name} can connect` : 'Connect an agent'}
        description={key ? 'This key is shown once. Anyone who has it can act for you within your permissions.' : 'It can read what you can see, and make the changes you allow.'}
        footer={key ? <Button label="Done" onClick={close} /> : <Button label="Make a key" disabled={!name.trim()} onClick={() => void connect()} />}
      >
        <Stack gap="400">
          {problem ? <Banner variant="error" title={problem} /> : null}
          {key ? <CodeBlock code={commandFor(state?.name ?? 'app', key, mcpPath)} language="bash" showCopy /> : <Input label="Agent" helperText="What it is called on the activity log." value={name} onValueChange={setName} maxLength={60} />}
        </Stack>
      </Dialog>
    </>
  );
}
