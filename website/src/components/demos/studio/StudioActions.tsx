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
 *   An action the person blocked is not shown to confirm: a card says it is blocked
 *   and leads to the Permissions page (`PermissionGate`, components/demos/permissionGate.tsx).
 * - `StudioPermissionCard`: Rift AI asking to read a feature the person holds close.
 * - `useStudioChangeToast`: the one toast a change lands with, whoever made it
 *   (agent-ready.md rule 5): its words, Show (the invoice it changed) and Undo.
 */

import React from "react";
import { useChatWidget, useTurnAwaiting } from "rift-ds/chat";
import { ActionCard } from "rift-ds/components/ActionCard/ActionCard";
import { ActionReadout } from "rift-ds/components/ActionReadout/ActionReadout";
import { Alert } from "rift-ds/components/Alert/Alert";
import { Button } from "rift-ds/components/Button/Button";
import { Dialog } from "rift-ds/components/Dialog/Dialog";
import { Dropdown } from "rift-ds/components/Dropdown/Dropdown";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Text } from "rift-ds/components/Text/Text";
import { STUDIO_CURRENCY, STUDIO_LOCALE, isActiveProject, type StudioLedger } from "@/data/studio-ledger";
import { STUDIO_ACTIONS, type StudioActionId } from "@/lib/demos/studio/actions";
import { STUDIO_RECORD_KINDS, studioPageOf } from "@/lib/demos/studio/kinds";
import { actionValues, type StudioReadout } from "@/lib/demos/studio/records";
import type { ParamValues } from "@/lib/demos/engine/params";
import { demoById } from "@/data/demos";
import { approvalKey } from "@/lib/demos/engine/permissions";
import type { AgentAsk } from "@/lib/demos/client";
import { nextView } from "@/lib/demos/engine/table-change";
import { useChatChanges, type ChatRenderers, type OpenPage } from "@/components/templates/MerchantSales/MerchantChat";
import { useOrderChangeToast } from "@/components/templates/MerchantSales/orderToast";
import { ParamForm } from "../ParamForm";
import { PermissionAsk, PermissionGate, useDemoPermissions, useAllowCard, useMadeAtOnce } from "../permissionGate";
import { useStudioRecords, type StudioCardState } from "./records";

export const STUDIO_PATH = "/demo/studio";

/* A record's kind by its id: the page, the table's column and the word for it, which is that column's key. */
const kindOf = (id: string) => {
  const page = studioPageOf(id) ?? "invoices";
  const { noun } = STUDIO_RECORD_KINDS[page];
  return { page, column: noun, noun };
};

/** "this invoice" or "these 3 estimates", for the reader's confirmation. */
export const theseRecords = (ids: string[]) => (ids.length === 1 ? `this ${kindOf(ids[0]).noun}` : `these ${ids.length} ${kindOf(ids[0] ?? "").noun}s`);
const named = (ids: string[]) => (ids.length === 1 ? ids[0] : `${ids.length} ${kindOf(ids[0] ?? "").noun}s`);
const factsOf = (readout: StudioReadout) => readout.facts.map(([label, value]) => ({ label, value }));

/* The records a change touched: one opens its own page; several, their table filtered to them. */
function showRecords(openPage: OpenPage | null | undefined, ids: string[]) {
  if (!openPage || !ids.length) return;
  const { page, column } = kindOf(ids[0]);
  if (ids.length === 1) return openPage(`${STUDIO_PATH}/${page}/${ids[0]}`);
  openPage(
    `${STUDIO_PATH}/${page}`,
    (table) => table.applyView(nextView(table.view, { search: "", filters: [{ column, operator: "isAnyOf", value: ids }], sorts: null, visibleColumns: null, pinnedColumns: null, grouping: [], density: null })),
    page,
  );
}

/**
 * The toast a studio change lands with, from the page, Rift AI or an agent:
 * the change in words, Show, then Undo, which takes the change's own undo path.
 */
export function useStudioChangeToast(openPage?: OpenPage | null) {
  const { show, withdraw } = useOrderChangeToast();
  const notify = React.useCallback(
    ({ key, description, ids, onUndo, holdWhileAway, variant }: { key?: string; description: string; ids: string[]; onUndo?: () => void; holdWhileAway?: boolean; variant?: "positive" | "info" }) =>
      show({ key, description, holdWhileAway, variant, onShow: openPage && ids.length ? () => showRecords(openPage, ids) : undefined, onUndo }),
    [show, openPage],
  );
  /* An undo refused (a payment stands on an invoice the change drafted) says why, and offers no second way back. */
  const refused = React.useCallback((problem: string) => show({ description: problem, variant: "info" }), [show]);
  const goTo = React.useCallback((ids: string[]) => showRecords(openPage, ids), [openPage]);
  return { show: notify, withdraw, refused, goTo };
}

