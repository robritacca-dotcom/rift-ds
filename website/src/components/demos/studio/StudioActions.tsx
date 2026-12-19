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
 *   The first time Rift AI uses a function, it asks for that
 *   first and alone (`PermissionAsk`): Allow once, Always allow or Don't allow.
 *   Allowed, the reply opens with this same card for the change it was about,
 *   and from then on an always allowed function goes straight to the card.
 * - `StudioPermissionCard`: the same ask, to read a feature the person holds close.
 * - `AgentAskDialog`: an outside agent asking the same, over the page, since its
 *   own chat is elsewhere; its call waits for the answer.
 * - `useStudioChangeToast`: the one toast a change lands with, whoever made it
 *   (ai-layer principle 8): its words, Show (the invoice it changed) and Undo.
 */

import React from "react";
import { useChatWidget, useTurnAwaiting } from "rift-ds/chat";
import { ActionCard } from "rift-ds/components/ActionCard/ActionCard";
import { InterruptCard, type InterruptCardOption } from "rift-ds/components/InterruptCard/InterruptCard";
import { ActionReadout } from "rift-ds/components/ActionReadout/ActionReadout";
import { Banner } from "rift-ds/components/Banner/Banner";
import { Button } from "rift-ds/components/Button/Button";
import { Dialog } from "rift-ds/components/Dialog/Dialog";
import { Dropdown } from "rift-ds/components/Dropdown/Dropdown";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Text } from "rift-ds/components/Text/Text";
import { STUDIO_CURRENCY, STUDIO_LOCALE } from "@/data/studio-ledger";
import { STUDIO_ACTIONS, type StudioActionId } from "@/lib/demos/studio/actions";
import { actionValues, type StudioReadout } from "@/lib/demos/studio/records";
import type { ParamValues } from "@/lib/demos/engine/params";
import { demoById } from "@/data/demos";
import { approvalKey } from "@/lib/demos/engine/permissions";
import type { AgentAsk } from "@/lib/demos/client";
import { nextView } from "@/lib/demos/engine/table-change";
import { useChatChanges, type ChatRenderers, type OpenPage } from "@/components/templates/MerchantSales/MerchantChat";
import { useOrderChangeToast } from "@/components/templates/MerchantSales/orderToast";
import { ParamForm } from "../ParamForm";
import { useStudioRecords, type StudioCardState } from "./records";

export const STUDIO_PATH = "/demo/studio";

/* A record's kind by its id's prefix: the page, the table's column and the word for each. */
const KINDS = [
  { prefix: "EST-", page: "estimates", column: "estimate", noun: "estimate" },
  { prefix: "CL-", page: "clients", column: "client", noun: "client" },
  { prefix: "PR-", page: "projects", column: "project", noun: "project" },
  { prefix: "EXP-", page: "expenses", column: "expense", noun: "expense" },
] as const;
const kindOf = (id: string) => KINDS.find((kind) => id.startsWith(kind.prefix)) ?? { page: "invoices", column: "invoice", noun: "invoice" };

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
}: {
  action: StudioActionId;
  ids: string[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  openPage?: OpenPage | null;
  size?: "default" | "compact";
  /** With no record named, the records to pick it from (Log time from the Timesheet picks its project): the dialog's first field. */
  pickFrom?: { label: string; options: { value: string; label: string }[] };
}) {
  const { today, ledger, propose, run } = useStudioRecords();
  const row = STUDIO_ACTIONS[action];
  const [picked, setPicked] = React.useState(pickFrom?.options[0]?.value ?? "");
  const ids = given.length || !pickFrom ? given : picked ? [picked] : [];
  const recordOf = (id: string | undefined) => (id ? [ledger.invoices, ledger.estimates, ledger.clients, ledger.projects, ledger.expenses].flatMap((list) => list as { id: string }[]).find((record) => record.id === id) : undefined);
  const first = recordOf(ids[0]);
  const [values, setValues] = React.useState<ParamValues>(() => (first ? row.defaults(actionValues(first as never, today), today) : row.defaults({ today }, today)));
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
        {row.params ? <ParamForm spec={row.params} values={values} onValuesChange={change} problems={shown} currency={STUDIO_CURRENCY} locale={STUDIO_LOCALE} size={size} /> : null}
        {proposal.ok && proposal.ids.length ? <ActionReadout title={proposal.readout.title} facts={factsOf(proposal.readout)} /> : null}
        {proposal.ok && !proposal.ids.length ? <Text tier="paragraph-sm" tone="neutral">Nothing here can be changed this way now.</Text> : null}
        {/* A refusal no field owns (too many records for an action that takes one) is said here, not lost. */}
        {loose.length ? <Banner variant="error" title={loose.join(" ")} /> : null}
      </Stack>
    </Dialog>
  );
}

/* ------------------------------------------------------------ the chat */

