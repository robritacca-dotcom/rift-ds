'use client';

/**
 * The stateful pieces behind the demo's card renderers: a tool call (one
 * that can be retried in place, for a host that wants that), an interrupt
 * card, a chart card, and a stack of cards landing as one. demo-cards.tsx
 * maps kinds onto them.
 */
import { useEffect, useState } from 'react';
import { Button } from '../components/Button/Button';
import { AreaChart } from '../components/Chart/AreaChart';
import { BarChart } from '../components/Chart/BarChart';
import { CodeBlock } from '../components/CodeBlock/CodeBlock';
import { InterruptCard, type InterruptCardOption } from '../components/InterruptCard/InterruptCard';
import { MessageCard } from '../components/MessageCard/MessageCard';
import { ToolCall } from '../components/ToolCall/ToolCall';
import { useChatWidget, type ChatCardRenderers } from './context';
import { DemoBoard } from './DemoWelcome';
import type { ChatCard } from './types';
import { MOTION_DEMO_RETRY_RUN_MS } from '../tokens/motion';

export interface DemoChartCard {
  type: 'area' | 'bar';
  title: string;
  meta?: string;
  data: Record<string, string | number>[];
  xKey: string;
  yKey: string;
  label: string;
}

export interface DemoToolCallCard {
  name: string;
  summary: string;
  status: 'success' | 'error' | 'running';
  duration?: string;
  args?: string;
  /** The error can be retried in place; the retry runs for a beat and lands as a success. */
  retryable?: boolean;
}

export interface DemoInterruptCard {
  title: string;
  description: string;
  options: (Pick<InterruptCardOption, 'value' | 'label' | 'answeredLabel' | 'answeredVariant'> & {
    variant: 'primary' | 'secondary';
  })[];
}

/** Several cards landing as one turn's stack. */
export interface DemoStackCard {
  items: ChatCard[];
}

/* A schedule timing, not an animation: how long the staged retry "runs"
   before it lands. */
const RETRY_RUN_MS = MOTION_DEMO_RETRY_RUN_MS;

export function DemoToolCall({ card }: { card: DemoToolCallCard }) {
  const [status, setStatus] = useState(card.status);
  useEffect(() => {
    if (status !== 'running' || !card.retryable) return;
    const timer = setTimeout(() => setStatus('success'), RETRY_RUN_MS);
    return () => clearTimeout(timer);
  }, [status, card.retryable]);
  return (
    <ToolCall
      name={card.name}
      summary={card.summary}
      status={status}
      duration={status === 'running' ? undefined : card.duration}
      actions={
        card.retryable && status === 'error' ? (
          <Button label="Retry" iconLeft="refresh" variant="secondary" size="compact" onClick={() => setStatus('running')} />
        ) : undefined
      }
    >
      {card.args ? <CodeBlock code={card.args} language="json" /> : undefined}
    </ToolCall>
  );
}

export function DemoInterrupt({ card }: { card: DemoInterruptCard }) {
  const [value, setValue] = useState<string | undefined>(undefined);
  return (
    <InterruptCard
      title={card.title}
      description={card.description}
      options={card.options}
      value={value}
      onValueChange={setValue}
    />
  );
}

export function DemoChart({ card }: { card: DemoChartCard }) {
  const chart =
    card.type === 'area' ? (
      <AreaChart data={card.data} xKey={card.xKey} series={[{ dataKey: card.yKey, label: card.label }]} height={150} />
    ) : (
      <BarChart data={card.data} xKey={card.xKey} yKey={card.yKey} dataLabel={card.label} height={150} />
    );
  return <MessageCard media={chart} title={card.title} meta={card.meta} />;
}

export function DemoStack({ card, renderers }: { card: DemoStackCard; renderers: ChatCardRenderers }) {
  return (
    <div className="ds-chat-demo__stack">
      {card.items.map((item, index) => {
        const render = renderers[item.kind];
        return render ? <div key={index}>{render(item.data)}</div> : null;
      })}
    </div>
  );
}

/** The dashboard's rows ask the chat, like the welcome board's. */
export function DemoDashboardArtifact() {
  const { send } = useChatWidget();
  return (
    <div className="ds-chat-demo__artifact-board">
      <DemoBoard onAsk={(prompt) => send(prompt)} />
    </div>
  );
}
