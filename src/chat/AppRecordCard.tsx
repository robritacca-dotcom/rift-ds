'use client';

/**
 * One record on a card, for a question about it: its name, what is on file
 * for it, and the way to its page. It is the chat's shared card (MessageCard)
 * over the app's own facts, so it reads as every other card does. A host that
 * draws a kind of record its own way passes a renderer for
 * `APP_RECORD_CARD_KIND` and falls back to this for the rest; `children`
 * and `actions` let it keep this shell and fill it differently.
 */

import { Button } from '../components/Button/Button';
import { DescriptionList } from '../components/DescriptionList/DescriptionList';
import { MessageCard } from '../components/MessageCard/MessageCard';
import type { AppRecordCard as AppRecordCardData } from '../app/tools';
import { useGoTo } from './useSay';

export interface AppRecordCardProps {
  /** The record, as the server sent it. */
  record: AppRecordCardData;
  /** A Material Symbol at the title's end. */
  icon?: string;
  /** The line under the title. The kind of record when left out: "Patient". */
  description?: string;
  /** In place of the record's facts: the host's own body for this kind. */
  children?: React.ReactNode;
  /** Buttons beside the way to its page. Each is the person speaking: it sends a message. */
  actions?: React.ReactNode;
  /** The words on the way to the record's page. */
  openLabel?: string;
  /** What the press is said as, given the record's name. */
  sayOpen?: (name: string) => string;
}

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** One record on a card: what is on file, and the way to its page. */
export function AppRecordCard({ record, icon, description, children, actions, openLabel = 'Open', sayOpen = (name) => `Open ${name}` }: AppRecordCardProps) {
  const goTo = useGoTo();
  const { opens } = record;
  return (
    <MessageCard
      title={record.title}
      description={description ?? sentence(record.one)}
      icon={icon}
      actions={
        opens || actions ? (
          <>
            {actions}
            {opens ? <Button variant="tertiary" tone="neutral" size="compact" iconRight="arrow_forward" label={openLabel} onClick={() => void goTo(opens, sayOpen(record.title))} /> : null}
          </>
        ) : undefined
      }
    >
      {children ?? <DescriptionList size="compact" layout="inline" dividers items={record.facts.map((fact) => ({ term: fact.label, details: fact.value }))} />}
    </MessageCard>
  );
}
