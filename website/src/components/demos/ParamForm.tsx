"use client";

/**
 * An action's params as a form (lib/demos/engine/params.ts): one field per
 * param, of the kind it declares, so the page asks for exactly what Rift AI's
 * tool and an agent's demo_preview take, checked by the same validator. A
 * choice is a Dropdown, whatever its length, so a list can grow (more people,
 * more services) without the form changing shape, with a tick per row where it takes several, and a Combobox that takes typed words where the list is only a start (`other`); a record a Combobox of the ones the host lists for it, searchable by name
 * (`records`, read from the ledger as it stands); a time of day a TimePicker in
 * quarter hours; an amount a CurrencyInput, a number a NumberInput, a date a DateInput, minutes
 * an Input read as a duration ("1:30", "1.5h" or "90m", a bare number in
 * hours, as DataTable's duration editor reads it, through rift-ds/format), and text an Input. The form is controlled: the host keeps the values and the
 * problems the validator found, so its confirm and its readout see the same
 * values the form shows. A list of lines is not drawn yet; no action that takes
 * one is on a page.
 */

/* reach-file: tool propose_record_change, tool build_report */
import React from "react";
import { CurrencyInput } from "rift-ds/components/CurrencyInput/CurrencyInput";
import { DateInput } from "rift-ds/components/DateInput/DateInput";
import { NumberInput } from "rift-ds/components/NumberInput/NumberInput";
import { Combobox } from "rift-ds/components/Combobox/Combobox";
import { Dropdown, type DropdownOption } from "rift-ds/components/Dropdown/Dropdown";
import { TimePicker } from "rift-ds/components/TimePicker/TimePicker";
import { Input } from "rift-ds/components/Input/Input";
import { Textarea } from "rift-ds/components/Textarea/Textarea";
import { Grid } from "rift-ds/components/Grid/Grid";
import { Stack } from "rift-ds/components/Stack/Stack";
import { formatDuration, parseDuration } from "rift-ds/format";
import type { ParamSpec, ParamValues } from "@/lib/demos/engine/params";

/* Text this long or longer is written in a box of several lines. */
const LONG_TEXT = 200;

export interface ParamFormProps {
  spec: ParamSpec;
  values: ParamValues;
  onValuesChange: (values: ParamValues) => void;
  /** The validator's words for each param that failed, by the param's label: shown under its field. */
  problems?: string[];
  /** The records a `record` param may name, by its entity, as they stand now: what its Combobox offers. `values` are the form's own, for a param that narrows with another. */
  records?: (entity: string, values: ParamValues) => { value: string; label: string }[];
  /** A choice as its Dropdown shows it, such as with a company's logo: the option it is given, or one with an `icon`. */
  decorate?: (option: DropdownOption) => DropdownOption;
  /** A line under a param's field: what it means, or that what it holds is only suggested ("Suggested"). */
  hints?: Record<string, string | undefined>;
  currency?: string;
  locale?: string;
  size?: "default" | "compact";
  /** Sets the fields two across where the form has room, for one with many short choices. */
  columns?: 1 | 2;
  /** Puts focus in the first field when it is text, for a dialog that asks one thing. */
  autoFocus?: boolean;
}