export type StudioCardData = { id: string; action: StudioActionId; ids: string[]; params: ParamValues; skipped?: Record<string, number>; open?: { title: string; path: string }; /** The reader has just allowed the function on its own card, so this one shows the change. */ allowed?: boolean };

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
 * confirmed only by its Confirm, which runs the change through the same path
 * the page's own dialog takes.
 */
function ChangeCard({ id, action, ids, params, record = false, open, allowed = false }: StudioCardData & { record?: boolean }) {
  const records = useStudioRecords();
  const { cards, setCard, propose, run, markConfirmation, markUndo } = records;
  const { streaming } = useChatWidget();
  const chat = useChatChanges();
  const toast = useStudioChangeToast(chat?.openPage);
  const say = useSay();

  const row = STUDIO_ACTIONS[action];
  const state = cards[id] as StudioCardState | undefined;
  const status = state?.status === "cancelled" ? "dismissed" : (state?.status ?? "proposed");
  useTurnAwaiting(status === "proposed", id);
  const proposal = status === "proposed" ? propose(action, ids, params) : null;
  const confirmed = state?.status === "confirmed" ? state : null;
  const title = `${row.label}: ${named(ids)}`;
  const facts = proposal?.ok && proposal.ids.length ? factsOf(proposal.readout) : confirmed ? factsOf(confirmed.readout) : undefined;
  /* A proposal the invoices have moved past since it was made says why, and offers no Confirm. */
  const stale = proposal && (!proposal.ok ? proposal.problems.join(" ") : !proposal.ids.length ? "This has changed since, so nothing here would change now." : null);

  const confirm = () => {
    const made = run(action, ids, params, "chat", allowed);
    if ("problems" in made) return toast.refused(made.problems.join(" "));
    setCard(id, { status: "confirmed", change: made.change, readout: made.readout });
    /* The confirmation is the reader's own message: the reply opens with the record, and the request says it came from the card. */
    chat?.stageCard({ kind: "studio-record", data: { id, action, ids: made.ids, params } satisfies StudioCardData });
    markConfirmation({ action, count: made.ids.length, ids: made.ids });
    say(row.confirm(theseRecords(made.ids)));
    toast.show({ key: id, description: `${made.readout.title}.`, ids: made.ids, onUndo: () => undo(made, { withdrawToast: false }) });
  };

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

  const goTo =
    open && confirmed && !record && chat?.openPage ? (
      <Button variant="primary" /* density: compact by design, an action on a chat card */ size="compact" label={`Go to ${open.title}`} onClick={() => showRecords(chat.openPage, ids)} />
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
      onConfirm={stale ? undefined : confirm}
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
/* Answered, each wears its setting's colour on the Permissions page: one check for once, two for always, and the block its own sign. */
const PERMISSION_OPTIONS: InterruptCardOption[] = [
  { value: "once", label: "Allow once", variant: "primary", answeredIcon: "check", answeredLabel: "Allowed once", answeredVariant: "warning" },
  { value: "always", label: "Always allow", answeredIcon: "done_all", answeredLabel: "Always allowed", answeredVariant: "positive" },
  { value: "no", label: "Don't allow", answeredIcon: "close", answeredLabel: "Not allowed", answeredVariant: "neutral" },
];

/* Asked for something blocked: the same three answers, led by the one that leaves it as it is. */
const BLOCKED_OPTIONS: InterruptCardOption[] = [
  { value: "no", label: "Keep blocked", variant: "primary", answeredIcon: "block", answeredLabel: "Kept blocked", answeredVariant: "error" },
  { value: "once", label: "Allow once", answeredIcon: "check", answeredLabel: "Allowed once", answeredVariant: "warning" },
  { value: "always", label: "Always allow", answeredIcon: "done_all", answeredLabel: "Always allowed", answeredVariant: "positive" },
];

/** Rift AI asking whether it may do something at all, before anything about one change: the answer is the reader's own message. */
function PermissionAsk({ id, title, description, words, options = PERMISSION_OPTIONS, onAllow, onRefuse }: { id: string; title: string; description: string; words: Record<string, string>; options?: InterruptCardOption[]; onAllow: (answer: "once" | "always") => void; onRefuse?: () => void }) {
  const { answers, setAnswer } = useStudioRecords();
  const say = useSay();
  const answer = answers[id];
  useTurnAwaiting(!answer, id);
  return (
    <InterruptCard
      title={title}
      description={description}
      icon="lock_open"
      options={options}
      value={answer}
      onValueChange={(next) => {
        setAnswer(id, next);
        if (next === "once" || next === "always") onAllow(next);
        else onRefuse?.();
        say(words[next]);
      }}
    />
  );
}

/** Asking to read a feature: allowed, the reply carries on with what the reader first asked. */
export function StudioPermissionCard({ id, feature }: { id: string; feature: string }) {
  const { allow, settings } = useStudioRecords();
  const label = featureLabel(feature);
  return (
    <PermissionAsk
      id={id}
      title={`Let Rift AI read ${label}?`}
      description={`Always allow stops it asking again${settings.synced ? ", here and over MCP" : ""}.`}
      words={{ once: `Yes, read ${label} this once`, always: `Yes, always read ${label}`, no: `No, don't read ${label}` }}
      onAllow={(answer) => allow(approvalKey.read(feature), answer)}
    />
  );
}

/**
 * A change Rift AI proposes. The first use of a function asks for
 * the function alone; allowed, the reply to that answer opens with the change's
 * own card (`allowed`), the one every later use goes straight to. Asked for
 * something the reader blocked, it asks the same way rather than refusing them:
 * once lets this change through and leaves the block, always lifts it. Blocked
 * with another action, it can only be let through once: that block is lifted on
 * the Permissions page, not from here.
 */
export function StudioActionCard(props: StudioCardData) {
  const { id, action, ids, allowed } = props;
  const { answers, setAnswer, cards, step, allow, markUndo, settings } = useStudioRecords();
  const chat = useChatChanges();
  const { label } = STUDIO_ACTIONS[action];
  const next = step(action, allowed);
  if (!answers[id] && (cards[id] || next.step === "confirm")) return <ChangeCard {...props} />;
  /* What blocked it when it was answered, so an answered card keeps its words once the block is lifted. */
  const by = (answers[id] ? answers[`${id}:by`] || null : next.step === "ask" && next.because === "blocked" ? next.by : null) as StudioActionId | null;
  const withAnother = by !== null && by !== action;
  const both = settings.synced ? ", here and over MCP" : "";
  return (
    <PermissionAsk
      id={id}
      title={by ? `${label} is blocked. Keep it blocked?` : `Let Rift AI use ${label}?`}
      description={
        withAnother
          ? `It includes ${STUDIO_ACTIONS[by].label}, which you blocked. Allow once leaves that blocked. You still confirm the change.`
          : by
            ? `Allow once leaves it blocked after this. Always allow unblocks it${both}. You still confirm each change.`
            : `Always allow stops it asking again${both}. You still confirm each change.`
      }
      words={{ once: `Yes, allow ${label} this once`, always: `Yes, always allow ${label}`, no: by ? `No, keep ${label} blocked` : `No, don't allow ${label}` }}
      options={withAnother ? BLOCKED_OPTIONS.filter((option) => option.value !== "always") : by ? BLOCKED_OPTIONS : undefined}
      onAllow={(answer) => {
        if (by) setAnswer(`${id}:by`, by);
        allow(approvalKey.act(action), answer);
        chat?.stageCard({ kind: "studio-action", data: { ...props, id: crypto.randomUUID(), allowed: true } satisfies StudioCardData });
      }}
      onRefuse={() => {
        if (by) setAnswer(`${id}:by`, by);
        markUndo({ action, count: ids.length, dismissed: true });
      }}
    />
  );
}

/** An agent waiting on the person, over the page: what it wants, what that would do, and the same three answers. One at a time, the oldest first. */
export function AgentAskDialog({ asks, answer, size }: { asks: AgentAsk[]; answer: (id: string, reply: "once" | "always" | "no") => void; size?: "default" | "compact" }) {
  const { propose, settings } = useStudioRecords();
  const [ask] = asks;
  if (!ask) return null;
  const who = ask.client ?? "Your agent";
  const row = ask.action ? STUDIO_ACTIONS[ask.action as StudioActionId] : null;
  const proposal = row ? propose(row.id, ask.ids ?? [], ask.params) : null;
  const reply = (value: "once" | "always" | "no") => answer(ask.id, value);
  /* An always is kept for both while their permissions are in step, so it says so. */
  const stops = settings.synced ? "it and Rift AI" : "it";
  return (
    <Dialog
      open
      onOpenChange={(open) => !open && reply("no")}
      title={row ? `Let ${who} use ${row.label}?` : `Let ${who} read ${featureLabel(ask.feature)}?`}
      description={row ? `${who} has not used it before. Allow once makes the change below. Always allow also stops ${stops} asking for ${row.label}.` : `Allow once lets it read them now. Always allow stops ${stops} asking.`}
      footer={
        <>
          <Button variant="secondary" tone="neutral" size={size} label="Don't allow" onClick={() => reply("no")} />
          <Button variant="secondary" size={size} label="Always allow" onClick={() => reply("always")} />
          <Button variant="primary" tone={row?.destructive ? "destructive" : "default"} size={size} label="Allow once" onClick={() => reply("once")} />
        </>
      }
    >
      {proposal?.ok && proposal.ids.length ? <ActionReadout title={proposal.readout.title} facts={factsOf(proposal.readout)} /> : null}
    </Dialog>
  );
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
