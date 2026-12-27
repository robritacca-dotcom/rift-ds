'use client';

/**
 * The cards the chat draws with nothing registered: one kind for each of the
 * library's AI cards, so a tool on the server returns `{ card: { kind, data } }`
 * and the reply shows it. Each kind is the card's own props as JSON:
 *
 *   chat-readout    ActionReadout   what changed, as a record: a title over facts, or several in order
 *   chat-plan       AgentPlan       the steps of a longer task, and where each has got to
 *   chat-sources    SourceTrail     what was read to answer: pages, files, records
 *   chat-tool-call  ToolCall        one tool's run, its summary and what it returned
 *   chat-usage      UsageCard       budgets and limits, as meters
 *   chat-message    MessageCard     a titled card for anything else: a link, a result, a summary
 *   chat-interrupt  InterruptCard   a decision that stops the run, whose answer is said as the person's message
 *
 * A change to a record, a page opened, a control set and a chart have cards of
 * their own (rift-ds/app). A host's `renderers` come after these, so one of the
 * same kind replaces it. Loaded with the first card of a kind here.
 */

import { useState } from 'react';
import { ActionReadout, type ActionReadoutProps } from '../components/ActionReadout/ActionReadout';
import { AgentPlan, type AgentPlanProps } from '../components/AgentPlan/AgentPlan';
import { InterruptCard, type InterruptCardOption } from '../components/InterruptCard/InterruptCard';
import { MessageCard } from '../components/MessageCard/MessageCard';
import { SourceTrail, type SourceTrailProps } from '../components/SourceTrail/SourceTrail';
import { ToolCall, type ToolCallStatus } from '../components/ToolCall/ToolCall';
import { UsageCard, type UsageCardProps } from '../components/UsageCard/UsageCard';
import { useSay } from './useSay';

const list = <T,>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);
const text = (value: unknown): string | undefined => (typeof value === 'string' && value ? value : undefined);

/** What each built-in kind takes, as its tool sends it. */
export interface ChatCardData {
  'chat-readout': Pick<ActionReadoutProps, 'facts' | 'steps'> & { title: string; icon?: string };
  'chat-plan': Pick<AgentPlanProps, 'steps' | 'title'>;
  'chat-sources': Pick<SourceTrailProps, 'title'> & { items: { title: string; href?: string; icon?: string; detail?: string }[] };
  'chat-tool-call': { name: string; status?: ToolCallStatus; summary?: string; duration?: string; detail?: string };
  'chat-usage': Pick<UsageCardProps, 'items' | 'title' | 'subtitle'>;
  'chat-message': { title?: string; description?: string; meta?: string; icon?: string };
  'chat-interrupt': { title: string; description?: string; icon?: string; options: InterruptCardOption[] };
}

/** The built-in card kinds. */
export type ChatCardKind = keyof ChatCardData;

/* A decision that stops the run. The answer is the person speaking: it is sent as their message, and the card keeps it. */
function Interrupt({ title, description, icon, options }: ChatCardData['chat-interrupt']) {
  const say = useSay();
  const [value, setValue] = useState<string | undefined>(undefined);
  return (
    <InterruptCard
      title={title}
      description={description}
      icon={icon}
      options={list<InterruptCardOption>(options)}
      value={value}
      onValueChange={(picked) => {
        setValue(picked);
        say(list<InterruptCardOption>(options).find((option) => option.value === picked)?.label ?? picked);
      }}
    />
  );
}

/** One built-in card, by its kind. */
export function ChatCardOfKind({ kind, data }: { kind: ChatCardKind; data: unknown }) {
  const given = (typeof data === 'object' && data !== null ? data : {}) as Record<string, unknown>;
  switch (kind) {
    case 'chat-readout':
      return <ActionReadout title={text(given.title) ?? ''} icon={text(given.icon)} facts={list(given.facts)} steps={given.steps ? list(given.steps) : undefined} />;
    case 'chat-plan':
      return <AgentPlan title={text(given.title)} steps={list(given.steps)} />;
    case 'chat-sources':
      return <SourceTrail title={text(given.title)} items={list(given.items)} />;
    case 'chat-tool-call':
      return (
        <ToolCall name={text(given.name) ?? ''} status={(text(given.status) as ToolCallStatus | undefined) ?? 'success'} summary={text(given.summary)} duration={text(given.duration)}>
          {text(given.detail)}
        </ToolCall>
      );
    case 'chat-usage':
      return <UsageCard title={text(given.title)} subtitle={text(given.subtitle)} items={list(given.items)} />;
    case 'chat-message':
      return <MessageCard title={text(given.title)} description={text(given.description)} meta={text(given.meta)} icon={text(given.icon)} />;
    case 'chat-interrupt':
      return <Interrupt title={text(given.title) ?? ''} description={text(given.description)} icon={text(given.icon)} options={list(given.options)} />;
  }
}
