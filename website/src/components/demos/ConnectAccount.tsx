"use client";

/**
 * Connecting an account, as the first screen a business sees when an app links
 * a bank through Plaid: whose app it is, who does the linking, and one button.
 * The picture stops there. Nothing leaves the page: the banks are the demo's
 * own sample accounts, Continue adds the one picked with its sample data, by
 * the action Rift AI and an agent take (add-account), and no phone number,
 * login or bank detail is ever asked for. The mark is Plaid's trademark, shown
 * to name it; the note on the screen says the connection is a sample.
 */

/* reach-file: action add-account */
import React from "react";
import { Button } from "rift-ds/components/Button/Button";
import { Dialog } from "rift-ds/components/Dialog/Dialog";
import { Heading } from "rift-ds/components/Heading/Heading";
import { SelectionCard } from "rift-ds/components/SelectionCard/SelectionCard";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Text } from "rift-ds/components/Text/Text";
import BrandMark from "@/components/BrandMark/BrandMark";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { LINKED_THROUGH } from "@/lib/demos/rift-accounts";
import { seededRecord } from "@/lib/demos/rift-catalogue";
import { AccountMark } from "./AccountMark";
import styles from "./ConnectAccount.module.css";

/* Plaid's own mark, from its site's logo. */
const PLAID = "m18.6373.000202-14.548 3.80972-4.008 14.62884 5.014 5.14797-5.096 5.06313 3.773 14.69348 14.484 4.04707 5.096-5.06414 5.014 5.14696 14.547-3.80972 4.008-14.63086-5.013-5.14595 5.095-5.06313-3.772-14.69348-14.486-4.04707-5.094 5.06313zm-8.928 6.62358 7.663-2.00788 3.351 3.44006-4.887 4.85608zm16.822 1.47864 3.405-3.3835 7.63 2.13211-6.227 6.18726zm-21.859 9.13545 2.111-7.70529 6.125 6.28826-4.886 4.85608zm29.547-1.24331 6.227-6.18827 1.986 7.74064-3.404 3.3835zm-15.502-.12625 4.887-4.85608 4.807 4.93587-4.886 4.85608zm-7.814 7.76488 4.886-4.85608 4.809 4.93587-4.887 4.85608zm15.503.12726 4.886-4.85608 4.808 4.93587-4.887 4.85608zm-21.836 6.16605 3.406-3.38451 4.807 4.93688-6.225 6.18625zm14.021 1.59883 4.887-4.85608 4.808 4.93587-4.886 4.85608zm15.502.12726 4.887-4.85608 3.351 3.43905-2.111 7.70529zm-24.656 8.96981 6.226-6.18827 4.809 4.93587-3.405 3.38451zm16.843-1.20493 4.886-4.85608 6.126 6.28826-7.662 2.00687z";

export function ConnectAccount({ waiting, onConnect, onClose }: { /** The accounts there are to connect. */ waiting: readonly { value: string; label: string }[]; onConnect: (id: string) => void; onClose: () => void }) {
  const size = useTemplateDensity();
  const [picked, setPicked] = React.useState("");
  return (
    <Dialog open size="sm" title="Connect account" titleHidden onOpenChange={(open) => !open && onClose()}>
      <Stack gap="500">
        <div className={styles.marks} aria-hidden="true">
          <span className={styles.app}>
            <BrandMark />
          </span>
          <span className={styles.plaid}>
            <svg viewBox="0 0 48 48">
              <path d={PLAID} />
            </svg>
          </span>
        </div>
        <Heading level={3} tier="heading-3" align="center">{`Rift uses ${LINKED_THROUGH} to connect your accounts`}</Heading>
        {waiting.length ? (
          <SelectionCard
            aria-label="Select your account"
            value={picked}
            onValueChange={(next) => setPicked(String(next))}
            options={waiting.map(({ value, label }) => ({ value, label, icon: <AccountMark institution={String(seededRecord(value)?.institution)} /> }))}
          />
        ) : (
          <Text tier="paragraph-sm" tone="neutral" align="center">Every account there is to connect is already here.</Text>
        )}
        <Stack gap="300">
          <Text tier="caption" tone="neutral" align="center">Sample connection. No bank is contacted, and you are never asked to sign in.</Text>
          <Button size={size} variant="primary" label="Continue" disabled={!picked} onClick={() => onConnect(picked)} />
        </Stack>
      </Stack>
    </Dialog>
  );
}
