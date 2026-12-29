"use client";

/**
 * The Rift demo's activity as one list, for the bell, the Activity page, the
 * pop-ups and the chat: every change, and every request that waits on the person
 * or was turned down. One item has one title, one second line and one set of
 * buttons (`ActivityActions`) wherever it is drawn.
 *
 * - **Needs you** is what Rift AI proposed in the chat and an agent asked for over
 *   MCP, until the person answers. Rift AI's is answered on its card in the chat
 *   while that conversation is there, and on the same card on the Activity page
 *   otherwise; an agent's is answered on the Activity page.
 * - **Closed** is the change log (lib/demos/rift-log.ts), with what was not allowed.
 *
 * A change lands with a pop-up unless the reader is already looking at it: in the
 * open chat, or open on the Activity page. One the person always allows is made
 * when its card arrives, so with the chat closed it is made here.
 */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useChatWidget, type ChatCard } from "rift-ds/chat";
import { useAppControls } from "rift-ds/behaviors/AppControls";
import type { ActionCardProps } from "rift-ds/components/ActionCard/ActionCard";
import { Alert } from "rift-ds/components/Alert/Alert";
import { Button } from "rift-ds/components/Button/Button";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Text } from "rift-ds/components/Text/Text";
import { ProposedChange, useChatChanges, useConfirmChange, useConfirmSequence, type OrderCardData, type SequenceCardData } from "@/components/demos/orders/MerchantChat";
import { useSpeak } from "@/components/demos/orders/cardPress";
import { useOrderEdits } from "@/components/demos/orders/orderEdits";
import { ChangeLandingContext, useOrderChangeToast, type OrderChangeToast } from "@/components/demos/orders/orderToast";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { ToActivityContext } from "@/components/demos/orders/toActivity";
import { demoById } from "@/data/demos";
import type { AgentAsk } from "@/lib/demos/client";
import { riftHistory } from "@/lib/demos/rift-history";
import { MAX_ACTIVITY, type ActivityLine, type ActivityState } from "@/lib/demos/activity-context";
import { riftLog, undoStates } from "@/lib/demos/rift-log";
import { RIFT_ACTIONS, permissionsFor, whichRecords, type RiftActionId } from "@/lib/order-actions";
import type { ActivityLogEntry, ActivityLogTab } from "../../../../src/cli/templates/blocks/components/blocks/ActivityLog";
import { askWords, type AskReadout, type DemoStoreHandle } from "./agent";
import { claimCard, useDemoPermissions } from "./permissionGate";

const DEMO = demoById("rift")!;
const PERSON = DEMO.roles[0].person;
const PAGE = DEMO.pages.find((page) => page.id === "activity")!;
const ASSISTANT = "Rift AI";
/* A card on screen makes its own change before it paints; past this, none was drawn. */
const CARD_DRAWN_MS = 400;
/* A panel opening is on screen well inside this. */
const CHAT_OPENS_MS = 3000;
const LOOK_AGAIN_MS = 80;
/** How many records a message to the chat names. */
const MOST_NAMED = 5;
/* How long an agent's preview, and so its request, stands (PLAN_TTL_MS in lib/demos/store.ts, which is the server's). */
const ASK_LASTS_MS = 30 * 60 * 1000;
const EXPIRED = "Expired";

/** One item, as the block's log line, with the records it touched. */
export type RiftActivityItem = ActivityLogEntry & { ids: string[] };

type Proposal = { id: string; kind: "order-action" | "order-sequence"; data: OrderCardData | SequenceCardData; at: number };
type Answered = { ask: AgentAsk; title: string; will: Pick<RiftActivityItem, "facts" | "steps">; answer: "once" | "always" | "no"; at: number; /** How long the log was: the change it let through comes after. */ from: number };

