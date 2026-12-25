"use client";

/**
 * The header every card of a demo page's opening visuals wears. What a card draws
 * is its page's own (RiftVisuals.tsx), so no two pages start alike.
 */
import { Heading } from "rift-ds/components/Heading/Heading";
import { Text } from "rift-ds/components/Text/Text";
import styles from "./visuals.module.css";

/** The one header every card wears: what it shows, and across from it the period or the measure. */
export function CardHead({ title, note }: { title: string; note: string }) {
  return (
    <div className={styles.cardHead} data-arrival-still="">
      <Heading level={3} tier="title-body">
        {title}
      </Heading>
      <Text tier="paragraph-sm" tone="neutral">
        {note}
      </Text>
    </div>
  );
}