export function ParamForm({ spec, values, onValuesChange, problems = [], records, decorate = (option) => option, hints = {}, currency, locale, size = "default", columns = 1, autoFocus = false }: ParamFormProps) {
  const set = (name: string, value: unknown) => onValuesChange({ ...values, [name]: value });
  /* A duration as typed, kept while it is being typed; the value is its whole minutes once it reads as one. */
  const [typed, setTyped] = React.useState<Record<string, string>>({});
  /* A problem names its param by label ("Amount must be at most …"), so each field takes its own. */
  const problemOf = (label: string) => problems.find((problem) => problem.startsWith(`${label} `));
  /* One field per param, then the runs of when-fields (a date, a start, an end) set side by side, wrapping where the form is narrow. */
  const field = ([name, kind]: [string, ParamSpec[string]]) => {
        const errorText = problemOf(kind.label);
        const common = { label: kind.label, error: Boolean(errorText), errorText, ...(hints[name] ? { helperText: hints[name] } : {}) };
        switch (kind.kind) {
          case "choice":
            if (kind.multiple)
              return (
                <Dropdown
                  key={name}
                  /* density: the host's size, which the studio's dialog takes from useTemplateDensity */
                  size={size}
                  {...common}
                  name={name}
                  multiple
                  placeholder="Pick any"
                  options={kind.options.map((option) => decorate({ ...option }))}
                  values={Array.isArray(values[name]) ? (values[name] as string[]) : []}
                  onValuesChange={(value) => set(name, value)}
                />
              );
            /* A list that is only where people start takes their own words too. */
            if (kind.other)
              return (
                <Combobox
                  key={name}
                  /* density: the host's size, which the studio's dialog takes from useTemplateDensity */
                  size={size}
                  {...common}
                  name={name}
                  placeholder="Pick or type one"
                  allowCustomValue
                  clearable={kind.optional}
                  options={kind.options.map((option) => decorate({ value: option.value, label: option.label }))}
                  value={typeof values[name] === "string" ? (values[name] as string) : ""}
                  onValueChange={(value) => set(name, Array.isArray(value) ? value[0] : value)}
                />
              );
            return (
              <Dropdown
                key={name}
                /* density: the host's size, which the studio's dialog takes from useTemplateDensity */
                size={size}
                {...common}
                name={name}
                options={kind.options.map((option) => decorate({ value: option.value, label: option.label }))}
                value={typeof values[name] === "string" ? (values[name] as string) : undefined}
                onValueChange={(value) => set(name, value)}
              />
            );
          case "record":
            return (
              <Combobox
                key={name}
                /* density: the host's size, which the studio's dialog takes from useTemplateDensity */
                size={size}
                {...common}
                name={name}
                options={records?.(kind.entity, values) ?? []}
                value={typeof values[name] === "string" ? (values[name] as string) : ""}
                onValueChange={(value) => set(name, Array.isArray(value) ? value[0] : value)}
              />
            );
          case "time":
            return <TimePicker key={name} /* density: the host's size, which the studio's dialog takes from useTemplateDensity */ size={size} {...common} name={name} locale={locale} stepMinutes={15} value={typeof values[name] === "string" ? (values[name] as string) : ""} onValueChange={(value) => set(name, value)} />;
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
          case "number":
            return <NumberInput key={name} /* density: the host's size, from useTemplateDensity */ size={size} {...common} name={name} min={typeof kind.min === "number" ? kind.min : undefined} max={typeof kind.max === "number" ? kind.max : undefined} value={typeof values[name] === "number" ? (values[name] as number) : ""} onValueChange={(value) => set(name, value ?? "")} />;
          case "date":
            return <DateInput key={name} calendar locale={locale} /* density: the host's size, which the studio's dialog takes from useTemplateDensity */ size={size} {...common} name={name} value={typeof values[name] === "string" ? (values[name] as string) : ""} onValueChange={(value) => set(name, value)} />;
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
          case "text":
            /* A passage, such as a description, has room to be read as it is written. */
            if ((kind.maxLength ?? 0) >= LONG_TEXT) return <div key={name} style={{ gridColumn: "1 / -1" }}><Textarea /* density: the host's size, from useTemplateDensity */ size={size} {...common} name={name} rows={3} maxLength={kind.maxLength} value={typeof values[name] === "string" ? (values[name] as string) : ""} onValueChange={(value: string) => set(name, value)} /></div>;
            return <Input key={name} /* density: the host's size, from useTemplateDensity */ size={size} {...common} name={name} autoFocus={autoFocus && name === Object.keys(spec)[0]} maxLength={kind.maxLength} value={typeof values[name] === "string" ? (values[name] as string) : ""} onValueChange={(value: string) => set(name, value)} />;
          default:
            return null;
        }
  };
  const runs: [string, ParamSpec[string]][][] = [];
  for (const entry of Object.entries(spec)) {
    const when = entry[1].kind === "date" || entry[1].kind === "time";
    const last = runs[runs.length - 1];
    if (when && last && (last[0][1].kind === "date" || last[0][1].kind === "time")) last.push(entry);
    else runs.push([entry]);
  }
  const fields = runs.map((run) =>
        run.length > 1 ? (
          <Grid key={run[0][0]} columns={Math.min(run.length, 4) as 2 | 3 | 4} minColumnWidth="8rem" gap="300">
            {run.map(field)}
          </Grid>
        ) : (
          field(run[0])
        ),
      );
  return columns === 2 ? <Grid columns={2} minColumnWidth="12rem" gap="300">{fields}</Grid> : <Stack gap="300">{fields}</Stack>;
}