const isProposal = (card: ChatCard) => card.kind === "order-action" || card.kind === "order-sequence";
type Facts = { label: string; value: string }[];
/** What a request would do, as its panel tells it: its facts, or each of several changes asked for in one go. */
const willOf = (will: ReturnType<AskReadout>): Pick<RiftActivityItem, "facts" | "steps"> => (will?.steps?.length ? { steps: will.steps.map((step) => ({ title: String(step.title), facts: step.facts as Facts })) } : { facts: will?.facts });
const madeTitle = (count: number) => `Made ${count} changes`;
const undoWords = (item?: Pick<ActivityLogEntry, "steps">) => (!item?.steps ? "Undo" : item.steps.length === 2 ? "Undo both" : "Undo all");
/** Several changes in a sentence, for a pop-up and a message: "Refunded ORD-1, then cancelled ORD-2". */
const inOrder = (steps: NonNullable<ActivityLogEntry["steps"]>) => steps.map(({ title }, index) => (index ? title.charAt(0).toLowerCase() + title.slice(1) : title)).join(", then ");
/** "Yes, refund ORD-1019956" as a request's title: "Refund ORD-1019956?" */
const asRequest = (yes: string) => {
  const words = yes.replace(/^Yes, /, "");
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}?`;
};
/** Who made it, for whom: the second line, everywhere. */
const forWhom = (client: string | undefined, person: string) => `${client ?? "Your agent"}, for ${person === "You" ? "you" : person}`;
export const whoOf = (item: Pick<ActivityLogEntry, "source" | "client" | "person">) => (item.source === "page" ? "You, on the page" : forWhom(item.client, item.person));

/** Where the list leaves its lines for the chat's requests, which are built above it. */
export const ActivityLinesContext = createContext<React.RefObject<() => ActivityLine[]> | null>(null);

function useRiftActivityState(demo: DemoStoreHandle, readout: AskReadout, openPage: (path: string) => boolean | void, closeRecord: () => void) {
  const { events, getEvents, valuesOf, cards, undoChange } = useOrderEdits();
  const chat = useChatWidget();
  const controls = useAppControls();
  const gate = useDemoPermissions()!;
  const speak = useSpeak();
  const { show, withdraw } = useOrderChangeToast();
  const chatChanges = useChatChanges();
  const pathname = usePathname();

  const [tab, setTab] = useState<ActivityLogTab>("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [answered, setAnswered] = useState<Answered[]>([]);
  /* What can be undone ages, so it is read against a clock that moves with the log. */
  const [now, setNow] = useState(() => Date.now());
  const [seenEvents, setSeenEvents] = useState(events);
  if (seenEvents !== events) {
    setSeenEvents(events);
    setNow(events.reduce((latest, event) => Math.max(latest, event.at), now));
  }
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  /* A line is open on the Activity page alone: leaving it closes the line. */
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    if (pathname !== PAGE.path) setOpenId(null);
  }

  /* ------------------------------------------------------------ the items */

  const titleOfProposal = ({ kind, data }: Proposal) => {
    if (kind === "order-sequence") return `Make ${(data as SequenceCardData).steps.length} changes?`;
    const { action, ids, params } = data as OrderCardData;
    return asRequest(RIFT_ACTIONS[action].confirm(whichRecords({ action, ids, params } as OrderCardData, ids.map((id) => valuesOf(id) ?? {}))));
  };
  const titleOfAsk = (ask: AgentAsk) => {
    if (ask.steps && ask.steps.length > 1) return `Make ${ask.steps.length} changes?`;
    if (!ask.action || !ask.ids) return `Read ${askWords(DEMO.id, ask, readout)?.feature}?`;
    return asRequest(RIFT_ACTIONS[ask.action as RiftActionId].confirm(whichRecords({ action: ask.action as RiftActionId, ids: ask.ids, params: ask.params } as OrderCardData, ask.ids.map((id) => valuesOf(id) ?? {}))));
  };
  const idsOfProposal = ({ kind, data }: Proposal) => (kind === "order-sequence" ? [...new Set((data as SequenceCardData).steps.flatMap((step) => step.ids))] : (data as OrderCardData).ids);
  const actionsOfProposal = ({ kind, data }: Proposal): RiftActionId[] => (kind === "order-sequence" ? (data as SequenceCardData).steps.flatMap((step) => permissionsFor(step.action, step.params)) : permissionsFor((data as OrderCardData).action, (data as OrderCardData).params));
  const blocked = (proposal: Proposal) => actionsOfProposal(proposal).some((action) => gate.step(action).step === "refuse");
  /* Read as an agent's ask is, so both say what they would do in the same words. */
  const asAsk = ({ id, kind, data, at }: Proposal): AgentAsk => {
    const steps = kind === "order-sequence" ? (data as SequenceCardData).steps : undefined;
    const one = steps?.[0] ?? (data as OrderCardData);
    return { id, at, kind: "act", action: one.action, ids: one.ids, params: one.params, ...(steps ? { steps } : {}) } as AgentAsk;
  };
  const fromProposal = (proposal: Proposal): RiftActivityItem => ({
    id: proposal.id,
    action: actionsOfProposal(proposal)[0],
    title: titleOfProposal(proposal),
    at: new Date(proposal.at).toISOString(),
    person: PERSON,
    source: "assistant",
    client: ASSISTANT,
    ids: idsOfProposal(proposal),
    ...willOf(readout(asAsk(proposal))),
  });
  const fromAsk = (ask: AgentAsk): RiftActivityItem => ({ id: ask.id, action: ask.action ?? "read", title: titleOfAsk(ask), at: new Date(ask.at).toISOString(), person: PERSON, source: "agent", client: ask.client ?? "Your agent", ids: ask.ids ?? [], ...willOf(readout(ask)) });

  /* One nobody answered lapses with its agent's preview, which the page may reach before its store says so. */
  const lapsed = (ask: AgentAsk) => now - ask.at >= ASK_LASTS_MS;
  const asks = demo.asks.filter((ask) => !lapsed(ask));
  const waiting: RiftActivityItem[] = [
    ...proposals.filter((proposal) => !cards[proposal.id] && !(proposal.data.atOnce ?? false) && !blocked(proposal)).map(fromProposal),
    ...asks.filter((ask) => ask.kind === "read" || ask.action).map(fromAsk),
  ]
    .map((item) => ({ ...item, waiting: true }))
    .sort((a, b) => b.at.localeCompare(a.at));
  const declined: RiftActivityItem[] = proposals.flatMap((proposal) => {
    const card = cards[proposal.id];
    return card?.status === "cancelled" && !card.moot ? [{ ...fromProposal(proposal), at: new Date(card.at ?? proposal.at).toISOString(), outcome: "Not allowed" }] : [];
  });
  /* An agent's change let through is its own line once it is made. Until then the line says it was allowed. */
  const madeOf = ({ ask, from }: Answered) =>
    events.slice(from).find((event) => event.kind === "change" && event.source === "mcp" && event.action === (ask.steps?.[0]?.action ?? ask.action) && event.ids.join() === (ask.steps?.[0]?.ids ?? ask.ids ?? []).join());
  const answers: RiftActivityItem[] = answered.flatMap((one) =>
    one.answer !== "no" && one.ask.kind === "act" && madeOf(one)
      ? []
      : [{ ...fromAsk(one.ask), title: one.title, ...one.will, at: new Date(one.at).toISOString(), outcome: one.answer === "no" ? "Not allowed" : one.ask.kind === "read" ? "Allowed" : "Allowed, not made yet" }],
  );
  const ended: RiftActivityItem[] = [...demo.endedAsks, ...demo.asks.filter(lapsed)]
    .filter((ask) => (ask.kind === "read" || ask.action) && !answered.some((one) => one.answer === "no" && one.ask.id === ask.id))
    .map((ask) => ({ ...fromAsk(ask), at: new Date(ask.ended?.at ?? ask.at + ASK_LASTS_MS).toISOString(), outcome: ask.ended?.how === "declined" ? "Not allowed" : EXPIRED }));
  const over = new Set(ended.map((item) => item.id));
  const made = useMemo<RiftActivityItem[]>(
    () =>
      riftLog(events)
        .filter((entry) => !entry.undoes)
        .map((entry) => ({ ...entry, /* Named for how many, with what each did under it: its facts told the steps by name alone. */ ...(entry.steps ? { title: madeTitle(entry.steps.length), facts: entry.facts?.slice(entry.steps.length) } : {}), categories: [entry.category], ids: [...new Set(events.flatMap((event) => (event.kind === "change" && (event.group ?? event.id) === entry.id ? event.ids : [])))] })),
    [events],
  );
  const undoStateOf = useMemo(() => undoStates(events, now), [events, now]);
  const undoable = useMemo<ReadonlySet<string>>(() => new Set([...undoStateOf].flatMap(([line, { undo }]) => (undo === "yes" ? [line] : []))), [undoStateOf]);
  const madeIds = new Set(made.map((item) => item.id));
  /* On the framework a request and the change it became go by one id: once the change has its line, the answered request has no line of its own. */
  const closed = [...made, ...declined, ...answers.filter((item) => !over.has(item.id) && !madeIds.has(item.id)), ...ended].sort((a, b) => b.at.localeCompare(a.at));
  /* A record's ids are kept beside the seeded year's lines, for their Show. */
  const find = (id: string): RiftActivityItem | undefined => {
    const own = [...waiting, ...closed].find((item) => item.id === id);
    if (own) return own;
    const line = riftHistory().find(({ entry }) => entry.id === id);
    return line && { ...line.entry, ids: line.ids };
  };

  /* An answered request's panel goes on to what came of it. */
  const became = (id: string): string => {
    const card = cards[id];
    if (card?.status === "confirmed") return made.find((item) => events.some((event) => event.kind === "change" && event.id === card.changes[0] && (event.group ?? event.id) === item.id))?.id ?? id;
    const one = answered.find(({ ask }) => ask.id === id);
    const change = one && one.answer !== "no" ? madeOf(one) : undefined;
    return change?.kind === "change" ? (change.group ?? change.id) : id;
  };
  const shownId = openId && became(openId);

  /* The list as Rift AI reads it with each message: what waits, then the latest of the rest, and the line that is open wherever it sits. */
  const stateOf = (item: RiftActivityItem): ActivityState => (item.waiting ? "waiting" : item.outcome === EXPIRED ? "expired" : item.outcome === "Not allowed" ? "not-allowed" : item.outcome ? "allowed" : item.undone ? "undone" : "stands");
  const lineFor = (item: RiftActivityItem): ActivityLine => {
    const standing = undoStateOf.get(item.id);
    return {
      id: item.id,
      title: item.title,
      ...(item.steps ? { steps: item.steps.map((step) => step.title) } : {}),
      who: item.source === "page" ? "the reader, on the page" : item.source === "assistant" ? ASSISTANT : (item.client ?? "an agent"),
      minutesAgo: (Date.now() - Date.parse(item.at)) / 60_000,
      state: stateOf(item),
      ids: item.ids,
      /* One from before the visit is settled. */
      undo: standing?.undo ?? "too-old",
      ...(standing?.after.length ? { after: standing.after } : {}),
      ...(item.id === shownId ? { open: true } : {}),
    };
  };
  const linesRef = useContext(ActivityLinesContext);
  useEffect(() => {
    if (!linesRef) return;
    linesRef.current = () => {
      const listed = [...waiting, ...closed].slice(0, MAX_ACTIVITY);
      const open = shownId && !listed.some((item) => item.id === shownId) ? find(shownId) : undefined;
      return [...listed, ...(open ? [open] : [])].map(lineFor);
    };
  });

  /* ----------------------------------------------------------- the two ways */

  const closeBell = () => controls?.set("toolbar.activity", "closed");
  const openActivity = (id: string | null): boolean | void => {
    closeBell();
    if (id) withdraw(id);
    closeRecord();
    /* The tab in front keeps the item in it: All holds every one. */
    if (id) setTab("all");
    setOpenId(id);
    return (chatChanges?.openPage ?? openPage)?.(PAGE.path);
  };
  /* Whether the card is in the conversation now, so it can be answered there. */
  const cardIds = new Set([...chat.turns.flatMap((turn) => turn.cards ?? (turn.card ? [turn.card] : [])), ...(chat.live?.cards ?? [])].filter(isProposal).map((card) => (card.data as { id: string }).id));
  const review = (id: string) => {
    if (!cardIds.has(id)) return void openActivity(id);
    closeBell();
    withdraw(id);
    chat.setOpen(true);
    const until = Date.now() + CHAT_OPENS_MS;
    const look = () => {
      const card = document.querySelector<HTMLElement>(`[data-change-card="${CSS.escape(id)}"]`);
      if (card) card.scrollIntoView({ block: "center" });
      else if (Date.now() < until) setTimeout(look, LOOK_AGAIN_MS);
    };
    look();
  };
  /* Taking an item up in the chat is something the reader says, with what it was in the message, so the conversation goes on from it whatever was said before. */
  const discuss = (item: RiftActivityItem) => {
    closeBell();
    withdraw(item.id);
    chat.setOpen(true);
    const when = new Date(item.at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
    const records = item.ids.length ? ` (${item.ids.slice(0, MOST_NAMED).join(", ")}${item.ids.length > MOST_NAMED ? ` and ${item.ids.length - MOST_NAMED} more` : ""})` : "";
    const state = item.outcome ?? (item.undone ? "Undone since" : null);
    const facts = (item.facts ?? []).map(({ label, value }): [string, string] => [label, value]);
    const what = `${item.title.replace(/[?.]$/, "")}${item.steps ? `: ${inOrder(item.steps)}` : ""}`;
    speak(`Let's talk about this from Activity: ${what}${records}. ${whoOf(item)}, ${when}.${state ? ` ${state}.` : ""}`, {
      did: `The page opened this item of the activity log in the chat, for them to talk about: ${what}${records}. ${state ? `State: ${state}.` : "It still stands."} It is on the card that opens this reply. Ask what they would like to know or do about it.`,
      card: { kind: "action-readout", data: { title: item.title, summary: item.title, ...(item.steps ? { steps: item.steps.map((step) => ({ title: step.title, facts: (step.facts ?? []).map(({ label, value }) => [label, value]) })) } : {}), facts: [...facts, ["By", whoOf(item)], ["When", when], ...(state ? [["State", state] as [string, string]] : [])] } },
    });
  };
  const undo = (item: RiftActivityItem) => {
    withdraw(item.id);
    undoChange(item.id, "bar");
  };

  /* ---------------------------------------------------------- how it lands */

  const latest = useRef({ chatOpen: chat.open, openId, shownId, cards, blocked, titleOfProposal, titleOfAsk, review, openActivity, discuss, find, withdraw });
  useEffect(() => {
    latest.current = { chatOpen: chat.open, openId, shownId, cards, blocked, titleOfProposal, titleOfAsk, review, openActivity, discuss, find, withdraw };
  });
  const makeCard = useRef<((proposal: Proposal) => void) | null>(null);

  const lands = useCallback(
    (change: OrderChangeToast): OrderChangeToast | null => {
      const { chatOpen, openId: open } = latest.current;
      if (change.source === "chat" && (chatOpen || (open && open === change.key))) return null;
      const log = riftLog(getEvents());
      const lineOf = new Map(getEvents().flatMap((event) => (event.kind === "change" ? [[event.id, event.group ?? event.id] as const] : [])));
      const lines = [...new Set((change.changes ?? []).map((id) => lineOf.get(id) ?? id))];
      if (lines.length === 1 && latest.current.shownId === lines[0]) return null;
      const entry = log.find((one) => one.id === lines[0]);
      if (!entry) return change;
      const one = lines.length === 1;
      return {
        ...change,
        key: change.key ?? lines[0],
        title: !one ? madeTitle(lines.length) : entry.steps ? madeTitle(entry.steps.length) : entry.title,
        description: `${one && entry.steps ? `${inOrder(entry.steps)}. ` : ""}${whoOf(entry)}.`,
        undoLabel: undoWords(one ? entry : undefined),
        onShow: undefined,
        onActivity: () => latest.current.openActivity(one ? lines[0] : null),
        onChat: one
          ? () => {
              const item = latest.current.find(lines[0]);
              if (item) latest.current.discuss(item);
            }
          : undefined,
      };
    },
    [getEvents],
  );

  const ask = useCallback((id: string, title: string, who: string) => show({ key: id, title, icon: "front_hand", variant: "info", description: `${forWhom(who, PERSON)}.`, holdWhileAway: true, onReview: () => latest.current.review(id) }), [show]);

  /* Each card as it arrives: kept, so it outlives its conversation, made here when it is always allowed and no card is drawn, and announced when the chat is closed. */
  const met = useRef(new Set<string>());
  const { turns, live } = chat;
  useEffect(() => {
    const arrived = [...turns.flatMap((turn) => turn.cards ?? (turn.card ? [turn.card] : [])), ...(live?.cards ?? [])].filter(isProposal);
    for (const card of arrived) {
      const data = card.data as OrderCardData | SequenceCardData;
      if (met.current.has(data.id)) continue;
      met.current.add(data.id);
      const proposal: Proposal = { id: data.id, kind: card.kind as Proposal["kind"], data, at: Date.now() };
      setTimeout(() => {
        const at = latest.current;
        setProposals((all) => [proposal, ...all]);
        if (at.blocked(proposal)) return;
        if (!data.atOnce) {
          if (!at.chatOpen) ask(data.id, at.titleOfProposal(proposal), ASSISTANT);
          return;
        }
        setTimeout(() => {
          if (claimCard(data.id)) makeCard.current?.(proposal);
        }, CARD_DRAWN_MS);
      });
    }
  }, [turns, live, ask]);

  /* An agent's request, announced once; answered or gone, its pop-up goes too. */
  const asked = useRef(new Set<string>());
  const { asks: sent } = demo;
  useEffect(() => {
    const here = new Set(sent.map(({ id }) => id));
    for (const id of asked.current) {
      if (here.has(id)) continue;
      asked.current.delete(id);
      latest.current.withdraw(id);
    }
    for (const one of sent) {
      if (asked.current.has(one.id) || (one.kind === "act" && !one.action)) continue;
      asked.current.add(one.id);
      ask(one.id, latest.current.titleOfAsk(one), one.client ?? "Your agent");
    }
  }, [sent, ask]);
  /* A request answered on its card needs no pop-up either. */
  useEffect(() => {
    for (const id of Object.keys(cards)) if (cards[id].status === "cancelled") latest.current.withdraw(id);
  }, [cards]);

  const answer = (one: AgentAsk, reply: "once" | "always" | "no") => {
    setAnswered((all) => [{ ask: one, title: titleOfAsk(one), will: willOf(readout(one)), answer: reply, at: Date.now(), from: getEvents().length }, ...all]);
    demo.answer(one.id, reply);
  };
  const reset = () => {
    setProposals([]);
    setAnswered([]);
    setOpenId(null);
    setTab("all");
  };

  const toActivity = useMemo(() => {
    const lineOf = (change: string) => getEvents().flatMap((event) => (event.kind === "change" && event.id === change ? [event.group ?? event.id] : []))[0] ?? change;
    return { page: { title: PAGE.title, path: PAGE.path }, open: (change: string) => latest.current.openActivity(lineOf(change)), undoable: (change: string) => undoable.has(lineOf(change)) };
  }, [getEvents, undoable]);

  return { waiting, closed, made: madeIds, undoable, tab, setTab, openId: shownId, setOpenId, openActivity, review, discuss, undo, find, reset, lands, toActivity, proposals, answered, answer, asks, readout, makeCard };
}

