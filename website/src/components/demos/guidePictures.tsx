"use client";

/**
 * The picture on each demo's How it works page (HowItWorks.tsx): the library's own
 * panels and buttons, held still. It is one image to a screen reader and takes no
 * press, since the demo itself is where to try it.
 */
import { Button } from "rift-ds/components/Button/Button";
import { Icon } from "rift-ds/components/Icon/Icon";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Text } from "rift-ds/components/Text/Text";
import { agentMark } from "./AgentLogo";
import styles from "./guide.module.css";

export interface WaysInPictureProps {
  /** The demo's assistant, by name. */
  assistant: string;
  /** What a person does on the page, in a few words: "Tick orders, or open one and act." */
  onPage: string;
  /** Three changes as the log lists them, in the demo's own records: the first made on the page, the second on the assistant's card, the third by an agent. */
  changes: readonly [string, string, string];
}

/** Three ways in, one set of records. */
export function WaysInPicture({ assistant, onPage, changes }: WaysInPictureProps) {
  const ways = [
    { id: "page", title: "You, on the page", text: onPage, mark: <Icon name="touch_app" tile /> },
    { id: "assistant", title: `${assistant}, in the panel`, text: "Ask in words, answer on a card.", mark: <Icon name="auto_awesome" tile /> },
    { id: "agent", title: "Your agent, over MCP", text: "Claude or another, from its own app.", mark: <span className={styles.logo}>{agentMark("Claude", "idle").logo}</span> },
  ];
  const who = ["You, on the page", `You, on ${assistant}\u2019s card`, "Claude, over MCP"];
  return (
    <div className={styles.ways} role="img" aria-label={`Three ways in, you on the page, ${assistant} in its panel and your agent over MCP, all change one set of records, where every change is listed with who made it and an Undo.`}>
      <div className={styles.waysIn} inert>
        {ways.map((way) => (
          <div key={way.id} className={styles.way}>
            <Panel bordered className={styles.wayCard}>
              {way.mark}
              <div>
                <Text weight="emphasis">{way.title}</Text>
                <Text tier="paragraph-sm" tone="neutral">
                  {way.text}
                </Text>
              </div>
            </Panel>
            <span className={styles.wire} />
          </div>
        ))}
      </div>
      <div inert>
        <Panel bordered>
          <Text weight="emphasis">The same records, changed once</Text>
          <div className={styles.log}>
            {changes.map((what, at) => (
              <div key={what} className={styles.logRow}>
                <Text tier="paragraph-sm">{what}</Text>
                <Text tier="paragraph-sm" tone="neutral">
                  {who[at]}
                </Text>
                <Button /* density: compact by design, a picture of a log line */ size="compact" variant="tertiary" tone="neutral" label="Undo" />
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
