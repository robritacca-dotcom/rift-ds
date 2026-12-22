'use client';

/**
 * The settings block's page. The open section follows the address's hash,
 * which the sidebar's settings links set (so the back button and a pasted
 * link land on the right one), and the page header names it. Its rows are
 * the parts in components/blocks/SettingsRows.tsx.
 *
 * The values are placeholders, kept for the visit. Replace them with your
 * own, `save` and `set` with calls to your server, and `check` with your
 * rules or the errors your server returns.
 */

import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { Alert } from 'rift-ds/components/Alert/Alert';
import { AlertDialog } from 'rift-ds/components/AlertDialog/AlertDialog';
import { Button } from 'rift-ds/components/Button/Button';
import { Dropdown } from 'rift-ds/components/Dropdown/Dropdown';
import { Icon } from 'rift-ds/components/Icon/Icon';
import { Link } from 'rift-ds/components/Link/Link';
import { Meter } from 'rift-ds/components/Meter/Meter';
import { RadioGroup } from 'rift-ds/components/RadioButton/RadioButton';
import { SegmentedControl } from 'rift-ds/components/SegmentedControl/SegmentedControl';
import { Slider } from 'rift-ds/components/Slider/Slider';
import { ToggleSwitch } from 'rift-ds/components/ToggleSwitch/ToggleSwitch';
import { AppShell, PRODUCT_NAME, SETTINGS_SECTIONS } from '../../components/blocks/AppShell';
import {
  EditableSetting,
  ImageSetting,
  SettingsFields,
  SettingsGroup,
  SettingsGroups,
  SettingsRow,
} from '../../components/blocks/SettingsRows';

type SectionId = (typeof SETTINGS_SECTIONS)[number]['id'];

const subscribeHash = (callback: () => void) => {
  window.addEventListener('hashchange', callback);
  return () => window.removeEventListener('hashchange', callback);
};
const readSection = (): SectionId => {
  const id = window.location.hash.slice(1);
  return SETTINGS_SECTIONS.some((section) => section.id === id) ? (id as SectionId) : 'general';
};

const TIME_ZONES = [
  { value: 'Pacific Time', label: 'Pacific Time' },
  { value: 'Eastern Time', label: 'Eastern Time' },
  { value: 'Central European Time', label: 'Central European Time' },
  { value: 'UTC', label: 'UTC' },
];

const CURRENCIES = [
  { value: 'usd', label: 'US dollar' },
  { value: 'eur', label: 'Euro' },
  { value: 'gbp', label: 'Pound sterling' },
];

const PLANS = [
  { value: 'starter', label: 'Starter' },
  { value: 'team', label: 'Team' },
  { value: 'enterprise', label: 'Enterprise' },
];

const HOURS = ['18:00', '20:00', '22:00', '06:00', '08:00'].map((hour) => ({ value: hour, label: hour }));

/** Every setting edited in place, by key. */
type FieldKey = 'workspaceName' | 'workspaceUrl' | 'name' | 'email' | 'phone' | 'password';

const INITIAL: Record<FieldKey, string> = {
  workspaceName: PRODUCT_NAME,
  workspaceUrl: 'acme',
  name: 'Alex Morgan',
  email: 'alex@example.com',
  phone: '+1 (555) 010-0199',
  password: '',
};

function check(key: FieldKey, value: string): string | undefined {
  if (!value.trim()) return 'Enter a value.';
  if (key === 'email' && !/^\S+@\S+\.\S+$/.test(value)) return 'Enter an email address like name@example.com.';
  if (key === 'workspaceUrl' && !/^[a-z0-9-]+$/.test(value)) return 'Use lowercase letters, numbers and dashes.';
  if (key === 'password' && value.length < 12) return 'Use at least 12 characters.';
  return undefined;
}

/** Hides all but the end of a value worth guarding. */
const maskEmail = (value: string) => value.replace(/^[^@]+/, (name) => '•'.repeat(Math.max(4, name.length)));
const maskPhone = (value: string) => `•••••••${value.replace(/\D/g, '').slice(-4)}`;