type RiftActivity = ReturnType<typeof useRiftActivityState>;
const RiftActivityContext = createContext<RiftActivity | null>(null);
export const useRiftActivity = () => useContext(RiftActivityContext)!;

/** Makes a change no card was drawn for, under the provider so it lands as every other does. */
function UndrawnChanges({ makeCardRef }: { makeCardRef: React.RefObject<((proposal: Proposal) => void) | null> }) {
  const confirmChange = useConfirmChange();
  const confirmSequence = useConfirmSequence();
  useEffect(() => {
    makeCardRef.current = ({ kind, data }) => (kind === "order-sequence" ? confirmSequence(data as SequenceCardData, { unsaid: true }) : confirmChange(data as OrderCardData, { unsaid: true }));
  });
  return null;
}

/** The list and how a change lands, for everything inside the chat's provider. */
export function RiftActivityProvider({ demo, readout, openPage, closeRecord, children }: { demo: DemoStoreHandle; /** What a change an agent asks for would do. */ readout: AskReadout; openPage: (path: string) => boolean | void; /** Closes the record beside the page: the panel holds one thing at a time. */ closeRecord: () => void; children: React.ReactNode }) {
  const value = useRiftActivityState(demo, readout, openPage, closeRecord);
  return (
    <RiftActivityContext.Provider value={value}>
      <ToActivityContext.Provider value={value.toActivity}>
        <ChangeLandingContext.Provider value={value.lands}>
          <UndrawnChanges makeCardRef={value.makeCard} />
          {children}
        </ChangeLandingContext.Provider>
      </ToActivityContext.Provider>
    </RiftActivityContext.Provider>
  );
}

