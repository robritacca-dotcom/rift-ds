import type { AccountValues } from "@/lib/demos/family/features";
import { BankMark, bankNamed } from "./BankMark";
import { cad } from "./money";

type AccountRecord = { id: string; values: AccountValues };

/**
 * Accounts as the choices of a From field: each with the mark of the bank it is held at, its name, the end of its number and what it holds, in the
 * family's own order. Every action that asks which account money leaves draws its choices here, so they read the same everywhere.
 */
export const accountChoices = (accounts: readonly AccountRecord[]) =>
  [...accounts]
    .sort((x, y) => x.values.order - y.values.order)
    .map(({ id, values }) => ({ value: id, label: `${values.name}${values.last4 ? ` ••${values.last4}` : ""}, ${cad(values.balance)}`, icon: <BankMark id={bankNamed(values.institution)} size="inline" /> }));

/** The Rift chequing and savings accounts the person controls: the only accounts money is sent from. `except` leaves one out, the account the money is going to. */
export const riftCash = (accounts: readonly AccountRecord[] | null | undefined, except?: string) =>
  accountChoices((accounts ?? []).filter(({ id, values }) => id !== except && values.institution === "Rift" && values.access === "control" && ["chequing", "savings"].includes(values.kind)));
