"use client";

/**
 * The dates filter over a set of figures (a page's Key stats, a section of the
 * Dashboard): one list of choices (STATS_PERIODS in lib/demos/rollups.ts), each its
 * own state, registered as a control so Rift AI and an agent change it as a person
 * does and the server reads which dates the figures show.
 */
import { useState, type ReactNode } from "react";
import { useAppControl } from "rift-ds/behaviors/AppControls";
import { Dropdown } from "rift-ds/components/Dropdown/Dropdown";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { STATS_PERIODS, statsPeriod, type StatsPeriod } from "@/lib/demos/rollups";
import styles from "./StatsDates.module.css";

/* What each choice covers and is measured against, said in its row of the list. */
const OPTIONS = STATS_PERIODS.map(({ id, label, against }) => ({ value: id, label, description: `Against ${against}` }));

export function useStatsDates({ control, name, does }: { /** The control's id. */ control: string; /** What the dates are of, such as "Key stats". */ name: string; does: string }): { period: StatsPeriod; filter: ReactNode } {
  const density = useTemplateDensity();
  const [chosen, setChosen] = useState<string>(STATS_PERIODS[0].id);
  const period = statsPeriod(chosen);
  useAppControl({
    id: control,
    label: `${name}: dates`,
    does,
    values: STATS_PERIODS.map(({ id }) => id),
    value: period.id,
    valueLabel: (value) => statsPeriod(value).label,
    set: setChosen,
  });
  return { period, filter: <Dropdown /* reach: control stats.dates */ aria-label={`${name} dates`} className={styles.dates} size={density} options={OPTIONS} value={period.id} onValueChange={setChosen} /> };
}
