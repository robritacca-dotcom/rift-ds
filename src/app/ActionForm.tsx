'use client';

/**
 * An action's inputs as a form: one field for each param, of the kind it
 * declares, so a page asks for exactly what the assistant and an agent are asked
 * for, checked by the same server. Controlled: the host keeps the values and the
 * problems. `AppActionButton` is this in a dialog, and all most pages need.
 */

import { Button } from '../components/Button/Button';
import { Combobox } from '../components/Combobox/Combobox';
import { CurrencyInput } from '../components/CurrencyInput/CurrencyInput';
import { DateInput } from '../components/DateInput/DateInput';
import { Dropdown } from '../components/Dropdown/Dropdown';
import { Input } from '../components/Input/Input';
import { Stack } from '../components/Stack/Stack';
import { Textarea } from '../components/Textarea/Textarea';
import { TimePicker } from '../components/TimePicker/TimePicker';
import { ToggleSwitch } from '../components/ToggleSwitch/ToggleSwitch';
import { formatDuration, parseDuration } from '../format';
import { useState } from 'react';
import { useAppRecords } from './AppProvider';
import type { ParamKind, ParamSpec, ParamValues } from './params';

type ActionFormOwnProps = {
  /** The action's params, as its form carries them. */
  params: ParamSpec;
  /** Each param's value, by name. */
  values: ParamValues;
  /** Called with every value when one changes. */
  onValuesChange: (values: ParamValues) => void;
  /** What the server said was wrong, shown under the field each one names by its label. */
  problems?: readonly string[];
  /** The currency amounts are typed in, as "CAD". */
  currency?: string;
  /** Field height: `compact` in a dense layout. */
  size?: 'default' | 'compact';
  /** The button that adds a line to a list. */
  addLineLabel?: string;
  /** The button that takes a line out of a list. */
  removeLineLabel?: string;
  /** Under a field of minutes, how it may be typed. */
  durationHint?: string;
};

export type ActionFormProps = ActionFormOwnProps;

/* A text field at this length or over is drawn as a box. */
const LONG_TEXT = 120;

type FieldProps = {
  name: string;
  kind: ParamKind;
  value: unknown;
  onValueChange: (value: unknown) => void;
  error?: string;
} & Pick<ActionFormProps, 'currency' | 'size' | 'durationHint'>;

/* A record picked by its name, from the records the person may see. */
function RecordField({ kind, value, onValueChange, error, size }: FieldProps & { kind: Extract<ParamKind, { kind: 'record' }> }) {
  const { records } = useAppRecords(kind.entity);
  /* The name the app gives it; a guess only for records from an older server, which sent none. */
  const nameOf = (values: Record<string, unknown>, id: string, name?: string) => name ?? String(values.name ?? values.title ?? values.number ?? id);
  return (
    <Combobox
      size={size}
      label={kind.label}
      required={!kind.optional}
      loading={records === null}
      options={(records ?? []).map((record) => ({ value: record.id, label: nameOf(record.values, record.id, record.name) }))}
      value={typeof value === 'string' ? value : ''}
      onValueChange={(next) => onValueChange(Array.isArray(next) ? next[0] : next)}
      error={Boolean(error)}
      errorText={error}
    />
  );
}

