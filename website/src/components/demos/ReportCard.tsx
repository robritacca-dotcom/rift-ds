"use client";

/**
 * A report Rift AI opened (build_report), on its card: its name, what it covers,
 * and the two things to do with it. Open goes back to it from anywhere; Save is
 * the reader's own yes, so it saves at once through the same path a card's
 * Confirm takes, with the same message, record, toast and Undo. The card holds
 * the report's settings, never its figures.
 */

import { usePathname } from "next/navigation";
import { useAppControls } from "rift-ds/behaviors/AppControls";
import { Button } from "rift-ds/components/Button/Button";
import { MessageCard } from "rift-ds/components/MessageCard/MessageCard";
import { useToast } from "rift-ds/components/Toast/Toast";
import { useConfirmChange, type ChatRenderers } from "@/components/templates/MerchantSales/MerchantChat";
import { useOrderEdits } from "@/components/templates/MerchantSales/orderEdits";
import { recordIdNamed, savingParams } from "@/lib/demos/rift-catalogue";
import { CUSTOM, DRAFT, NO_ROOM, UNSAVED_NAME, reportName, reportPath, reportSettings, writeReport, type ReportSettings } from "@/lib/demos/report-settings";
import { sameReport, useSavedReports } from "./useReports";

type ReportCardData = { id: string; settings: ReportSettings; covers: string };

function ReportCard({ id, settings: given, covers }: ReportCardData) {
  const settings = reportSettings(given as unknown as Record<string, unknown>);
  const controls = useAppControls();
  const confirm = useConfirmChange();
  const { edits, cards } = useOrderEdits();
  const { toast } = useToast();
  const saved = useSavedReports().some((report) => sameReport(report.settings, settings));
  const here = usePathname() === reportPath(settings.report === CUSTOM ? DRAFT : settings.report);
  const save = () => {
    const free = recordIdNamed("reports", UNSAVED_NAME, edits);
    if (!free) toast({ variant: "info", description: NO_ROOM });
    else confirm({ id, action: "add-report", ids: [free], params: savingParams("add-report", { ...settings }, edits), skipped: {} });
  };
  return (
    <MessageCard
      title={reportName(settings)}
      icon="description"
      meta={covers}
      actions={
        <>
          {here ? null : <Button variant="secondary" tone="neutral" /* density: compact by design, an action on a chat card */ size="compact" label="Open" onClick={() => controls?.set("report.open", writeReport(settings))} />}
          {saved ? (
            <Button variant="secondary" tone="neutral" /* density: compact by design, an action on a chat card */ size="compact" iconLeft="bookmark" label="Saved" disabled />
          ) : cards[id] ? null : (
            <Button variant="primary" /* density: compact by design, an action on a chat card */ size="compact" iconLeft="bookmark_add" label="Save report" onClick={save} />
          )}
        </>
      }
    />
  );
}

/** The cards only the Rift demo's chat draws. */
export const RIFT_CARDS: ChatRenderers = { report: (data) => <ReportCard {...(data as ReportCardData)} /> };
