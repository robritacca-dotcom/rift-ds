"use client";

/**
 * Connecting an account at another bank, in three steps as a bank's own app
 * asks them: which bank, what Rift may read there, then which of the
 * accounts it found. The last step is the app's `connect-account` action
 * (lib/demos/family/features.ts), so what this dialog does, Rift AI and an agent
 * over MCP do with the same action, and it lands in Activity with Undo.
 *
 * No bank is contacted: the accounts a sign-in "finds" are the ledger's
 * (CONNECTABLE), and the sign-in itself is the one step left out.
 */

import { useState } from "react";
import { useAppConnection } from "rift-ds/app/client";
import { Banner } from "rift-ds/components/Banner/Banner";
import { Button } from "rift-ds/components/Button/Button";
import { Dialog } from "rift-ds/components/Dialog/Dialog";
import { List, ListItem } from "rift-ds/components/List/List";
import { SelectionCard } from "rift-ds/components/SelectionCard/SelectionCard";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Text } from "rift-ds/components/Text/Text";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { CONNECTABLE, INSTITUTIONS, type InstitutionId } from "@/data/family-ledger";
import type { AccountValues } from "@/lib/demos/family/features";
import { makeChange } from "./act";
import { BankMark } from "./BankMark";
import { cad, fromCents } from "./money";

type Step = "bank" | "consent" | "accounts";

export function ConnectAccount({ open, onOpenChange, connected }: { open: boolean; onOpenChange: (open: boolean) => void; /** The accounts already here, so one is never offered twice. */ connected: readonly { values: AccountValues }[] }) {
  const size = useTemplateDensity();
  const connection = useAppConnection();
  const [step, setStep] = useState<Step>("bank");
  const [bank, setBank] = useState<InstitutionId | null>(null);
  const [found, setFound] = useState<string | null>(null);
  const [owner, setOwner] = useState("mine");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const here = new Set(connected.map(({ values }) => `${values.institution}|${values.last4}`));
  const offered = CONNECTABLE.filter((account) => !here.has(`${INSTITUTIONS[account.institution].name}|${account.last4}`));
  const banks = [...new Set(offered.map((account) => account.institution))];
  const theirs = offered.filter((account) => account.institution === bank);
  const name = bank ? INSTITUTIONS[bank].name : "";

  const close = (next: boolean) => {
    onOpenChange(next);
    if (!next) {
      setStep("bank");
      setBank(null);
      setFound(null);
      setOwner("mine");
      setProblem(null);
    }
  };
  const connect = async () => {
    if (!found) return;
    setBusy(true);
    setProblem(null);
    try {
      await makeChange(connection, "connect-account", [], { found, owner });
      close(false);
    } catch (failure) {
      setProblem(failure instanceof Error ? failure.message : "It could not be connected. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const back = (to: Step) => <Button /* reach: action connect-account */ size={size} variant="tertiary" tone="neutral" label="Back" onClick={() => setStep(to)} />;
  return (
    <Dialog
      open={open}
      onOpenChange={close}
      size="md"
      title={step === "bank" ? "Connect an account" : step === "consent" ? `Connect ${name}` : `Accounts at ${name}`}
      description={step === "bank" ? "Pick the bank. You sign in there, and Rift is shown only what you agree to." : step === "consent" ? "This is what Rift asks the bank for." : "Pick the account to show beside the rest."}
      footer={
        step === "bank" ? (
          <Button /* reach: action connect-account */ size={size} label="Continue" disabled={!bank} onClick={() => setStep("consent")} />
        ) : step === "consent" ? (
          <>
            {back("bank")}
            <Button /* reach: action connect-account */ size={size} label={`Agree and sign in to ${name}`} onClick={() => setStep("accounts")} />
          </>
        ) : (
          <>
            {back("consent")}
            <Button /* reach: action connect-account */ size={size} label="Connect account" loading={busy} disabled={!found} onClick={() => void connect()} />
          </>
        )
      }
    >
      {step === "bank" ? (
        <SelectionCard /* reach: action connect-account */ aria-label="Bank" mode="radio" layout="grid" value={bank ?? ""} onValueChange={(value) => setBank(String(value) as InstitutionId)} options={banks.map((id) => ({ value: id, label: INSTITUTIONS[id].name, media: <BankMark id={id} size="title" /> }))} />
      ) : step === "consent" ? (
        <Stack gap="400">
          <List marker="check" size={size}>
            <ListItem>Read your account names, numbers and balances</ListItem>
            <ListItem>Read your transactions, back to the start of the year</ListItem>
            <ListItem>Keep both up to date each day</ListItem>
          </List>
          <Text tier="paragraph-sm" tone="neutral">
            Rift cannot move money at {name}, and never sees your password there. You can disconnect at any time. In this demo no bank is contacted: the sign-in is skipped and the accounts are sample ones.
          </Text>
        </Stack>
      ) : (
        <Stack gap="500">
          {problem ? <Banner variant="error" title={problem} /> : null}
          <SelectionCard /* reach: action connect-account */ aria-label={`Accounts at ${name}`} mode="radio" layout="list" value={found ?? ""} onValueChange={(value) => setFound(String(value))} options={theirs.map((account) => ({ value: account.id, label: `${account.name} ••${account.last4}`, description: account.kind.charAt(0).toUpperCase() + account.kind.slice(1), meta: cad(fromCents(account.balance)) }))} />
          <SelectionCard /* reach: action connect-account */ aria-label="Whose it is" mode="radio" layout="grid" value={owner} onValueChange={(value) => setOwner(String(value))} options={[{ value: "mine", label: "Mine", description: "Kurt can see it" }, { value: "joint", label: "Joint with Kurt", description: "You both control it" }]} />
        </Stack>
      )}
    </Dialog>
  );
}
