'use client';

/**
 * The sign-in and sign-up cards: the fields, their checks in the browser,
 * and the other ways in: single sign-on, or a button for each provider in
 * `providers`. They talk to no server: `onSubmit` hands your
 * auth provider what was typed once it passes the checks, and `error` shows
 * what it answers. Pass `panel` to split the page and fill the other half,
 * with a picture or a scene. This file is yours.
 */

import { useState, type FormEvent, type ReactNode } from 'react';
import { Alert } from 'rift-ds/components/Alert/Alert';
import { Button } from 'rift-ds/components/Button/Button';
import { Checkbox } from 'rift-ds/components/Checkbox/Checkbox';
import { Divider } from 'rift-ds/components/Divider/Divider';
import { Input } from 'rift-ds/components/Input/Input';
import styles from './AuthCard.module.css';

const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** The shortest password the sign-up form takes. Match your auth provider's rule. */
const PASSWORD_MIN = 8;

/** A provider people can sign in with, such as Google. */
export interface AuthProvider {
  id: string;
  label: string;
  /** Its mark, before the label. */
  mark?: ReactNode;
}

interface AuthProps {
  /** The product's name, over the title. */
  product: string;
  /** Decoration for the other half of a wide page, always dark. It is hidden from assistive technology. */
  panel?: ReactNode;
  /** What went wrong at your auth provider, shown over the fields. */
  error?: string;
  /** What went right, shown over the fields. */
  notice?: string;
  /** Whether your auth provider is still answering. */
  pending?: boolean;
  /** Starts single sign-on. The button is drawn once this is passed. */
  onSingleSignOn?: () => void;
  /** Providers to sign in with, a button for each over the fields. */
  providers?: readonly AuthProvider[];
  /** Starts signing in with one, by its id. */
  onProvider?: (id: string) => void;
}

function AuthPage({
  product,
  panel,
  error,
  notice,
  onSingleSignOn,
  providers = [],
  onProvider,
  title,
  subhead,
  footer,
  children,
}: AuthProps & { title: string; subhead: string; footer: ReactNode; children: ReactNode }) {
  return (
    <div className={panel ? `${styles.page} ${styles.split}` : styles.page}>
      <main className={styles.card}>
        <div className={styles.intro}>
          <span className={styles.product}>{product}</span>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.subhead}>{subhead}</p>
        </div>
        {error ? <Alert variant="error" description={error} /> : null}
        {notice ? <Alert variant="positive" description={notice} /> : null}
        {providers.length > 0 && onProvider ? (
          <>
            <div className={styles.providers}>
              {providers.map(({ id, label, mark }) => (
                <Button
                  key={id}
                  variant="secondary"
                  tone="neutral"
                  label={`Continue with ${label}`}
                  iconLeft={mark}
                  className={styles.full}
                  onClick={() => onProvider(id)}
                />
              ))}
            </div>
            <Divider label="or" labelPosition="center" spacing="none" />
          </>
        ) : null}
        {children}
        {onSingleSignOn ? (
          <>
            <Divider label="or" labelPosition="center" spacing="none" />
            <Button
              variant="secondary"
              tone="neutral"
              label="Continue with single sign-on"
              iconLeft="key"
              className={styles.full}
              onClick={onSingleSignOn}
            />
          </>
        ) : null}
        <p className={styles.footer}>{footer}</p>
      </main>
      {panel ? (
        <div className={styles.panel} data-theme="dark" aria-hidden="true">
          {panel}
        </div>
      ) : null}
    </div>
  );
}

export interface SignInCardProps extends AuthProps {
  onSubmit: (details: { email: string; password: string; remember: boolean }) => void;
  /** Where "Create an account" goes. */
  signUpHref: string;
  /** Where "Forgot password?" goes. The link is drawn once this is passed. */
  forgotPasswordHref?: string;
}

export function SignInCard({ onSubmit, signUpHref, forgotPasswordHref, pending, ...page }: SignInCardProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  /* The Sign in button is the form's submit button, so a click and Enter in
     a field both arrive here. */
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = {
      email: EMAIL_SHAPE.test(email.trim()) ? undefined : 'Enter the email you signed up with.',
      password: password ? undefined : 'Enter your password.',
    };
    setErrors(next);
    if (!next.email && !next.password) onSubmit({ email: email.trim(), password, remember });
  };

  return (
    <AuthPage
      {...page}
      title="Sign in"
      subhead="Welcome back. Sign in to pick up where you left off."
      footer={
        <>
          New here? <Button variant="tertiary" size="compact" label="Create an account" href={signUpHref} />
        </>
      }
    >
      <form className={styles.form} onSubmit={submit} noValidate>
        <Input label="Email" iconLeft="mail" type="email" name="email" autoComplete="email" value={email} onValueChange={setEmail} errorText={errors.email} />
        <Input
          label="Password"
          type="password"
          name="password"
          autoComplete="current-password"
          iconLeft="lock"
          value={password}
          onValueChange={setPassword}
          errorText={errors.password}
        />
        <div className={styles.row}>
          <Checkbox label="Remember me" checked={remember} onCheckedChange={setRemember} />
          {forgotPasswordHref ? <Button variant="tertiary" size="compact" label="Forgot password?" href={forgotPasswordHref} /> : null}
        </div>
        <Button type="submit" variant="primary" label="Sign in" loading={pending} className={styles.full} />
      </form>
    </AuthPage>
  );
}

export interface SignUpCardProps extends AuthProps {
  onSubmit: (details: { name: string; email: string; password: string }) => void;
  /** Where "Sign in" goes. */
  signInHref: string;
}

export function SignUpCard({ onSubmit, signInHref, pending, ...page }: SignUpCardProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string; agreed?: string }>({});

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = {
      name: name.trim() ? undefined : 'Enter your name.',
      email: EMAIL_SHAPE.test(email.trim()) ? undefined : 'Enter an email we can reach you at.',
      password: password.length >= PASSWORD_MIN ? undefined : `Use at least ${PASSWORD_MIN} characters.`,
      agreed: agreed ? undefined : 'Agree to the terms to continue.',
    };
    setErrors(next);
    if (!Object.values(next).some(Boolean)) onSubmit({ name: name.trim(), email: email.trim(), password });
  };

  return (
    <AuthPage
      {...page}
      title="Create your account"
      subhead="Free for your first five people. No card needed."
      footer={
        <>
          Have an account? <Button variant="tertiary" size="compact" label="Sign in" href={signInHref} />
        </>
      }
    >
      <form className={styles.form} onSubmit={submit} noValidate>
        <Input label="Name" name="name" autoComplete="name" value={name} onValueChange={setName} errorText={errors.name} />
        <Input label="Work email" type="email" name="email" autoComplete="email" value={email} onValueChange={setEmail} errorText={errors.email} />
        <Input
          label="Password"
          type="password"
          name="password"
          autoComplete="new-password"
          value={password}
          onValueChange={setPassword}
          errorText={errors.password}
          helperText={`At least ${PASSWORD_MIN} characters.`}
        />
        <Checkbox
          label="I agree to the terms and the privacy policy"
          checked={agreed}
          onCheckedChange={setAgreed}
          error={Boolean(errors.agreed)}
          helperText={errors.agreed}
        />
        <Button type="submit" variant="primary" label="Create account" loading={pending} className={styles.full} />
      </form>
    </AuthPage>
  );
}
