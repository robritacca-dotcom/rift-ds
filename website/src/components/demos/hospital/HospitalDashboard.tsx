"use client";

/**
 * The hospital demo's Dashboard, opened as the other demos' are: Rift AI's
 * greeting and composer over the waves in place of a page header (the shared
 * AssistantHome), then the department at a glance: how many are in the waiting room, who has
 * waited longest, how the levels stand, where everyone is and what the desk
 * still owes. Key figures only; each card leads to the page that works it.
 * Every figure is counted here from the visits and patients the app serves,
 * by the same rules the other pages use.
 */

import { usePathname } from "next/navigation";
import { AppActionButton } from "rift-ds/app/client";
import { Banner } from "rift-ds/components/Banner/Banner";
import { Button } from "rift-ds/components/Button/Button";
import { Grid } from "rift-ds/components/Grid/Grid";
import { Heading } from "rift-ds/components/Heading/Heading";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Stat } from "rift-ds/components/Stat/Stat";
import { Table } from "rift-ds/components/Table/Table";
import { AssistantHome } from "@/components/demos/AssistantHome";
import { FigureRow } from "@/components/demos/FigureCards";
import { RecordLink as Link } from "@/components/demos/RecordLink";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { AREAS, HOSPITAL_NOW, TRIAGE_LEVELS, hasGone } from "@/data/hospital-ledger";
import { HOSPITAL_PATH, clockTime } from "@/lib/demos/hospital/features";
import { HOSPITAL_WELCOME } from "./welcome";
import { LevelBadge, Person, besideHref, useDepartment, useMentions, waitText, type VisitRecord } from "./shared";
import { startersFor } from "./starters";

/* The dashboard's own starters, the same three its chat panel lists. */
const HOME_STARTERS = startersFor(HOSPITAL_PATH).starters;

/** How many of the longest waits the dashboard names. */
const LONGEST = 5;

function Card({ id, title, to, toLabel, children }: { id: string; title: string; to: string; toLabel: string; children: React.ReactNode }) {
  const size = useTemplateDensity();
  return (
    <Panel bordered glass role="region" aria-labelledby={id}>
      <Stack gap="400">
        <Stack direction="row" justify="between" align="center" gap="300" wrap>
          <Heading level={2} tier="title-body" id={id}>
            {title}
          </Heading>
          <Button /* reach: tool open_page */ size={size} variant="secondary" tone="neutral" label={toLabel} iconRight="arrow_forward" href={to} linkComponent={Link} />
        </Stack>
        {children}
      </Stack>
    </Panel>
  );
}

