"use client";

/* reach-file: action add-report, action edit-report */
import { useId, useState } from "react";
import { Button } from "rift-ds/components/Button/Button";
import { Dialog } from "rift-ds/components/Dialog/Dialog";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { useOrderEdits } from "@/components/templates/MerchantSales/orderEdits";
import { validateParams } from "@/lib/demos/engine/params";
import { REPORT_NAME } from "@/lib/demos/report-settings";
import { reportNameProblem } from "@/lib/demos/rift-catalogue";
import { ParamForm } from "./ParamForm";

/** Asks what a report is called: on saving one, filled in with the name its settings give it, and on renaming one. The name goes through the check every caller's does. */
export function ReportNameForm({ title, verb, start, own, onName, onClose }: { title: string; verb: string; start: string; /** The report being renamed, whose own name is not taken. */ own?: string; onName: (name: string) => void; onClose: () => void }) {
  const size = useTemplateDensity();
  const form = useId();
  const { edits } = useOrderEdits();
  const [name, setName] = useState(start);
  const [tried, setTried] = useState(false);
  /* The name it opened with is the app's own or already its name, so it stands as it is, however long its filters make it. */
  const checked = name === start ? ({ ok: true, params: { name } } as const) : validateParams({ name: { ...REPORT_NAME, optional: false } }, { name });
  const taken = checked.ok && name !== start ? reportNameProblem(String(checked.params.name), edits, own) : null;
  const problems = checked.ok ? (taken ? [taken] : []) : checked.problems;
  return (
    <Dialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={title}
      footer={
        <>
          <Button variant="secondary" tone="neutral" size={size} label="Cancel" onClick={onClose} />
          <Button variant="primary" size={size} label={verb} type="submit" form={form} />
        </>
      }
    >
      <form
        id={form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          setTried(true);
          if (checked.ok && !taken) onName(String(checked.params.name));
        }}
      >
        <ParamForm autoFocus spec={{ name: REPORT_NAME }} values={{ name }} onValuesChange={(next) => setName(String(next.name ?? ""))} problems={tried || name.trim() ? problems : []} size={size} />
      </form>
    </Dialog>
  );
}
