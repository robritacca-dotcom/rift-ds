"use client";

/**
 * The Projects page's main view: every project as a card under its stage, on
 * the library's Board. It sits in DataTable's `body` slot, so the table's
 * toolbar stays and its search, filters and Describe narrow the cards too.
 * Moving a card is the move-project action, the one Rift AI and an agent
 * take, so it lands with the same notice and Undo. A card opens the project in
 * the studio's record panel (StudioDemo.tsx), as a link to it does.
 */

import * as React from "react";
import { Avatar } from "rift-ds/components/Avatar/Avatar";
import { Badge } from "rift-ds/components/Badge/Badge";
import { Board, type BoardCard, type BoardMove } from "rift-ds/components/Board/Board";
import { useDataTable } from "rift-ds/components/DataTable/DataTable";
import { compareDecimal, formatMoney } from "rift-ds/format";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import type { OpenPage } from "@/components/templates/MerchantSales/MerchantChat";
import { PROJECT_STAGES, STUDIO_CURRENCY, STUDIO_LOCALE } from "@/data/studio-ledger";
import { STUDIO_ACTIONS } from "@/lib/demos/studio/actions";
import { projectCards } from "@/lib/demos/studio/figures";
import { allows, canRead } from "@/lib/demos/engine/permissions";
import { StudioActionDialog, recordOptions, useProjectMove } from "./StudioActions";
import { useStudioRecords } from "./records";
import styles from "./StudioDemo.module.css";

const shortMoney = (amount: string) => formatMoney(amount, { currency: STUDIO_CURRENCY, locale: STUDIO_LOCALE, notation: "compact" });
const hours = (value: number) => `${value.toLocaleString(STUDIO_LOCALE)} h`;
const dayText = new Intl.DateTimeFormat(STUDIO_LOCALE, { month: "short", day: "numeric", timeZone: "UTC" });
const day = (date: string) => dayText.format(new Date(`${date}T00:00:00Z`));

export function ProjectBoard({ opened, onOpen, openPage }: { /** The project open in the panel. */ opened: string | null; onOpen: (id: string) => void; openPage: OpenPage | null | undefined }) {
  const { ledger, access } = useStudioRecords();
  const density = useTemplateDensity();
  const table = useDataTable();
  const [adding, setAdding] = React.useState(false);
  const projects = React.useMemo(() => projectCards(ledger), [ledger]);
  const matching = table ? new Set(table.matchingIds) : null;
  const seesTime = canRead(access, "time");
  const seesMoney = canRead(access, "invoices");
  const canMove = allows(access, STUDIO_ACTIONS["move-project"].needs);
  const canAdd = allows(access, STUDIO_ACTIONS["create-project"].needs);

  const move = useProjectMove(openPage);

  const cards: BoardCard[] = projects
    .filter((project) => !matching || matching.has(project.id))
    .map((project) => {
      const owed = seesMoney && compareDecimal(project.outstanding, "0") > 0;
      /* Who has put the most into it; the panel lists everyone. */
      const lead = seesTime ? [...project.people].sort((a, b) => b.hours - a.hours)[0] : undefined;
      const unbilled = seesTime && project.unbilled > 0;
      return {
        id: project.id,
        columnId: project.status,
        title: project.name,
        context: project.client.name,
        people: lead ? <Avatar name={lead.person} size="sm" /> : undefined,
        tags:
          owed || unbilled ? (
            <>
              {unbilled ? <Badge variant="neutral" label={`${hours(project.unbilled)} unbilled`} /> : null}
              {owed ? <Badge variant="warning" label={`${shortMoney(project.outstanding)} owed`} /> : null}
            </>
          ) : undefined,
        meta: !seesTime ? undefined : project.lastWorked ? `Last worked ${day(project.lastWorked)}` : "No time logged",
      };
    });

  return (
    <>
      <Board
        aria-label="Projects by stage"
        className={styles.projectBoard}
        data-fill-height=""
        size={density}
        locale={STUDIO_LOCALE}
        emptyLabel="No projects"
        columns={PROJECT_STAGES.map((stage, i) => ({ id: stage.value, label: stage.label, canAdd: i === 0 }))}
        cards={cards}
        selectedCardId={opened}
        onCardOpen={onOpen}
        onCardMove={canMove ? ({ cardId, to }: BoardMove) => move(cardId, to) : undefined}
        onCardAdd={canAdd ? () => setAdding(true) : undefined}
        addLabel={() => STUDIO_ACTIONS["create-project"].label}
      />
      {adding ? <StudioActionDialog action="create-project" ids={[]} pickFrom={{ label: "Client", options: recordOptions(ledger, "clients") }} open onOpenChange={setAdding} openPage={openPage} size={density} /> : null}
    </>
  );
}