/**
 * Makes one change straight from a control on the page (a drag on the board or
 * the timeline, an inline Save, a menu's Delete): the action's own path, with
 * its toast and Undo. A change that leaves nothing to show (a deleted entry)
 * toasts without Show. Whether it landed, so a form can close.
 */
export function useStudioRun(openPage?: OpenPage | null) {
  const { run } = useStudioRecords();
  const toast = useStudioChangeToast(openPage);
  return (action: StudioActionId, ids: string[], params: ParamValues): boolean => {
    const made = run(action, ids, params, "bar");
    if ("problems" in made) {
      toast.refused(made.problems.join(" "));
      return false;
    }
    if (!made.ids.length) return false;
    toast.show({
      key: made.change,
      description: `${made.readout.title}.`,
      ids: action === "delete-time" ? [] : made.ids,
      onUndo: () => {
        const undone = made.undo("bar");
        if (!undone.ok) toast.refused(undone.problem);
      },
    });
    return true;
  };
}

/** Moves a project to a stage, from the board or the project's own control: the move-project action, with its toast and Undo. */
export function useProjectMove(openPage?: OpenPage | null) {
  const change = useStudioRun(openPage);
  return (id: string, status: string) => {
    change("move-project", [id], { status });
  };
}

/** The records of one kind a form or a dialog picks from, each by its name: a project with its client's, since several clients have one of the same name, the active ones first. */
export function recordOptions(ledger: StudioLedger, entity: string): { value: string; label: string }[] {
  if (entity === "clients") return ledger.clients.map(({ id, name }) => ({ value: id, label: name }));
  if (entity !== "projects") return [];
  const clients = new Map(ledger.clients.map(({ id, name }) => [id, name]));
  return [...ledger.projects]
    .sort((a, b) => Number(isActiveProject(b)) - Number(isActiveProject(a)))
    .map((project) => ({ value: project.id, label: `${project.name}, ${clients.get(project.client) ?? project.client}` }));
}

/* ------------------------------------------------------------ the page */

/**
 * An action on one or more invoices from the page: the form its params ask
 * for, the readout of what it will do, and the verb. The person is the one
 * confirming, so pressing it makes the change, with a toast and Undo.
 */
