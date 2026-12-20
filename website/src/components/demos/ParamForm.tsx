"use client";

/**
 * An action's params as a form (lib/demos/engine/params.ts): one field per
 * param, of the kind it declares, so the page asks for exactly what Rift AI's
 * tool and an agent's demo_preview take, checked by the same validator. A
 * choice is a Dropdown, a record a Dropdown of the ones the host lists for it
 * (`records`, read from the ledger as it stands), an amount a CurrencyInput, a date a DateInput, minutes
 * an Input read as a duration ("1:30", "1.5h" or "90m", a bare number in
 * hours, as DataTable's duration editor reads it, through rift-ds/format). The form is controlled: the host keeps the values and the
 * problems the validator found, so its confirm and its readout see the same
 * values the form shows. A list of lines is not drawn yet; no action that takes
 * one is on a page.
 */

import React from "react";
import { CurrencyInput } from "rift-ds/components/CurrencyInput/CurrencyInput";
import { DateInput } from "rift-ds/components/DateInput/DateInput";
import { Dropdown } from "rift-ds/components/Dropdown/Dropdown";
import { Input } from "rift-ds/components/Input/Input";
import { Stack } from "rift-ds/components/Stack/Stack";
import { formatDuration, parseDuration } from "rift-ds/format";
import type { ParamSpec, ParamValues } from "@/lib/demos/engine/params";

export interface ParamFormProps {
  spec: ParamSpec;
  values: ParamValues;
  onValuesChange: (values: ParamValues) => void;
  /** The validator's words for each param that failed, by the param's label: shown under its field. */
  problems?: string[];
  /** The records a `record` param may name, by its entity, as they stand now: what its Dropdown offers. */
  records?: (entity: string) => { value: string; label: string }[];
  currency?: string;
  locale?: string;
  size?: "default" | "compact";
}

export function ParamForm({ spec, values, onValuesChange, problems = [], records, currency, locale, size = "default" }: ParamFormProps) {
  const set = (name: string, value: unknown) => onValuesChange({ ...values, [name]: value });
  /* A duration as typed, kept while it is being typed; the value is its whole minutes once it reads as one. */
  const [typed, setTyped] = React.useState<Record<string, string>>({});
  /* A problem names its param by label ("Amount must be at most …"), so each field takes its own. */
  const problemOf = (label: string) => problems.find((problem) => problem.startsWith(`${label} `));
  return (
    <Stack gap="300">
      {Object.entries(spec).map(([name, kind]) => {
        const errorText = problemOf(kind.label);
        const common = { label: kind.label, error: Boolean(errorText), errorText };
        switch (kind.kind) {
          case "choice":
          case "record":
            return (
              <Dropdown
                key={name}
                /* density: the host's size, which the studio's dialog takes from useTemplateDensity */
                size={size}
                {...common}
                name={name}
                options={kind.kind === "record" ? (records?.(kind.entity) ?? []) : kind.options.map((option) => ({ value: option.value, label: option.label }))}
                value={typeof values[name] === "string" ? (values[name] as string) : undefined}
                onValueChange={(value) => set(name, value)}
              />
            );
          case "amount":
            return (
              <CurrencyInput
                key={name}
                /* density: the host's size, which the studio's dialog takes from useTemplateDensity */
                size={size}
                {...common}
                name={name}
                currency={currency}
                locale={locale}
                value={typeof values[name] === "string" ? (values[name] as string) : null}
                onValueChange={(value) => set(name, value ?? "")}
              />
            );
          case "date":
            return <DateInput key={name} /* density: the host's size, which the studio's dialog takes from useTemplateDensity */ size={size} {...common} name={name} value={typeof values[name] === "string" ? (values[name] as string) : ""} onValueChange={(value) => set(name, value)} />;
          case "minutes":
            return (
              <Input
                key={name}
                /* density: the host's size, which the studio's dialog takes from useTemplateDensity */
                size={size}
                {...common}
                name={name}
                helperText={errorText ? undefined : "As 1:30, 1.5h or 90m"}
                value={typed[name] ?? (typeof values[name] === "number" ? formatDuration(values[name] as number) : "")}
                onValueChange={(value: string) => {
                  setTyped((was) => ({ ...was, [name]: value }));
                  const minutes = parseDuration(value);
                  /* What does not read as a duration goes to the validator as typed, which says so. */
                  set(name, value.trim() === "" ? "" : minutes ?? value);
                }}
              />
            );
          default:
            return null;
        }
      })}
    </Stack>
  );
}