export function HospitalDashboard() {
  const size = useTemplateDensity();
  const pathname = usePathname();
  const { visits, patients, patientOf, loading, error } = useDepartment();
  const mentions = useMentions();
  const all = visits ?? [];
  const here = all.filter((visit) => !hasGone(visit.values.status));
  const waiting = here.filter((visit) => visit.values.status !== "In care");
  const untriaged = waiting.filter((visit) => visit.values.status === "Waiting for triage");
  const inRoom = waiting.filter((visit) => visit.values.area === "Waiting room");
  const late = waiting.filter((visit) => visit.values.pastTarget);
  const overdue = waiting.filter((visit) => (visit.values.reassessDue ?? 0) < 0);
  const byWait = (a: VisitRecord, b: VisitRecord) => (b.values.waited ?? 0) - (a.values.waited ?? 0);
  const longest = [...waiting].sort(byWait).slice(0, LONGEST);
  const longestTriage = [...untriaged].sort(byWait)[0];
  const onFile = new Map((patients ?? []).map((record) => [record.id, record.values]));
  const cardsToCheck = here.filter((visit) => onFile.get(visit.values.patient)?.cardStatus === "not-checked").length;
  const count = (list: readonly VisitRecord[]) => String(list.length);
  return (
    <>
      <AssistantHome title="Dashboard" demo="hospital" tagline={HOSPITAL_WELCOME.tagline} description={HOSPITAL_WELCOME.description} starters={HOME_STARTERS} mentions={mentions} scene="waves" />
      {error ? <Banner variant="error" title={error} /> : null}
      <Stack as="section" gap="500" aria-labelledby="home-tonight">
        <Stack direction="row" justify="between" align="center" gap="300" wrap>
          <Heading level={2} tier="heading-3" id="home-tonight">
            {`Tonight, ${clockTime(HOSPITAL_NOW)}`}
          </Heading>
          <Stack direction="row" align="center" gap="200" wrap>
            <AppActionButton action="register-patient" label="New patient" iconLeft="person_add" size={size} variant="secondary" tone="neutral" glass />
            <AppActionButton action="check-in" label="Check in a patient" iconLeft="how_to_reg" size={size} variant="primary" />
          </Stack>
        </Stack>
      {/* Drawn as the other demos' Dashboards draw theirs: the icon, the figure, then its name over the line that explains it. */}
      <FigureRow>
        <Panel bordered glass data-chat-source="In the waiting room">
          <Stat loading={loading} icon="chair" value={count(inRoom)} label="In the waiting room" caption={`${here.length} in the department`} captionPlacement="label" />
        </Panel>
        <Panel bordered glass data-chat-source="Waiting for triage">
          <Stat loading={loading} icon="stethoscope" value={count(untriaged)} label="Waiting for triage" caption={longestTriage ? `Longest ${waitText(longestTriage.values.waited ?? 0)}` : "Nobody is waiting"} captionPlacement="label" />
        </Panel>
        <Panel bordered glass data-chat-source="Longest wait">
          <Stat loading={loading} icon="hourglass_top" value={longest[0] ? waitText(longest[0].values.waited ?? 0) : ""} label="Longest wait" caption={longest[0] ? `${longest[0].values.patientName}, to be seen` : "Nobody is waiting"} captionPlacement="label" />
        </Panel>
        <Panel bordered glass data-chat-source="Reassessments overdue">
          <Stat loading={loading} icon="alarm" value={count(overdue)} label="Reassessments overdue" caption={`${late.length} waiting past their level's time`} captionPlacement="label" />
        </Panel>
      </FigureRow>
      <Grid columns={2} minColumnWidth="22rem">
        <Card id="home-longest" title="Waiting longest" to={`${HOSPITAL_PATH}/tracking`} toLabel="Tracking">
          <Table
            caption="Waiting longest"
            captionHidden
            frameless
            size={size}
            loading={loading}
            rowLinks
            columns={[{ key: "patient", header: "Patient", rowHeader: true }, { key: "level", header: "Level" }, { key: "waited", header: "Waited", align: "end", noWrap: true }]}
            rows={longest.map((visit) => {
              const patient = patientOf(visit)?.values;
              return {
                id: visit.id,
                cells: {
                  patient: (
                    <Link href={besideHref(pathname, "visits", visit.id)}>
                      <Person name={visit.values.patientName} line={`${patient ? `${patient.age}, ${patient.sex.toLowerCase()} · ` : ""}${visit.values.complaint}`} />
                    </Link>
                  ),
                  level: <LevelBadge level={visit.values.level} />,
                  waited: waitText(visit.values.waited ?? 0),
                },
              };
            })}
          />
        </Card>
        <Card id="home-levels" title="By triage level" to={`${HOSPITAL_PATH}/tracking`} toLabel="Tracking">
          <Table
            caption="By triage level"
            captionHidden
            frameless
            size={size}
            loading={loading}
            columns={[{ key: "level", header: "Level", rowHeader: true }, { key: "waiting", header: "Waiting", align: "end" }, { key: "late", header: "Past time", align: "end", noWrap: true }, { key: "care", header: "In care", align: "end", noWrap: true }, { key: "target", header: "Seen within", align: "end", noWrap: true }]}
            rows={[
              ...TRIAGE_LEVELS.map((row) => {
                const at = here.filter((visit) => visit.values.level === row.level);
                const wait = at.filter((visit) => visit.values.status === "Waiting to be seen");
                return { id: String(row.level), cells: { level: <LevelBadge level={row.level} />, waiting: wait.length, late: wait.filter((visit) => visit.values.pastTarget).length, care: at.length - wait.length, target: row.level === 1 ? "At once" : `${row.seenWithin} min` } };
              }),
              { id: "none", cells: { level: <LevelBadge level={null} />, waiting: untriaged.length, late: "", care: "", target: "" } },
            ]}
          />
        </Card>
        <Card id="home-areas" title="Where patients are" to={`${HOSPITAL_PATH}/tracking`} toLabel="Tracking">
          <Table
            caption="Where patients are"
            captionHidden
            frameless
            size={size}
            loading={loading}
            columns={[{ key: "area", header: "Area", rowHeader: true }, { key: "patients", header: "Patients", align: "end" }]}
            rows={AREAS.map((area) => ({ id: area, cells: { area, patients: here.filter((visit) => visit.values.area === area).length } }))}
          />
        </Card>
        <Card id="home-desk" title="At the desk" to={`${HOSPITAL_PATH}/tracking`} toLabel="Tracking">
          <Table
            caption="At the desk"
            captionHidden
            frameless
            size={size}
            loading={loading}
            columns={[{ key: "what", header: "Still to do", rowHeader: true }, { key: "patients", header: "Patients", align: "end" }]}
            rows={[
              { id: "registrations", cells: { what: "Registrations to finish", patients: here.filter((visit) => visit.values.missing).length } },
              { id: "cards", cells: { what: "Health cards to check", patients: cardsToCheck } },
              { id: "armbands", cells: { what: "Armbands to print", patients: here.filter((visit) => !visit.values.armband).length } },
              { id: "ambulance", cells: { what: "Arrived by ambulance tonight", patients: all.filter((visit) => visit.values.mode === "EMS").length } },
              { id: "discharged", cells: { what: "Seen and discharged", patients: all.filter((visit) => visit.values.status === "Discharged").length } },
              { id: "left", cells: { what: "Left without being seen", patients: all.filter((visit) => visit.values.status === "Left without being seen").length } },
            ]}
          />
        </Card>
      </Grid>
      </Stack>
    </>
  );
}
