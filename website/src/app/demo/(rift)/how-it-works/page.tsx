/**
 * /demo/how-it-works: How it works' index (RiftDemoGroup in
 * components/demos/RiftDemo.tsx): what the demo is, as a picture, then every
 * control. The controls are the demo registry's (data/demos/registry.json), the
 * rows Rift AI and demo_overview explain them from; a row's `guide` is how this
 * page lists it: its group, its icon and one short sentence.
 */

import type { Metadata } from "next";
import { Heading } from "rift-ds/components/Heading/Heading";
import { Icon } from "rift-ds/components/Icon/Icon";
import { Prose } from "rift-ds/components/Prose/Prose";
import { Text } from "rift-ds/components/Text/Text";
import { GuideSection } from "@/components/demos/guide";
import styles from "@/components/demos/guide.module.css";
import { WaysInPicture } from "@/components/demos/guidePictures";
import { RiftDemoGroup } from "@/components/demos/RiftDemo";
import { demoById } from "@/data/demos";

export const metadata: Metadata = { title: "How it works" };

const controls = demoById("rift")!.controls.flatMap(({ id, label, guide }) => (guide ? [{ id, label, ...guide }] : []));
const groups = [...new Set(controls.map((control) => control.group))];

export default function HowItWorksPage() {
  return (
    <RiftDemoGroup id="how-it-works">
      <Prose>
        <p>A small business&apos;s back office over fictional records. Change them yourself, ask Rift AI, or connect an agent such as Claude: every change shows everywhere at once, and any of it can be undone.</p>
      </Prose>
      <WaysInPicture />
      <GuideSection id="every-control" title="Every control">
        <div className={styles.controls}>
          {groups.map((group) => (
            <div key={group} className={styles.controlGroup}>
              <Heading level={3} tier="title-body">
                {group}
              </Heading>
              <dl className={styles.controlList}>
                {controls
                  .filter((control) => control.group === group)
                  .map((control) => (
                    <div key={control.id} className={styles.control}>
                      <Icon name={control.icon} tone="neutral" />
                      <dt>
                        <Text as="span" weight="emphasis">
                          {control.label}
                        </Text>
                      </dt>
                      <dd>
                        <Text as="span" tone="neutral">
                          {control.brief}
                        </Text>
                      </dd>
                    </div>
                  ))}
              </dl>
            </div>
          ))}
        </div>
      </GuideSection>
    </RiftDemoGroup>
  );
}