export function Settings() {
  const active = useSyncExternalStore(subscribeHash, readSection, () => 'general' as SectionId);
  const section = SETTINGS_SECTIONS.find((entry) => entry.id === active) ?? SETTINGS_SECTIONS[0];

  const [values, setValues] = useState(INITIAL);
  const [pictures, setPictures] = useState<{ logo?: string; photo?: string }>({});
  const [archived, setArchived] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [noticeShown, setNoticeShown] = useState(true);
  const [settings, setSettings] = useState({
    timeZone: 'Pacific Time',
    plan: 'team',
    twoStep: true,
    otherDevices: 2,
    currency: 'usd',
    weekStart: 'monday',
    mentions: true,
    approvals: true,
    weeklySummary: true,
    productNews: false,
    digest: 'daily',
    quietFrom: '20:00',
    quietUntil: '08:00',
    urgentAlerts: true,
    signOutAfter: 60,
  });
  const set = <K extends keyof typeof settings>(key: K) => (value: (typeof settings)[K]) =>
    setSettings((current) => ({ ...current, [key]: value }));

  /** Saves one value. Send it to your server here, and return what it refuses. */
  const save = (key: FieldKey) => (value: string) => {
    const problem = check(key, value);
    if (!problem) setValues((current) => ({ ...current, [key]: value }));
    return problem;
  };
  /** Shows a picked picture. Upload the file here, and keep the address it comes back with. */
  const pick = (key: 'logo' | 'photo') => (file: File) => setPictures((current) => ({ ...current, [key]: URL.createObjectURL(file) }));

  /** A row whose switch saves as it flips. */
  const toggle = (key: 'twoStep' | 'mentions' | 'approvals' | 'weeklySummary' | 'productNews' | 'urgentAlerts', label: string, description: ReactNode) => (
    <SettingsRow
      label={label}
      description={description}
      control={<ToggleSwitch label={label} showLabel={false} checked={settings[key]} onCheckedChange={set(key)} />}
    />
  );

  return (
    <AppShell
      activeKey="settings"
      activeSubKey={active}
      breadcrumb={[{ label: PRODUCT_NAME, href: '/' }, { label: 'Settings', href: '#general' }, { label: section.label }]}
      title={section.label}
      description={section.description}
    >
      <SettingsGroups>
        {active === 'general' && (
          <>
            <SettingsGroup title="Workspace">
              <EditableSetting
                label="Workspace name"
                description="Shown in the sidebar and in every email we send."
                value={values.workspaceName}
                onSave={save('workspaceName')}
              />
              <EditableSetting
                label="Workspace address"
                description="Where your team signs in."
                prefix="acme.app/"
                value={values.workspaceUrl}
                onSave={save('workspaceUrl')}
              />
              <ImageSetting
                label="Logo"
                description="Square, at least 256 pixels. It appears beside the workspace name."
                name={values.workspaceName}
                src={pictures.logo}
                shape="square"
                onPick={pick('logo')}
              />
            </SettingsGroup>

            <SettingsGroup title="Region">
              <SettingsFields>
                <Dropdown label="Time zone" options={TIME_ZONES} value={settings.timeZone} onValueChange={set('timeZone')} />
                <Dropdown label="Currency" options={CURRENCIES} value={settings.currency} onValueChange={set('currency')} />
              </SettingsFields>
              <SettingsRow
                label="Week starts on"
                description="For calendars, schedules and weekly reports."
                control={
                  <SegmentedControl
                    aria-label="Week starts on"
                    segments={[
                      { value: 'monday', label: 'Monday' },
                      { value: 'sunday', label: 'Sunday' },
                    ]}
                    value={settings.weekStart}
                    onValueChange={set('weekStart')}
                  />
                }
              />
            </SettingsGroup>

            <SettingsGroup title="Plan and usage">
              <SettingsRow
                label="Plan"
                description="Up to 25 members and 10 GB of files on Team."
                control={<Dropdown aria-label="Plan" options={PLANS} value={settings.plan} onValueChange={set('plan')} />}
              />
              <SettingsRow
                label="Storage"
                description="Files, receipts and exports across the workspace."
                below={<Meter label="Storage used" value={62} valueText="6.2 of 10 GB" showValue />}
              />
            </SettingsGroup>

            <SettingsGroup>
              <SettingsRow
                label="Archive this workspace"
                description={archived ? 'Hidden for everyone until you restore it.' : 'Hides it for everyone until an admin restores it. Nothing is deleted.'}
                value={archived ? 'Archived' : undefined}
                control={
                  archived ? (
                    <Button size="compact" variant="secondary" label="Restore" onClick={() => setArchived(false)} />
                  ) : (
                    <Button size="compact" variant="secondary" tone="destructive" label="Archive" onClick={() => setArchiving(true)} />
                  )
                }
              />
            </SettingsGroup>
          </>
        )}

        {active === 'notifications' && (
          <>
            {noticeShown ? (
              <Alert
                variant="info"
                description="Notifications wait during your quiet hours and arrive together when they end, except the urgent ones you allow."
                dismissible
                onDismiss={() => setNoticeShown(false)}
              />
            ) : null}

            <SettingsGroup title="Email">
              {toggle('mentions', 'Mentions', 'When someone mentions you in a comment or a note.')}
              {toggle('approvals', 'Approvals waiting', 'When a request needs your yes or no.')}
              {toggle('weeklySummary', 'Weekly summary', 'Monday morning: what moved last week.')}
              {toggle(
                'productNews',
                'Product news',
                <>
                  New features, now and then. <Link href="#notifications">Learn more</Link>
                </>,
              )}
            </SettingsGroup>

            <SettingsGroup title="Digest">
              <RadioGroup
                label="How often we gather the rest"
                value={settings.digest}
                onValueChange={set('digest')}
                options={[
                  { value: 'off', label: 'Off', description: 'Each notification arrives on its own.' },
                  { value: 'daily', label: 'Daily', description: 'One email at the end of the day.' },
                  { value: 'weekly', label: 'Weekly', description: 'One email on Friday afternoon.' },
                ]}
              />
            </SettingsGroup>

            <SettingsGroup title="Quiet hours">
              <SettingsFields>
                <Dropdown label="From" options={HOURS} value={settings.quietFrom} onValueChange={set('quietFrom')} />
                <Dropdown label="Until" options={HOURS} value={settings.quietUntil} onValueChange={set('quietUntil')} />
              </SettingsFields>
              {toggle('urgentAlerts', 'Allow urgent alerts', 'A frozen card or a failed payment still reaches you.')}
            </SettingsGroup>
          </>
        )}

        {active === 'profile' && (
          <>
            <SettingsGroup title="Account info">
              <EditableSetting label="Name" value={values.name} onSave={save('name')} />
              <EditableSetting
                label="Email"
                description="Where sign-in links and notifications go."
                type="email"
                mask={maskEmail}
                value={values.email}
                onSave={save('email')}
              />
              <EditableSetting
                label="Phone number"
                description="Used for two-step verification."
                type="tel"
                mask={maskPhone}
                value={values.phone}
                onSave={save('phone')}
              />
            </SettingsGroup>

            <SettingsGroup title="Photo">
              <ImageSetting
                label="Profile photo"
                description="Shown beside your name in comments, approvals and the sidebar."
                name={values.name}
                src={pictures.photo}
                onPick={pick('photo')}
              />
            </SettingsGroup>
          </>
        )}

        {active === 'security' && (
          <>
            <SettingsGroup title="Password and security">
              <EditableSetting
                label="Password"
                description="Last changed three months ago."
                type="password"
                value={values.password}
                onSave={save('password')}
              />
              {toggle('twoStep', 'Two-step verification', 'A code from your phone each time you sign in.')}
              <SettingsRow
                label="Signed-in devices"
                description={settings.otherDevices > 0 ? `This laptop, and ${settings.otherDevices} others.` : 'This laptop only.'}
                control={
                  <Button
                    size="compact"
                    variant="secondary"
                    label="Sign out the others"
                    disabled={settings.otherDevices === 0}
                    onClick={() => set('otherDevices')(0)}
                  />
                }
              />
            </SettingsGroup>

            <SettingsGroup title="Sessions">
              <SettingsRow
                label="Sign out after"
                description="How long a quiet session stays signed in, on every device."
                value={`${settings.signOutAfter} minutes`}
                below={
                  <Slider
                    aria-label="Sign out after, in minutes"
                    min={15}
                    max={240}
                    step={15}
                    value={settings.signOutAfter}
                    onValueChange={set('signOutAfter')}
                  />
                }
              />
            </SettingsGroup>

            <SettingsGroup title="Account status">
              <SettingsRow
                label="Account standing"
                description="Thanks for keeping to the terms. A problem would show here."
                value="All good"
                icon={<Icon name="check_circle" tone="inherit" />}
                status="positive"
              />
              <SettingsRow
                label="Role"
                description="Admins can change billing, members and these settings."
                value="Admin"
                icon={<Icon name="shield_person" tone="inherit" />}
              />
            </SettingsGroup>
          </>
        )}
      </SettingsGroups>

      <AlertDialog
        open={archiving}
        onOpenChange={setArchiving}
        title={`Archive ${values.workspaceName}?`}
        description="It is hidden for everyone until an admin restores it. Nothing is deleted."
        confirmLabel="Archive"
        tone="destructive"
        onConfirm={() => setArchived(true)}
      />
    </AppShell>
  );
}
