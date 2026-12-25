'use client';

/**
 * The parts a settings page is built from, so a new setting is one more of
 * them, whatever its control:
 *
 *  - SettingsGroup: a heading over its rows, a rule between one group and the next
 *    (`roomy` for rows that hold a grid of cards).
 *  - SettingsRow: what the setting is and a sentence on why (with a link where it
 *    helps) on the left; its value and its control on the right; an icon
 *    tile leading it when it reports a status.
 *  - SettingsFields: labelled controls set side by side, two to a row, for settings
 *    read together (a pair of selects, a pair of sliders).
 *  - EditableSetting: a row with an Edit that turns it into its field, with
 *    Save and Cancel.
 *  - ImageSetting: a row that picks a picture from the reader's device.
 *
 * They hold no settings: each hands the new value to the callback you pass.
 * This file is yours.
 */

import { useRef, useState, type ReactNode } from 'react';
import { Avatar } from 'rift-ds/components/Avatar/Avatar';
import { Button } from 'rift-ds/components/Button/Button';
import { Input } from 'rift-ds/components/Input/Input';
import styles from './SettingsRows.module.css';

/** The groups of one section, in a column. */
export function SettingsGroups({ children }: { children: ReactNode }) {
  return <div className={styles.groups}>{children}</div>;
}

/** A heading over its rows; a rule parts one group from the next. `roomy` sets the rows further apart, for ones that hold a grid of cards. With no `title`, `label` names it to a screen reader. */
export function SettingsGroup({ title, label = 'More settings', roomy, children }: { title?: string; label?: string; roomy?: boolean; children: ReactNode }) {
  return (
    <section className={styles.group} aria-label={title ? undefined : label}>
      {title ? <h2 className={styles.groupTitle}>{title}</h2> : null}
      <div className={roomy ? `${styles.rows} ${styles.roomy}` : styles.rows}>{children}</div>
    </section>
  );
}

/**
 * One setting: the label and its sentence, its value, its control, and an
 * icon tile leading it when it reports a status. Leave the label out when the
 * page's title already names its one setting.
 */
export function SettingsRow({
  label,
  description,
  value,
  control,
  icon,
  status,
  below,
}: {
  label?: string;
  description?: ReactNode;
  value?: ReactNode;
  control?: ReactNode;
  icon?: ReactNode;
  status?: 'positive' | 'default';
  below?: ReactNode;
}) {
  return (
    <div className={styles.row}>
      {icon ? (
        <span className={styles.tile} data-status={status ?? 'default'}>
          {icon}
        </span>
      ) : null}
      <div className={styles.text}>
        {label ? <span className={styles.label}>{label}</span> : null}
        {description ? <span className={styles.description}>{description}</span> : null}
      </div>
      {value !== undefined || control ? (
        <div className={styles.end}>
          {value !== undefined ? <span className={styles.value}>{value}</span> : null}
          {control}
        </div>
      ) : null}
      {below ? <div className={styles.below}>{below}</div> : null}
    </div>
  );
}

/** Labelled controls side by side, two to a row, one on a phone. */
export function SettingsFields({ children }: { children: ReactNode }) {
  return <div className={styles.fields}>{children}</div>;
}

export interface EditableSettingProps {
  label: string;
  description?: string;
  value: string;
  /** Saves the new value. Return a sentence to refuse it, which shows under the field; return nothing to accept it. A promise is waited for. */
  onSave: (value: string) => string | undefined | void | Promise<string | undefined | void>;
  type?: 'text' | 'email' | 'tel' | 'password';
  /** The words before the field, such as the address a name is part of. */
  prefix?: string;
  /** Writes the value with its middle hidden, behind a Reveal. */
  mask?: (value: string) => string;
}

/** A row edited in place: its value and an Edit at rest; its field, Save and Cancel while editing. A password never shows, and starts its field empty. */
export function EditableSetting({ label, description, value, onSave, type = 'text', prefix, mask }: EditableSettingProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const close = () => {
    setDraft(null);
    setError(undefined);
  };
  const save = async () => {
    setSaving(true);
    const problem = await onSave(draft ?? '');
    setSaving(false);
    if (problem) setError(problem);
    else close();
  };

  if (draft !== null) {
    return (
      <SettingsRow
        label={label}
        description={description}
        below={
          <form
            className={styles.editor}
            // The check runs on Save, so the browser's own stays out of it.
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void save();
            }}
          >
            <Input aria-label={label} type={type} value={draft} onValueChange={setDraft} errorText={error} prefix={prefix} autoFocus />
            <div className={styles.editorActions}>
              <Button type="submit" size="compact" label="Save" loading={saving} />
              <Button size="compact" variant="tertiary" label="Cancel" onClick={close} />
            </div>
          </form>
        }
      />
    );
  }

  const hidden = Boolean(mask) && !revealed;
  return (
    <SettingsRow
      label={label}
      description={description}
      value={
        type === 'password' ? undefined : (
          <>
            {prefix}
            {hidden ? mask!(value) : value}
            {hidden ? (
              <Button
                size="compact"
                variant="tertiary"
                label="Reveal"
                aria-label={`Reveal ${label.toLowerCase()}`}
                onClick={() => setRevealed(true)}
              />
            ) : null}
          </>
        )
      }
      control={
        <Button
          size="compact"
          variant="secondary"
          label="Edit"
          aria-label={`Edit ${label.toLowerCase()}`}
          onClick={() => setDraft(type === 'password' ? '' : value)}
        />
      }
    />
  );
}

export interface ImageSettingProps {
  label: string;
  description?: string;
  /** Whose picture it is: the initials it falls back to. */
  name: string;
  src?: string;
  shape?: 'circle' | 'square';
  /** Called with the file the reader picks. Upload it, then pass its address as `src`. */
  onPick: (file: File) => void;
}

/** A row that shows a picture and picks a new one from the reader's device. */
export function ImageSetting({ label, description, name, src, shape = 'circle', onPick }: ImageSettingProps) {
  const file = useRef<HTMLInputElement>(null);
  return (
    <SettingsRow
      label={label}
      description={description}
      icon={<Avatar name={name} src={src} shape={shape} />}
      control={
        <>
          <input
            ref={file}
            type="file"
            accept="image/*"
            className={styles.file}
            aria-label={label}
            onChange={(event) => {
              const picked = event.target.files?.[0];
              if (picked) onPick(picked);
              event.target.value = '';
            }}
          />
          <Button
            size="compact"
            variant="secondary"
            label="Change"
            aria-label={`Change ${label.toLowerCase()}`}
            onClick={() => file.current?.click()}
          />
        </>
      }
    />
  );
}
