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
import { DEFAULT_APP_CHANGE_COPY, type AppChangeCardCopy } from './changeCard';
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
  /** The words on the way to the record's page: a destination, with no verb in front. Defaults to the cards' own (`copy.open`), the record's name. */
  openLabel?: string;
  /** What the press is said as, given the record's name. Defaults to the cards' own (`copy.sayOpen`). */
  sayOpen?: (name: string) => string;
  /** The cards' shared words, as the change card takes them: the way to a page is said the same on every card. */
  copy?: Partial<AppChangeCardCopy>;
}

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** One record on a card: what is on file, and the way to its page. */
export function AppRecordCard({ record, icon, description, children, actions, copy, openLabel: openLabelProp, sayOpen: sayOpenProp }: AppRecordCardProps) {
  const words = { ...DEFAULT_APP_CHANGE_COPY, ...copy };
  const openLabel = openLabelProp ?? words.open(record.title);
  const sayOpen = sayOpenProp ?? words.sayOpen;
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
            {opens ? <Button variant="secondary" tone="neutral" size="compact" iconLeft="arrow_forward" label={openLabel} onClick={() => void goTo(opens, sayOpen(record.title))} /> : null}
          </>
        ) : undefined
      }
    >
      {children ?? <DescriptionList size="compact" layout="inline" dividers items={record.facts.map((fact) => ({ term: fact.label, details: fact.value }))} />}
    </MessageCard>
  );
}