/** An item's buttons, the same in the bell and on the Activity page: Review while it waits, then the ways to it, and Undo while that still makes sense. On its own panel they are the footer, sized and placed as every record's. */
export function ActivityActions({ item, here = false, onShow }: { item: RiftActivityItem; /** On its own panel on the Activity page. */ here?: boolean; /** Takes the reader to the records it touched. */ onShow: (ids: string[]) => void }) {
  const activity = useRiftActivity();
  const density = useTemplateDensity();
  const size = here ? density : "compact";
  if (item.waiting) return here ? <RequestAnswers id={item.id} /> : <Button /* reach: control activity.open */ /* density: compact by design, an action on an activity row */ variant="primary" tone="neutral" size="compact" iconLeft="front_hand" label="Review" onClick={() => activity.review(item.id)} />;
  const mine = item.source === "page";
  return (
    <Stack direction="row" gap="200" justify={here ? "end" : "start"} wrap>
      {here || mine ? null : <Button /* reach: control activity.open */ variant="secondary" tone="neutral" size={size} iconLeft="history" label="Activity" onClick={() => activity.openActivity(item.id)} />}
      <Button /* reach: control chat.open */ variant="secondary" tone="neutral" size={size} iconLeft="chat_bubble" label="Chat" onClick={() => activity.discuss(item)} />
      {(here || mine) && item.ids.length ? <Button /* reach: tool use_controls */ variant="secondary" tone="neutral" size={size} iconLeft="visibility" label="Show" onClick={() => onShow(item.ids)} /> : null}
      {activity.undoable.has(item.id) ? <Button /* reach: tool undo_change */ variant="secondary" tone="neutral" size={size} iconLeft="undo" label={undoWords(item)} onClick={() => activity.undo(item)} /> : null}
    </Stack>
  );
}

