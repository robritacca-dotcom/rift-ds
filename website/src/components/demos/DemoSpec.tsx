/**
 * A demo's spec as a page, under its How it works: who the demo is for, what
 * they want from it, and for each flow what they want there and what the app
 * can do and the whole conversations through it, then how each is tested. Written once and drawn by every
 * demo from its own spec (lib/demos/spec.ts), so the page, the app and the
 * evals read one file.
 *
 * Nothing here is typed that the data can say: a capability's permission is its
 * action's own (`impact`), its example is the request the evals ask, and the
 * number of cases is counted from the checks each capability is put through.
 */

import type { AppDefinition } from "rift-ds/app";
import { Heading } from "rift-ds/components/Heading/Heading";
import { Prose } from "rift-ds/components/Prose/Prose";
import { Table } from "rift-ds/components/Table/Table";
import { EVAL_CHECKS, casesFor, holdSpec, requestOf, type DemoSpec as Spec, type SpecCapability } from "@/lib/demos/spec";
import { GuideLabel, GuideLinks, GuideSection } from "./guide";
import styles from "./guide.module.css";

/** Where a capability's permission starts: the spec says whether its change waits, and spec.test.ts holds that to the app. */
const startsOn = (capability: SpecCapability): string => (capability.refuses ? "Never made" : capability.waits ? "Ask first" : "Always allow");

export function DemoSpec({ app, spec, howItWorksPath }: { app: AppDefinition; spec: Spec; /** The demo's How it works page, which this one sits under. */ howItWorksPath: string }) {
  holdSpec(app, spec);
  const capabilities = spec.flows.flatMap((flow) => flow.capabilities);
  const cases = capabilities.reduce((sum, capability) => sum + casesFor(capability).reduce((made, row) => made + row.cases, 0), 0);
  const journeys = spec.flows.reduce((sum, flow) => sum + (flow.journeys?.length ?? 0), 0);
  const first = spec.persona.name.split(" ")[0];

  return (
    <>
      <GuideSection id="who" scale="reading" title="Who it is for">
        <div>
          <Heading level={3} tier="title-body">
            {spec.persona.name}
          </Heading>
          <p className={styles.lead}>{spec.persona.role}</p>
        </div>
        <Prose>
          <p>{spec.persona.about}</p>
        </Prose>
      </GuideSection>

      <GuideSection id="goals" scale="reading" title={`What ${first} wants from it`} lead={`Everything ${app.assistant} does here is held to these.`}>
        <Prose>
          <ol>
            {spec.goals.map((goal) => (
              <li key={goal}>{goal}</li>
            ))}
          </ol>
        </Prose>
      </GuideSection>

      <GuideSection id="flows" scale="reading" title={`What ${first} can do`} lead={`${spec.flows.length} parts of the app, each with what ${first} wants from it, what can be done there and the whole conversations it is held to.`}>
        {spec.flows.map((flow) => (
          <GuideSection key={flow.id} id={flow.id} level={3} scale="reading" title={flow.name} lead={flow.about}>
            <GuideLabel>What {first} wants here</GuideLabel>
            <Prose>
              <ul>
                {flow.goals.map((goal) => (
                  <li key={goal}>{goal}</li>
                ))}
              </ul>
            </Prose>
            <GuideLabel>What can be done</GuideLabel>
            <Table /* density: a reading page, drawn at the article's size */
              bordered
              caption={`What can be done in ${flow.name.toLowerCase()}`}
              captionHidden
              columns={[
                { key: "can", header: "They can", rowHeader: true },
                { key: "say", header: "Asked like this" },
                { key: "starts", header: `${app.assistant} starts on`, noWrap: true },
              ]}
              rows={flow.capabilities.map((capability) => ({
                id: capability.id,
                cells: { can: capability.can, say: `\u201c${requestOf(capability.try)}\u201d`, starts: startsOn(capability) },
              }))}
            />
            {flow.journeys && flow.journeys.length > 0 && (
              <>
                <GuideLabel>Whole conversations, each judged by where the records end</GuideLabel>
                <Table /* density: a reading page, drawn at the article's size */
                  bordered
                  caption={`Whole conversations through ${flow.name.toLowerCase()}`}
                  captionHidden
                  columns={[
                    { key: "story", header: "The situation", rowHeader: true },
                    { key: "starts", header: "It starts" },
                    { key: "ends", header: "It must end with" },
                  ]}
                  rows={flow.journeys.map((journey) => ({
                    id: journey.id,
                    cells: { story: journey.story, starts: `\u201c${journey.turns[0]}\u201d`, ends: journey.outcome },
                  }))}
                />
              </>
            )}
          </GuideSection>
        ))}
      </GuideSection>

      <GuideSection
        id="tested"
        scale="reading"
        title="How it is tested"
        lead={`Nobody can type every way of asking, so each thing ${first} can do is asked again in the ways people really ask, and the reply is judged by what was done, never by its wording.`}
      >
        <Prose>
          <p>
            Each request above is asked of {app.assistant} as written, then changed one way at a time. That makes {cases} cases from {capabilities.length} things {first} can do, with none written by hand, and a new one joins the day its line is added here. Before any of them reaches a model, each request is made against the app with no model, to prove it has an answer.
          </p>
          {journeys > 0 && (
            <p>
              One request is not a shift at the desk, so {journeys} whole conversations are played too, each several things said in a row in a department of its own. {first}’s side is a script: each thing said, the answer to each question, and Allow once on a change that waits. A conversation passes when the records end where it says, however {app.assistant} got there, and fails if it asks for the same thing twice.
            </p>
          )}
        </Prose>
        <Table /* density: a reading page, drawn at the article's size */
          bordered
          caption="The ways each request is asked again"
          captionHidden
          columns={[
            { key: "name", header: "Asked", rowHeader: true, noWrap: true },
            { key: "asks", header: "What changes" },
            { key: "holds", header: "What must hold" },
          ]}
          rows={EVAL_CHECKS.map((check) => ({ id: check.id, cells: { name: check.name, asks: check.asks, holds: check.holds } }))}
        />
        <GuideLinks links={[{ href: howItWorksPath, label: "How it works" }, { href: app.permissionsPath!, label: "AI permissions" }]} />
      </GuideSection>
    </>
  );
}