function ParamField(props: FieldProps) {
  const { name, kind, value, onValueChange, error, currency, size, durationHint } = props;
  /* A duration or a number as it is typed, kept until it reads as one. */
  const [typed, setTyped] = useState<string | null>(null);
  const common = { size, name, label: kind.label, error: Boolean(error), errorText: error, required: !kind.optional };
  switch (kind.kind) {
    case 'choice':
      if (kind.multiple) return <Dropdown {...common} multiple options={[...kind.options]} values={Array.isArray(value) ? value : []} onValuesChange={onValueChange} />;
      if (kind.other) return <Combobox {...common} allowCustomValue clearable={kind.optional} options={kind.options.map((option) => ({ value: option.value, label: option.label }))} value={typeof value === 'string' ? value : ''} onValueChange={(next) => onValueChange(Array.isArray(next) ? next[0] : next)} />;
      return <Dropdown {...common} options={kind.options.map((option) => ({ value: option.value, label: option.label }))} value={typeof value === 'string' ? value : undefined} onValueChange={onValueChange} />;
    case 'amount':
      return <CurrencyInput {...common} currency={currency} value={typeof value === 'string' && value !== '' ? value : null} onValueChange={(next) => onValueChange(next ?? '')} />;
    case 'date':
      return <DateInput {...common} calendar value={typeof value === 'string' ? value : ''} onValueChange={onValueChange} />;
    case 'time':
      return <TimePicker {...common} stepMinutes={15} value={typeof value === 'string' ? value : ''} onValueChange={onValueChange} />;
    case 'flag':
      return <ToggleSwitch size={size} label={kind.label} checked={value === true} onCheckedChange={onValueChange} />;
    case 'record':
      return <RecordField {...props} kind={kind} />;
    case 'text':
      return !kind.singleLine && (kind.maxLength ?? 0) >= LONG_TEXT ? (
        <Textarea {...common} maxLength={kind.maxLength} value={typeof value === 'string' ? value : ''} onValueChange={onValueChange} />
      ) : (
        <Input {...common} maxLength={kind.maxLength} value={typeof value === 'string' ? value : ''} onValueChange={onValueChange} />
      );
    case 'number':
      return (
        <Input
          {...common}
          inputMode="decimal"
          value={typed ?? (typeof value === 'number' ? String(value) : '')}
          onValueChange={(next) => {
            setTyped(next);
            const number = Number(next);
            onValueChange(next.trim() === '' ? '' : Number.isFinite(number) ? number : next);
          }}
        />
      );
    case 'minutes':
      return (
        <Input
          {...common}
          helperText={error ? undefined : durationHint}
          value={typed ?? (typeof value === 'number' ? formatDuration(value) : '')}
          onValueChange={(next) => {
            setTyped(next);
            onValueChange(next.trim() === '' ? '' : (parseDuration(next) ?? next));
          }}
        />
      );
    case 'lines':
      return null;
  }
}

/** An action's inputs, one field for each param. */
export function ActionForm({ params, values, onValuesChange, problems = [], currency, size = 'default', addLineLabel = 'Add a line', removeLineLabel = 'Remove this line', durationHint = 'As 1:30, 1.5h or 90m' }: ActionFormProps) {
  /* The server names a param by its label: "Amount must be at most 50.00." */
  const errorOf = (label: string) => problems.find((problem) => problem.startsWith(`${label} `));
  const set = (name: string, value: unknown) => onValuesChange({ ...values, [name]: value });
  return (
    <Stack gap="400">
      {Object.entries(params).map(([name, kind]) => {
        if (kind.kind !== 'lines') return <ParamField key={name} name={name} kind={kind} value={values[name]} onValueChange={(value) => set(name, value)} error={errorOf(kind.label)} currency={currency} size={size} durationHint={durationHint} />;
        const lines = (Array.isArray(values[name]) ? values[name] : []) as ParamValues[];
        return (
          <Stack key={name} gap="300" role="group" aria-label={kind.label}>
            {lines.map((line, index) => (
              <Stack key={index} gap="200">
                <ActionForm
                  params={kind.fields}
                  values={line}
                  onValuesChange={(next) => set(name, lines.map((row, at) => (at === index ? next : row)))}
                  problems={problems.flatMap((problem) => (problem.startsWith(`${kind.label}, line ${index + 1}: `) ? [problem.slice(`${kind.label}, line ${index + 1}: `.length)] : []))}
                  currency={currency}
                  size={size}
                  durationHint={durationHint}
                />
                <div>
                  <Button size="compact" variant="tertiary" tone="neutral" iconLeft="delete" label={removeLineLabel} onClick={() => set(name, lines.filter((_, at) => at !== index))} />
                </div>
              </Stack>
            ))}
            <div>
              <Button size="compact" variant="secondary" tone="neutral" iconLeft="add" label={addLineLabel} disabled={lines.length >= kind.maxLines} onClick={() => set(name, [...lines, {}])} />
            </div>
          </Stack>
        );
      })}
    </Stack>
  );
}