export function StudioActionDialog({
  action,
  ids: given,
  open,
  onOpenChange,
  openPage,
  size = "default",
  pickFrom,
  initial,
}: {
  action: StudioActionId;
  ids: string[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  openPage?: OpenPage | null;
  size?: "default" | "compact";
  /** With no record named, the records to pick it from (Log time from the Timesheet picks its project): the dialog's first field. */
  pickFrom?: { label: string; options: { value: string; label: string }[] };
  /** Values to start from over the action's defaults (a shift drawn on the timeline: its person, day, start and end). */
  initial?: ParamValues;
}) {
  const { today, ledger, propose, run } = useStudioRecords();
  const row = STUDIO_ACTIONS[action];
  const [picked, setPicked] = React.useState(pickFrom?.options[0]?.value ?? "");
  const ids = given.length || !pickFrom ? given : picked ? [picked] : [];
  const recordOf = (id: string | undefined) => (id ? [ledger.invoices, ledger.estimates, ledger.clients, ledger.projects, ledger.expenses, ledger.time].flatMap((list) => list as { id: string }[]).find((record) => record.id === id) : undefined);
  const first = recordOf(ids[0]);
  const [values, setValues] = React.useState<ParamValues>(() => ({ ...(first ? row.defaults(actionValues(first as never, today), today, ledger) : row.defaults({ today }, today, ledger)), ...initial }));
  const toast = useStudioChangeToast(openPage);
  const proposal = propose(action, ids, values);
  const problems = proposal.ok ? [] : proposal.problems;
  const ready = proposal.ok && proposal.ids.length > 0;
  const fieldLabels = Object.values(row.params ?? {}).map((kind) => `${kind.label} `);
  /* A field says what is wrong with it once it has been touched: an empty required field is not an error before anyone has filled it. */
  const [touched, setTouched] = React.useState<Set<string>>(() => new Set());
  const change = (next: ParamValues) => {
    setTouched((was) => new Set([...was, ...Object.keys(next).filter((name) => next[name] !== values[name])]));
    setValues(next);
  };
  const touchedLabels = Object.entries(row.params ?? {}).filter(([name]) => touched.has(name)).map(([, kind]) => `${kind.label} `);
  const shown = problems.filter((problem) => !fieldLabels.some((label) => problem.startsWith(label)) || touchedLabels.some((label) => problem.startsWith(label)));
  const loose = problems.filter((problem) => !fieldLabels.some((label) => problem.startsWith(label)));

  const confirm = () => {
    const made = run(action, ids, values, "bar");
    if ("problems" in made) return;
    onOpenChange(false);
    toast.show({
      key: made.change,
      description: `${made.readout.title}.`,
      ids: made.ids,
      onUndo: () => {
        const undone = made.undo("bar");
        if (!undone.ok) toast.refused(undone.problem);
      },
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={ids.length && !pickFrom ? `${row.label}: ${named(ids)}` : row.label}
      description={row.effect?.(ids.length)}
      footer={
        <>
          <Button variant="secondary" tone="neutral" size={size} label="Cancel" onClick={() => onOpenChange(false)} />
          <Button variant="primary" tone={row.destructive ? "destructive" : "default"} size={size} label={row.verb ?? row.label} disabled={!ready} onClick={confirm} />
        </>
      }
    >
      <Stack gap="400">
        {pickFrom ? <Dropdown /* density: the host's size, which the studio's dialog takes from useTemplateDensity */ size={size} label={pickFrom.label} name="record" options={pickFrom.options} value={picked || undefined} onValueChange={setPicked} /> : null}
        {row.params ? <ParamForm spec={row.params} values={values} onValuesChange={change} problems={shown} records={(entity) => recordOptions(ledger, entity)} currency={STUDIO_CURRENCY} locale={STUDIO_LOCALE} size={size} /> : null}
        {proposal.ok && proposal.ids.length ? <ActionReadout title={proposal.readout.title} facts={factsOf(proposal.readout)} /> : null}
        {proposal.ok && !proposal.ids.length ? <Text tier="paragraph-sm" tone="neutral">Nothing here can be changed this way now.</Text> : null}
        {/* A refusal no field owns (too many records for an action that takes one) is said here, not lost. */}
        {loose.length ? <Alert /* density: the host's size, which the studio's dialog takes from useTemplateDensity */ size={size} variant="error" title={loose.join(" ")} /> : null}
      </Stack>
    </Dialog>
  );
}

/* ------------------------------------------------------------ the chat */

export type StudioCardData = { id: string; action: StudioActionId; ids: string[]; params: ParamValues; skipped?: Record<string, number>; open?: { title: string; path: string }; /** The reader always allows this action: the card makes the change as it arrives, then shows what changed. */ atOnce?: boolean };

/** Sends a card's press as the reader's message. */
function useSay() {
  const { send, streaming } = useChatWidget();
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
  return say;
}

/**
 * Rift AI's proposal of a studio change, as the library's ActionCard: planned
 * again over the page as it is now, so a change made in between is counted;
 * confirmed by its Confirm, which runs the change through the same path the
 * page's own dialog takes, or made as it arrives where the reader always allows
 * the action.
 */
function ChangeCard({ id, action, ids, params, record: asRecord = false, open, atOnce = false }: StudioCardData & { record?: boolean }) {
  const records = useStudioRecords();
  const { cards, setCard, propose, run, markConfirmation, markUndo } = records;
  const { streaming } = useChatWidget();
  const chat = useChatChanges();
  const toast = useStudioChangeToast(chat?.openPage);
  const say = useSay();
  const allowCard = useAllowCard();

  const row = STUDIO_ACTIONS[action];
  /* Made as it arrives, the card is the record: what changed, and Undo. */
  const record = asRecord || atOnce;
  const state = cards[id] as StudioCardState | undefined;
  const status = state?.status === "cancelled" ? "dismissed" : (state?.status ?? "proposed");
  useTurnAwaiting(status === "proposed" && !atOnce, id);
  const proposal = status === "proposed" ? propose(action, ids, params) : null;
  const confirmed = state?.status === "confirmed" ? state : null;
  const title = `${row.label}: ${named(ids)}`;
  const facts = proposal?.ok && proposal.ids.length ? factsOf(proposal.readout) : confirmed ? factsOf(confirmed.readout) : undefined;
  /* A proposal the invoices have moved past since it was made says why, and offers no Confirm. */
  const stale = proposal && (!proposal.ok ? proposal.problems.join(" ") : !proposal.ids.length ? "This has changed since, so nothing here would change now." : null);

  const undo = (made: { change: string }, ways: { withdrawToast: boolean }) => {
    const undone = records.undoChange(made.change, "chat");
    /* Refused, nothing went back: the card stays confirmed and says nothing it cannot keep. */
    if (!undone.ok) return toast.refused(undone.problem);
    setCard(id, { status: "undone" });
    if (ways.withdrawToast) toast.withdraw(id);
    chat?.stageCard({ kind: "studio-readout", data: undone.readout });
    markUndo({ action, count: ids.length });
    say("Undo that change");
  };

  /* `unsaid` is a change made with no press: the card is its record, in the reply still arriving, so nothing is sent. `always` was pressed as Always allow, which the reader's words then say. */
  const confirm = ({ unsaid = false, always = false }: { unsaid?: boolean; always?: boolean } = {}) => {
    const made = run(action, ids, params, "chat");
    if ("problems" in made) {
      if (unsaid) setCard(id, { status: "cancelled" });
      return toast.refused(made.problems.join(" "));
    }
    setCard(id, { status: "confirmed", change: made.change, readout: made.readout, ids: made.ids, answered: always ? "always" : "once" });
    if (!unsaid) {
      /* The confirmation is the reader's own message: the reply opens with the record, and the request says it came from the card. */
      chat?.stageCard({ kind: "studio-record", data: { id, action, ids: made.ids, params } satisfies StudioCardData });
      markConfirmation({ action, count: made.ids.length, ids: made.ids });
      say(`${row.confirm(theseRecords(made.ids))}${always ? `, and always allow ${row.label}` : ""}`);
    }
    toast.show({ key: id, description: `${made.readout.title}.`, ids: made.ids, onUndo: () => undo(made, { withdrawToast: false }) });
  };

  useMadeAtOnce(id, atOnce && !state, () => confirm({ unsaid: true }));

  const goTo =
    open && confirmed && !asRecord && chat?.openPage ? (
      <Button variant="primary" /* density: compact by design, an action on a chat card */ size="compact" label={`Go to ${open.title}`} onClick={() => (confirmed.ids.length === 1 ? showRecords(chat.openPage, confirmed.ids) : showRecords(chat.openPage, ids))} />
    ) : undefined;

  return (
    <ActionCard
      title={title}
      detail={stale ?? row.effect?.(ids.length)}
      facts={facts}
      actions={goTo}
      {...allowCard({
        yes: row.confirm(named(ids)),
        waiting: status === "proposed" && !stale,
        detail: row.effect?.(ids.length),
        action,
        answered: confirmed?.answered,
        onAlways: () => confirm({ always: true }),
      })}
      /* Made as its card arrived, nothing was asked. */
      {...(atOnce ? { confirmedLabel: "Done" } : {})}
      icon={row.icon}
      tone={row.destructive ? "destructive" : "default"}
      status={status}
      receipt={record && confirmed ? confirmed.readout.title : title}
      onConfirm={stale ? undefined : () => confirm()}
      onDismiss={() => {
        setCard(id, { status: "cancelled" });
        markUndo({ action, count: ids.length, dismissed: true });
        say(`No, leave ${theseRecords(ids)} as ${ids.length === 1 ? "it is" : "they are"}`);
      }}
      onUndo={record && confirmed && !streaming ? () => undo(confirmed, { withdrawToast: true }) : undefined}
    />
  );
}

const STUDIO = demoById("studio")!;
const featureLabel = (id: string | undefined) => STUDIO.features.find((feature) => feature.id === id)?.label.toLowerCase() ?? "this";

/** Asking to read a feature: allowed, the reply carries on with what the reader first asked. */
export function StudioPermissionCard({ id, feature }: { id: string; feature: string }) {
  const { allow } = useDemoPermissions()!;
  const say = useSay();
  const label = featureLabel(feature);
  return (
    <PermissionAsk
      id={id}
      say={say}
      title={`Let Rift AI read ${label}?`}
      description="Always allow stops it asking again."
      words={{ once: `Yes, read ${label} this once`, always: `Yes, always read ${label}`, no: `No, don't read ${label}` }}
      onAllow={(answer) => allow(approvalKey.read(feature), answer)}
    />
  );
}

/** A change Rift AI proposes, behind what the person blocked (PermissionGate). */
export function StudioActionCard(props: StudioCardData) {
  const { cards } = useStudioRecords();
  const chat = useChatChanges();
  return (
    <PermissionGate actions={[props.action]} settled={Boolean(cards[props.id])} openPage={chat?.openPage}>
      <ChangeCard {...props} />
    </PermissionGate>
  );
}

/** What an agent waits to be allowed would do, in the studio's words. */
export function useStudioAskReadout() {
  const { propose } = useStudioRecords();
  return (ask: AgentAsk) => {
    if (!ask.action) return null;
    const proposal = propose(ask.action as StudioActionId, ask.ids ?? [], ask.params);
    return proposal.ok && proposal.ids.length ? { title: proposal.readout.title, facts: factsOf(proposal.readout) } : null;
  };
}

/** The studio's cards, for the chat host's renderers. */
export const STUDIO_RENDERERS: ChatRenderers = {
  "studio-action": (data) => <StudioActionCard {...(data as StudioCardData)} />,
  "studio-permission": (data) => <StudioPermissionCard {...(data as { id: string; feature: string })} />,
  "studio-record": (data) => <ChangeCard {...(data as StudioCardData)} record />,
  "studio-readout": (data) => {
    const readout = data as StudioReadout;
    return <ActionReadout title={readout.title} facts={factsOf(readout)} />;
  },
};
