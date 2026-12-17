"use client";

/**
 * Fernwork Studio's actions on screen, every surface over the one action row
 * (lib/demos/studio/actions.ts) and the one dry run (lib/demos/studio/records.ts):
 *
 * - `StudioActionDialog`: the invoice page's own way in. Its form is drawn from
 *   the action's params (ParamForm), its readout says what will change before
 *   the person presses the verb, and the same validator refuses what it would.
 * - `StudioActionCard`: Rift AI's proposal, the action cycle of the Rift demo's
 *   order card (components/templates/MerchantSales/MerchantChat.tsx): planned
 *   again over the page as it is, Confirm sends the reader's own message and the
 *   reply opens with the record (`record`), Undo the same way back.
 * - `useStudioChangeToast`: the one toast a change lands with, whoever made it
 *   (ai-layer principle 8): its words, Show (the invoice it changed) and Undo.
 */

import React from "react";
import { useChatWidget, useTurnAwaiting } from "rift-ds/chat";
import { ActionCard } from "rift-ds/components/ActionCard/ActionCard";
import { ActionReadout } from "rift-ds/components/ActionReadout/ActionReadout";
import { Button } from "rift-ds/components/Button/Button";
import { Dialog } from "rift-ds/components/Dialog/Dialog";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Text } from "rift-ds/components/Text/Text";
import { STUDIO_CURRENCY, STUDIO_LOCALE } from "@/data/studio-ledger";
import { STUDIO_ACTIONS, type StudioActionId } from "@/lib/demos/studio/actions";
import { actionValues, type StudioReadout } from "@/lib/demos/studio/records";
import type { ParamValues } from "@/lib/demos/engine/params";
import { nextView } from "@/lib/demos/engine/table-change";
import { useChatChanges, type ChatRenderers, type OpenPage } from "@/components/templates/MerchantSales/MerchantChat";
import { useOrderChangeToast } from "@/components/templates/MerchantSales/orderToast";
import { ParamForm } from "../ParamForm";
import { useStudioRecords, type StudioCardState } from "./records";

export const STUDIO_PATH = "/demo/studio";
const invoicePath = (id: string) => `${STUDIO_PATH}/invoices/${id}`;

/** "this invoice" or "these 3 invoices", for the reader's confirmation. */
export const theseInvoices = (count: number) => (count === 1 ? "this invoice" : `these ${count} invoices`);
const named = (ids: string[]) => (ids.length === 1 ? ids[0] : `${ids.length} invoices`);
const factsOf = (readout: StudioReadout) => readout.facts.map(([label, value]) => ({ label, value }));

/* The invoices a change touched: one opens its own page; several, the Invoices table filtered to them. */
function showInvoices(openPage: OpenPage | null | undefined, ids: string[]) {
  if (!openPage || !ids.length) return;
  if (ids.length === 1) return openPage(invoicePath(ids[0]));
  openPage(
    `${STUDIO_PATH}/invoices`,
    (table) => table.applyView(nextView(table.view, { search: "", filters: [{ column: "invoice", operator: "isAnyOf", value: ids }], sorts: null, visibleColumns: null, pinnedColumns: null, grouping: [], density: null })),
    "invoices",
  );
}

/**
 * The toast a studio change lands with, from the page, Rift AI or an agent:
 * the change in words, Show, then Undo, which takes the change's own undo path.
 */
export function useStudioChangeToast(openPage?: OpenPage | null) {
  const { show, withdraw } = useOrderChangeToast();
  const notify = React.useCallback(
    ({ key, description, ids, onUndo, holdWhileAway }: { key?: string; description: string; ids: string[]; onUndo?: () => void; holdWhileAway?: boolean }) =>
      show({ key, description, holdWhileAway, onShow: openPage ? () => showInvoices(openPage, ids) : undefined, onUndo }),
    [show, openPage],
  );
  return { show: notify, withdraw };
}

/* ------------------------------------------------------------ the page */

/**
 * An action on one or more invoices from the page: the form its params ask
 * for, the readout of what it will do, and the verb. The person is the one
 * confirming, so pressing it makes the change, with a toast and Undo.
 */
export function StudioActionDialog({ action, ids, open, onOpenChange, openPage, size = "default" }: { action: StudioActionId; ids: string[]; open: boolean; onOpenChange: (open: boolean) => void; openPage?: OpenPage | null; size?: "default" | "compact" }) {
  const { today, ledger, propose, run } = useStudioRecords();
  const row = STUDIO_ACTIONS[action];
  const first = ledger.invoices.find((invoice) => invoice.id === ids[0]);
  const [values, setValues] = React.useState<ParamValues>(() => (first ? row.defaults(actionValues(first, today), today) : {}));
  const toast = useStudioChangeToast(openPage);
  const proposal = propose(action, ids, values);
  const problems = proposal.ok ? [] : proposal.problems;
  const ready = proposal.ok && proposal.ids.length > 0;

  const confirm = () => {
    const made = run(action, ids, values, "bar");
    if ("problems" in made) return;
    onOpenChange(false);
    toast.show({ key: made.change, description: `${made.readout.title}.`, ids: made.ids, onUndo: () => made.undo("bar") });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={`${row.label}: ${named(ids)}`}
      description={row.effect?.(ids.length)}
      footer={
        <>
          <Button variant="secondary" tone="neutral" size={size} label="Cancel" onClick={() => onOpenChange(false)} />
          <Button variant="primary" tone={row.destructive ? "destructive" : "default"} size={size} label={row.verb ?? row.label} disabled={!ready} onClick={confirm} />
        </>
      }
    >
      <Stack gap="400">
        {row.params ? <ParamForm spec={row.params} values={values} onValuesChange={setValues} problems={problems} currency={STUDIO_CURRENCY} locale={STUDIO_LOCALE} size={size} /> : null}
        {proposal.ok && proposal.ids.length ? <ActionReadout title={proposal.readout.title} facts={factsOf(proposal.readout)} /> : null}
        {proposal.ok && !proposal.ids.length ? <Text tier="paragraph-sm" tone="neutral">Nothing here can be changed this way now.</Text> : null}
      </Stack>
    </Dialog>
  );
}

