"use client";

/**
 * The hospital demo's Dashboard, opened as the other demos' are: Rift AI's
 * greeting and composer over a scene in place of a page header
 * (HomeAssistant's own stylesheet; the scene is the waves, and shows in dark
 * mode only, as every background does), then the department at a glance: how many are in the waiting room, who has
 * waited longest, how the levels stand, where everyone is and what the desk
 * still owes. Key figures only; each card leads to the page that works it.
 * Every figure is counted here from the visits and patients the app serves,
 * by the same rules the other pages use.
 */

import { useState } from "react";
import { usePathname } from "next/navigation";
import { AppActionButton } from "rift-ds/app/client";
import { VisuallyHidden } from "rift-ds/behaviors/VisuallyHidden";
import { ChatWelcome, useChatWidget } from "rift-ds/chat";
import { Composer } from "rift-ds/components/Composer/Composer";
import { ModelPicker } from "rift-ds/components/ModelPicker/ModelPicker";
import { PageBackdrop } from "rift-ds/components/PageBackdrop/PageBackdrop";
import { PromptSuggestions } from "rift-ds/components/PromptSuggestions/PromptSuggestions";
import { Banner } from "rift-ds/components/Banner/Banner";
import { Button } from "rift-ds/components/Button/Button";
import { Grid } from "rift-ds/components/Grid/Grid";
import { Heading } from "rift-ds/components/Heading/Heading";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Table } from "rift-ds/components/Table/Table";
import BrandMark from "@/components/BrandMark/BrandMark";
import { FigureCard, FigureRow } from "@/components/demos/FigureCards";
import home from "@/components/demos/HomeAssistant.module.css";
import { RecordLink as Link } from "@/components/demos/RecordLink";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { AREAS, HOSPITAL_NAME, HOSPITAL_NOW, TRIAGE_LEVELS } from "@/data/hospital-ledger";
import { MERCHANT_CHAT_MODELS, MERCHANT_DEFAULT_MODEL } from "@/lib/chat-model";
import { HOSPITAL_PATH, SIGNED_IN, clockTime } from "@/lib/demos/hospital/features";
import { backgroundEntry, NO_BACKGROUND, useBackgroundsShown, useSiteBackground } from "@/lib/shaders/background";
import { useShaderSceneModule } from "@/lib/shaders/lazy-scene";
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
  const all = visits ?? [];
  const here = all.filter((visit) => visit.values.status !== "Left without being seen");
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
      <DashboardAssistant />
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
      <FigureRow>
        <FigureCard glass label="In the waiting room" caption={`${here.length} in the department`} value={count(inRoom)} loading={loading} />
        <FigureCard glass label="Waiting for triage" caption={longestTriage ? `Longest ${waitText(longestTriage.values.waited ?? 0)}` : "Nobody is waiting"} value={count(untriaged)} loading={loading} />
        <FigureCard glass label="Longest wait" caption={longest[0] ? `${longest[0].values.patientName}, to be seen` : "Nobody is waiting"} value={longest[0] ? waitText(longest[0].values.waited ?? 0) : ""} loading={loading} />
        <FigureCard glass label="Reassessments overdue" caption={`${late.length} waiting past their level's time`} value={count(overdue)} loading={loading} />
      </FigureRow>
      <Grid columns={2} minColumnWidth="22rem">
        <Card id="home-longest" title="Waiting longest" to={`${HOSPITAL_PATH}/triage`} toLabel="Triage">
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
        <Card id="home-levels" title="By triage level" to={`${HOSPITAL_PATH}/triage`} toLabel="Triage">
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
        <Card id="home-areas" title="Where patients are" to={`${HOSPITAL_PATH}/arrivals`} toLabel="Arrivals">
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
        <Card id="home-desk" title="At the desk" to={`${HOSPITAL_PATH}/check-in`} toLabel="Check-in">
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
              { id: "left", cells: { what: "Left without being seen", patients: all.length - here.length } },
            ]}
          />
        </Card>
      </Grid>
      </Stack>
    </>
  );
}

/** Rift AI's greeting over a composer and the starters, as every demo's Dashboard opens (HomeAssistant.tsx): a second door to the one conversation. */
function DashboardAssistant() {
  const size = useTemplateDensity();
  const { open, view, setOpen, setView, send, draft, setDraft, streaming, stop, chosenModel, setChosenModel } = useChatWidget();
  const [preview, setPreview] = useState<string | null>(null);
  const mentions = useMentions();
  const backgroundsShown = useBackgroundsShown();
  const sceneOn = useSiteBackground() !== NO_BACKGROUND;
  const ask = (value: string, typed = false) => {
    setView("full");
    setOpen(true);
    /* The panel mounts a beat after it opens; the message goes once it has. */
    window.setTimeout(() => {
      if (send(value) && typed) setDraft("");
    }, 200);
  };
  const away = open && view === "panel";
  return (
    <>
      <VisuallyHidden as="div">
        <h1>Dashboard</h1>
      </VisuallyHidden>
      <section className={home.assistant} aria-label="Ask Rift AI" hidden={away} inert={away}>
        <PageBackdrop className={home.backdrop} parallax scene={backgroundsShown && sceneOn && <HomeScene />}>
          <div className={home.greeting}>
            <ChatWelcome align="center" logo={<BrandMark />} showGreeting={false} tagline={`Good evening, ${SIGNED_IN.name.split(" ")[0]}`} description={`What do you need at the desk? ${HOSPITAL_NAME} emergency department.`} />
            <Composer /* reach: control chat.message */
              size={size}
              className={home.column}
              placeholder="Ask anything"
              placeholderPreview={preview}
              value={draft}
              onValueChange={setDraft}
              onSubmit={(value) => ask(value, true)}
              streaming={streaming}
              mentions={mentions}
              /* The composer opens the page, so the list has the page under it to open over. */
              mentionPlacement="bottom"
              onStop={stop}
              actions={<ModelPicker /* reach: control chat.model */ size={size} models={MERCHANT_CHAT_MODELS.map(({ value, label, description }) => ({ value, label, description }))} value={chosenModel ?? MERCHANT_DEFAULT_MODEL} onValueChange={setChosenModel} />}
            />
            <PromptSuggestions /* reach: control chat.message */ className={home.starters} size={size} layout="scroll" aria-label="Conversation starters" suggestions={HOME_STARTERS.slice(0, 3)} onValueChange={(id) => ask(HOME_STARTERS.find((starter) => starter.id === id)?.label ?? id)} onPreviewChange={(starter) => setPreview(starter?.label ?? null)} />
          </div>
        </PageBackdrop>
      </section>
    </>
  );
}

/* The waves behind the hospital's home, where the Shop has the prism and Family the sky, tuned as the site tunes it behind a page's title. */
function HomeScene() {
  const entry = backgroundEntry("waves")!;
  const { module } = useShaderSceneModule(true);
  return (
    <>
      {module && <module.ShaderScene className={home.scene} scene={entry.scene!} params={entry.page?.params} passes={{ ...entry.page?.passes, fadeTop: { on: false }, fadeBottom: { on: false } }} aria-hidden="true" />}
      <span className={`blur-shimmer ${home.loader}`} data-loading="true" aria-hidden="true" />
    </>
  );
}