/** A request's three answers in its panel's footer: the words of its card in the chat, without the card, since the panel's list already says what it would do. */
function Answers({ detail, tone, confirmLabel = "Allow once", alwaysAllowLabel = "Always allow", dismissLabel = "Don't allow", onConfirm, onAlwaysAllow, onDismiss }: ActionCardProps) {
  const size = useTemplateDensity();
  return (
    <Stack gap="300">
      {detail ? (
        <Text tier="paragraph-sm" tone="neutral">
          {detail}
        </Text>
      ) : null}
      <Stack direction="row" gap="200" justify="end" wrap>
        <Button /* person only: an agent never answers for the person it is asking */ variant="primary" tone={tone === "destructive" ? "destructive" : "default"} size={size} label={confirmLabel} onClick={onConfirm} />
        {onAlwaysAllow ? <Button /* person only: an agent never answers for the person it is asking */ variant="secondary" size={size} label={alwaysAllowLabel} onClick={onAlwaysAllow} /> : null}
        <Button /* person only: an agent never answers for the person it is asking */ variant="secondary" tone="neutral" size={size} label={dismissLabel} onClick={onDismiss} />
      </Stack>
    </Stack>
  );
}

/** How a waiting item is answered on its panel: Rift AI's by its card's own answers, an agent's by the same three. */
function RequestAnswers({ id }: { id: string }) {
  const { proposals, asks, answer, readout } = useRiftActivity();
  const proposal = proposals.find((one) => one.id === id);
  if (proposal) return <ProposedChange kind={proposal.kind} data={proposal.data} draw={Answers} />;
  const ask = asks.find((one) => one.id === id);
  const words = ask && askWords(DEMO.id, ask, readout);
  if (!words) return null;
  const inApp = ask.actions?.some((id) => RIFT_ACTIONS[id as RiftActionId]?.approveIn === "app");
  return <Answers title={words.title} detail={[words.several ? null : words.action?.effect?.(ask.ids?.length ?? 1), inApp ? `Only you can approve this, and only here: ${ask.client ?? "your agent"} can't take your answer.` : null, words.always].filter(Boolean).join(" ")} tone={words.destructive ? "destructive" : "default"} onConfirm={() => answer(ask, "once")} onAlwaysAllow={() => answer(ask, "always")} onDismiss={() => answer(ask, "no")} />;
}

/** What an item's panel says before its facts: that one let through still waits for its agent. */
export function ActivityOpening({ item }: { item: ActivityLogEntry }) {
  const size = useTemplateDensity();
  const { answered, made } = useRiftActivity();
  /* Allowed on the page, the change is made there and then: its own line says so. */
  if (made.has(item.id)) return null;
  if (item.outcome === EXPIRED) return <Alert size={size} variant="info" title="No answer came in time" description={`Nothing changed. A request waits 30 minutes, so ask ${item.client} to try again if you still want it.`} />;
  const allowed = answered.find((one) => one.ask.id === item.id && one.answer !== "no" && one.ask.kind === "act");
  if (!allowed) return null;
  return <Alert size={size} variant="info" title={`${item.client} makes this on its next call`} description={`Your answer is kept. An agent waits about 20 seconds for one, so if ${item.client} has moved on, ask it to try again.`} />;
}
