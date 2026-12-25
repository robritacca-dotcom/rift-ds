"use client";

/**
 * Connecting a storefront, as an app does it: pick the service, see what the
 * app asks it for, allow it, then choose the account its sales are paid into.
 * A real one hands over to the service to sign in at the second screen; the
 * picture stops there. Nothing leaves the page, no login or key is asked for,
 * and the last button adds the storefront by the action Rift AI and an agent
 * take (add-storefront). Its fee and how often it pays out are the service's,
 * so they are shown and never asked.
 */

/* reach-file: action add-storefront */
import React from "react";
import { Button } from "rift-ds/components/Button/Button";
import { DescriptionList } from "rift-ds/components/DescriptionList/DescriptionList";
import { Dialog } from "rift-ds/components/Dialog/Dialog";
import { Dropdown } from "rift-ds/components/Dropdown/Dropdown";
import { Heading } from "rift-ds/components/Heading/Heading";
import { Icon } from "rift-ds/components/Icon/Icon";
import { SelectionCard } from "rift-ds/components/SelectionCard/SelectionCard";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Text } from "rift-ds/components/Text/Text";
import BrandMark from "@/components/BrandMark/BrandMark";
import { useOrderEdits } from "@/components/templates/MerchantSales/orderEdits";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { catalogueRecord, fieldText } from "@/lib/demos/rift-catalogue";
import { paramsNow } from "@/lib/demos/rift-record-actions";
import { withMark } from "./BusinessMark";
import { StorefrontMark } from "./StorefrontMark";
import styles from "./ConnectAccount.module.css";

/* What an app like this one asks a storefront for: what its pages show, and the one thing it changes there. */
const ACCESS = [
  { icon: "receipt_long", words: "See your orders and refunds" },
  { icon: "inventory_2", words: "See and update your listings and prices" },
  { icon: "payments", words: "See your payouts and fees" },
] as const;

const SAMPLE = "Sample connection. The storefront is not contacted.";

export function ConnectStorefront({ waiting, onConnect, onClose }: { /** The storefronts there are to connect. */ waiting: readonly { value: string; label: string }[]; /** Called with the storefront's id and the account it pays into. */ onConnect: (id: string, into: string) => void; onClose: () => void }) {
  const size = useTemplateDensity();
  const { valuesOf, edits } = useOrderEdits();
  const [step, setStep] = React.useState<"pick" | "allow" | "payout">("pick");
  const [picked, setPicked] = React.useState("");
  const [chosen, setChosen] = React.useState<string>();
  const shop = picked ? catalogueRecord(picked, edits) : null;
  const name = String(shop?.name ?? "");
  const into = paramsNow("add-storefront", (id) => Boolean(valuesOf(id)?.listed)).into;
  const accounts = into?.kind === "choice" ? into.options : [];
  const paid = chosen ?? accounts.find(({ value }) => value === shop?.into)?.value ?? accounts[0]?.value;
  const title = step === "pick" ? "Connect a storefront" : step === "allow" ? `Allow Rift to connect to ${name}` : `Where should ${name} pay you?`;
  return (
    <Dialog open size="sm" title={title} titleHidden onOpenChange={(open) => !open && onClose()}>
      <Stack gap="500">
        <div className={styles.marks} aria-hidden="true">
          <span className={styles.app}>
            <BrandMark />
          </span>
          {step !== "pick" ? (
            <span className={styles.shop}>
              <StorefrontMark name={name} />
            </span>
          ) : null}
        </div>
        <Heading level={3} tier="heading-3" align="center">{title}</Heading>
        {step === "pick" ? (
          <>
            {waiting.length ? (
              <SelectionCard aria-label="Select a storefront" value={picked} onValueChange={(next) => setPicked(String(next))} options={waiting.map(({ value, label }) => ({ value, label, icon: <StorefrontMark name={label} size="row" /> }))} />
            ) : (
              <Text tier="paragraph-sm" tone="neutral" align="center">Every storefront there is to connect is already here.</Text>
            )}
            <Stack gap="300">
              <Text tier="caption" tone="neutral" align="center">{SAMPLE}</Text>
              <Button size={size} variant="primary" label="Continue" disabled={!picked} onClick={() => setStep("allow")} />
            </Stack>
          </>
        ) : step === "allow" ? (
          <>
            <Stack gap="300" as="ul" className={styles.access}>
              {ACCESS.map(({ icon, words }) => (
                <Stack key={icon} as="li" direction="row" gap="300" align="center">
                  <Icon name={icon} size="500" />
                  <Text as="span">{words}</Text>
                </Stack>
              ))}
            </Stack>
            <Stack gap="300">
              <Text tier="caption" tone="neutral" align="center">{`Sample connection. With a real shop, ${name} asks you to sign in here.`}</Text>
              <Button size={size} variant="primary" label="Allow access" onClick={() => setStep("payout")} />
              <Button size={size} variant="secondary" tone="neutral" label="Back" onClick={() => setStep("pick")} />
            </Stack>
          </>
        ) : (
          <>
            <Dropdown size={size} label="Paid into" name="into" options={accounts.map(({ value, label }) => withMark({ value, label }))} value={paid} onValueChange={setChosen} />
            <DescriptionList
              size={size}
              items={[
                { term: `${name}'s fee`, details: `${fieldText("storefronts", "fee", shop?.fee)} of each sale` },
                { term: "Pays out", details: fieldText("storefronts", "payout", shop?.payout) },
              ]}
            />
            <Stack gap="300">
              <Button size={size} variant="primary" label={`Connect ${name}`} disabled={!paid} onClick={() => paid && onConnect(picked, paid)} />
              <Button size={size} variant="secondary" tone="neutral" label="Back" onClick={() => setStep("allow")} />
            </Stack>
          </>
        )}
      </Stack>
    </Dialog>
  );
}
