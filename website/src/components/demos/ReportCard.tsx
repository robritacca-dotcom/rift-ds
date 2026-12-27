"use client";

/**
 * A report Rift AI built (build_report), on its card: that it was built, its name and what it covers as facts,
 * and the two things to do with it. Nothing here moves the reader until they
 * press Go to report, before it is saved or after; Save is
 * the reader's own yes, so it saves through the same path a card's Confirm
 * takes, at once when the reader has named it and after asking when not, with the same message, record, toast and Undo. The card holds
 * the report's settings, never its figures.
 */

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAppControls } from "rift-ds/behaviors/AppControls";
import { Button } from "rift-ds/components/Button/Button";
import { MessageCard } from "rift-ds/components/MessageCard/MessageCard";
import { useToast } from "rift-ds/components/Toast/Toast";
import { CardAction } from "@/components/demos/orders/cardPress";
import { useChatChanges, useConfirmChange, type ChatRenderers } from "@/components/demos/orders/MerchantChat";
import { useOrderEdits } from "@/components/demos/orders/orderEdits";
import { recordIdNamed, reportNameProblem, savingAs, suggestedReportName } from "@/lib/demos/rift-catalogue";
import { CUSTOM, DRAFT, NO_ROOM, UNSAVED_NAME, reportName, reportPath, reportSettings, writeReport, type ReportSettings } from "@/lib/demos/report-settings";
import { ReportNameForm } from "./ReportNameForm";
import { sameReport, useSavedReports } from "./useReports";

type ReportCardData = { id: string; settings: ReportSettings; covers: string; /** What the reader said to call it. */ name?: string };

function ReportCard({ id, settings: given, covers, name }: ReportCardData) {
  const settings = reportSettings(given as unknown as Record<string, unknown>);
  const controls = useAppControls();
  const confirm = useConfirmChange();
  const { edits, cards } = useOrderEdits();
  const { toast } = useToast();
  const router = useRouter();
  const saved = useSavedReports().find((report) => sameReport(report.settings, settings) && (!name || report.name === name));
  const [naming, setNaming] = useState(false);
  const chat = useChatChanges();
  const to = { title: name ?? reportName(settings), path: reportPath(saved?.id ?? (settings.report === CUSTOM ? DRAFT : settings.report)) };
  const go = () => {
    if (saved) router.push(to.path);
    else controls?.set("report.open", writeReport(settings, name));
    return true;
  };
  const here = usePathname() === to.path;
  const save = (as: string) => {
    const free = recordIdNamed("reports", UNSAVED_NAME, edits);
    if (!free) toast({ variant: "info", description: NO_ROOM });
    else confirm({ id, action: "add-report", ids: [free], params: savingAs(settings, as, edits), skipped: {}, open: { title: "report", path: reportPath(free) } });
  };
  const askName = () => (name && !reportNameProblem(name, edits) ? save(name) : setNaming(true));
  return (
    <>
    <MessageCard
      /* What happened in the header, as every card says it, and the report by its name under the rule, with what it covers. */
      title={saved ? "Report saved" : "Report built"}
      icon="description"
      actions={
        <>
          {here ? null : <CardAction iconLeft="arrow_forward" label="Go to report" says="Take me to that report" press={async () => (await chat?.goTo(to, go)) ?? { did: "" }} />}
          {saved ? (
            <Button variant="secondary" tone="neutral" /* density: compact by design, an action on a chat card */ size="compact" iconLeft="bookmark" label="Saved" disabled />
          ) : cards[id] ? null : (
            <Button /* reach: action add-report */ /* says: once it is named, in the words of the change it makes */ variant="primary" /* density: compact by design, an action on a chat card */ size="compact" iconLeft="bookmark_add" label="Save report" onClick={askName} />
          )}
        </>
      }
    >
      <dl className="ds-chat-card-facts">
        <dt>Name</dt>
        <dd>{name ?? reportName(settings)}</dd>
        <dt>Covers</dt>
        <dd>{covers}</dd>
      </dl>
    </MessageCard>
    {naming ? (
      <ReportNameForm
        title="Save report"
        verb="Save"
        start={name ?? suggestedReportName(settings, edits)}
        onName={(typed) => {
          setNaming(false);
          save(typed);
        }}
        onClose={() => setNaming(false)}
      />
    ) : null}
    </>
  );
}

/** The cards only the Rift demo's chat draws. */
export const RIFT_CARDS: ChatRenderers = { report: (data) => <ReportCard {...(data as ReportCardData)} /> };