/* ------------------------------------------------------------ the chat */

export type StudioCardData = { id: string; action: StudioActionId; ids: string[]; params: ParamValues; skipped?: Record<string, number>; open?: { title: string; path: string } };

/**
 * Rift AI's proposal of a studio change, as the library's ActionCard: planned
 * again over the page as it is now, so a change made in between is counted;
 * confirmed only by its Confirm, which runs the change through the same path
 * the page's own dialog takes.
 */
export function StudioActionCard({ id, action, ids, params, record = false, open }: StudioCardData & { record?: boolean }) {
  const records = useStudioRecords();
  const { cards, setCard, propose, run, markConfirmation, markUndo } = records;
  const { send, streaming } = useChatWidget();
  const chat = useChatChanges();
  const toast = useStudioChangeToast(chat?.openPage);
  /* A press made while the reply carrying this card still arrives waits for it to end: a press is never left unsaid. */
  const queued = React.useRef<string | null>(null);
  const say = (text: string) => {
    if (streaming) queued.current = text;
    else send(text);
  };
  React.useEffect(() => {
    if (streaming || queued.current === null) return;
    const text = queued.current;
    queued.current = null;
    send(text);
  }, [streaming, send]);

  const row = STUDIO_ACTIONS[action];
  const state = cards[id] as StudioCardState | undefined;
  const status = state?.status === "cancelled" ? "dismissed" : (state?.status ?? "proposed");
  useTurnAwaiting(status === "proposed", id);
  const proposal = status === "proposed" ? propose(action, ids, params) : null;
  const confirmed = state?.status === "confirmed" ? state : null;
  const title = `${row.label}: ${named(ids)}`;
  const facts = proposal?.ok && proposal.ids.length ? factsOf(proposal.readout) : confirmed ? factsOf(confirmed.readout) : undefined;
  /* A proposal the invoices have moved past since it was made says why, and offers no Confirm. */
  const stale = proposal && (!proposal.ok ? proposal.problems.join(" ") : !proposal.ids.length ? "These invoices have changed since, so nothing here would change now." : null);

  const undo = (made: { change: string }, ways: { withdrawToast: boolean }) => {
    const readout = records.undoChange(made.change, "chat");
    setCard(id, { status: "undone" });
    if (ways.withdrawToast) toast.withdraw(id);
    if (readout) chat?.stageCard({ kind: "studio-readout", data: readout });
    markUndo({ action, count: ids.length });
    say("Undo that change");
  };

  const goTo =
    open && confirmed && !record && chat?.openPage ? (
      <Button variant="primary" /* density: compact by design, an action on a chat card */ size="compact" label={`Go to ${open.title}`} onClick={() => showInvoices(chat.openPage, ids)} />
    ) : undefined;

  return (
    <ActionCard
      title={title}
      detail={stale ?? row.effect?.(ids.length)}
      facts={facts}
      actions={goTo}
      icon={row.icon}
      tone={row.destructive ? "destructive" : "default"}
      status={status}
      receipt={record && confirmed ? confirmed.readout.title : title}
      onConfirm={
        stale
          ? undefined
          : () => {
              const made = run(action, ids, params, "chat");
              if ("problems" in made) return;
              setCard(id, { status: "confirmed", change: made.change, readout: made.readout });
              /* The confirmation is the reader's own message: the reply opens with the record, and the request says it came from the card. */
              chat?.stageCard({ kind: "studio-record", data: { id, action, ids: made.ids, params } satisfies StudioCardData });
              markConfirmation({ action, count: made.ids.length, ids: made.ids });
              say(row.confirm(theseInvoices(made.ids.length)));
              toast.show({ key: id, description: `${made.readout.title}.`, ids: made.ids, onUndo: () => undo(made, { withdrawToast: false }) });
            }
      }
      onDismiss={() => {
        setCard(id, { status: "cancelled" });
        markUndo({ action, count: ids.length, dismissed: true });
        say(`No, leave ${theseInvoices(ids.length)} as ${ids.length === 1 ? "it is" : "they are"}`);
      }}
      onUndo={record && confirmed && !streaming ? () => undo(confirmed, { withdrawToast: true }) : undefined}
    />
  );
}

/** The studio's cards, for the chat host's renderers. */
export const STUDIO_RENDERERS: ChatRenderers = {
  "studio-action": (data) => <StudioActionCard {...(data as StudioCardData)} />,
  "studio-record": (data) => <StudioActionCard {...(data as StudioCardData)} record />,
  "studio-readout": (data) => {
    const readout = data as StudioReadout;
    return <ActionReadout title={readout.title} facts={factsOf(readout)} />;
  },
};
