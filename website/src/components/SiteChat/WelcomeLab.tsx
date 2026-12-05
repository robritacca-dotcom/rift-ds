"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "rift-ds/components/Button/Button";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import { InspectorDropdown } from "rift-ds/components/Inspector/InspectorDropdown";
import { InspectorInput } from "rift-ds/components/Inspector/InspectorInput";
import { InspectorSegmentedControl } from "rift-ds/components/Inspector/InspectorSegmentedControl";
import { InspectorToggleSwitch } from "rift-ds/components/Inspector/InspectorToggleSwitch";
import {
  SITE_WELCOME,
  readWelcomeLab,
  serverWelcome,
  subscribeWelcomeLab,
  writeWelcomeLab,
  type SiteWelcome,
} from "./welcome";
import styles from "./WelcomeLab.module.css";

/**
 * The Welcome lab: a dev-server-only panel for trying the site chat's
 * welcome screen on the real chat. Every lever writes a session override
 * (./welcome.ts) that the chat reads at once; Copy puts the combination on
 * the clipboard as a `SITE_WELCOME` literal to paste back into welcome.ts,
 * and Reset drops the override. SiteChatMount loads it only when
 * NODE_ENV is development, so no production bundle carries it.
 */
export default function WelcomeLab() {
  const welcome = useSyncExternalStore(subscribeWelcomeLab, readWelcomeLab, serverWelcome);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const patch = (next: Partial<SiteWelcome>) => writeWelcomeLab({ ...welcome, ...next });
  const changed = JSON.stringify(welcome) !== JSON.stringify(SITE_WELCOME);

  if (!open) {
    return (
      <div className={styles.lab}>
        <Button
          size="compact"
          variant="secondary"
          label={changed ? "Welcome lab (changed)" : "Welcome lab"}
          onClick={() => setOpen(true)}
        />
      </div>
    );
  }

  const copy = async () => {
    await navigator.clipboard.writeText(
      `export const SITE_WELCOME: SiteWelcome = ${JSON.stringify(welcome, null, 2)};\n`,
    );
    setCopied(true);
  };

  return (
    <div className={`${styles.lab} ${styles.panel}`} role="region" aria-label="Welcome lab">
      <div className={styles.head}>
        <span className={styles.title}>Welcome lab</span>
        <IconButton icon="close" label="Close the welcome lab" size="compact" onClick={() => setOpen(false)} />
      </div>
      <InspectorSegmentedControl
        size="compact"
        label="Align"
        value={welcome.align}
        options={[
          { value: "start", label: "Left" },
          { value: "center", label: "Centre" },
        ]}
        onValueChange={(align) => patch({ align: align as SiteWelcome["align"] })}
      />
      <InspectorToggleSwitch size="compact" label="Logo" checked={welcome.logo} onCheckedChange={(logo) => patch({ logo })} />
      <InspectorToggleSwitch
        size="compact"
        label="Greeting"
        checked={welcome.greeting}
        onCheckedChange={(greeting) => patch({ greeting })}
      />
      <InspectorSegmentedControl
        size="compact"
        label="Tagline"
        value={welcome.tagline}
        options={[
          { value: "text", label: "Text" },
          { value: "greeting", label: "Time of day" },
          { value: "off", label: "Off" },
        ]}
        onValueChange={(tagline) => patch({ tagline: tagline as SiteWelcome["tagline"] })}
      />
      {welcome.tagline === "text" && (
        <InspectorInput
          size="compact"
          label="Tagline text"
          value={welcome.taglineText}
          onValueChange={(taglineText) => patch({ taglineText })}
        />
      )}
      <InspectorInput
        size="compact"
        label="Paragraph"
        placeholder="None"
        value={welcome.description}
        onValueChange={(description) => patch({ description })}
      />
      <InspectorDropdown
        size="compact"
        label="Starters"
        value={welcome.starters}
        options={[
          { value: "chips", label: "Chips" },
          { value: "list", label: "List, one line" },
          { value: "list-stacked", label: "List, stacked" },
        ]}
        onValueChange={(starters) => patch({ starters: starters as SiteWelcome["starters"] })}
      />
      {welcome.starters !== "chips" && (
        <InspectorToggleSwitch
          size="compact"
          label="Numbered"
          checked={welcome.startersNumbered}
          onCheckedChange={(startersNumbered) => patch({ startersNumbered })}
        />
      )}
      {welcome.starters !== "chips" && (
        <InspectorInput
          size="compact"
          label="List title"
          placeholder="None"
          value={welcome.startersTitle}
          onValueChange={(startersTitle) => patch({ startersTitle })}
        />
      )}
      <div className={styles.actions}>
        <Button size="compact" variant="secondary" label="Reset" onClick={() => writeWelcomeLab(null)} disabled={!changed} />
        <Button
          size="compact"
          variant="primary"
          label={copied ? "Copied" : "Copy config"}
          onClick={copy}
          onBlur={() => setCopied(false)}
        />
      </div>
    </div>
  );
}
