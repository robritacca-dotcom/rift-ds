'use client';

/**
 * The sign-up block: the sign-in block's card with a name, an email and a
 * new password, an agreement to the terms and a single sign-on route. It
 * checks the fields in the browser and goes no further; connect `signUp`
 * to your auth provider. It links back to the sign-in block's page, which
 * `init block sign-up` writes beside it.
 */

import { useState, type FormEvent } from 'react';
import { Button } from 'rift-ds/components/Button/Button';
import { Checkbox } from 'rift-ds/components/Checkbox/Checkbox';
import { Divider } from 'rift-ds/components/Divider/Divider';
import { Input } from 'rift-ds/components/Input/Input';
import styles from './page.module.css';

const PRODUCT_NAME = 'Acme';
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** The shortest password the form takes. Match your auth provider's rule. */
const PASSWORD_MIN = 8;

/**
 * Where "Sign in" goes: the sign-in block's page. Relative, so it resolves
 * beside this page (`sign-in` from /sign-up is /sign-in). Make it absolute
 * ('/sign-in') if your pages nest.
 */
const SIGN_IN_ROUTE = 'sign-in';

export default function SignUpPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [nameError, setNameError] = useState<string>();
  const [emailError, setEmailError] = useState<string>();
  const [passwordError, setPasswordError] = useState<string>();
  const [agreedError, setAgreedError] = useState<string>();

  const signUp = () => {
    const nextNameError = name.trim() ? undefined : 'Enter your name.';
    const nextEmailError = EMAIL_SHAPE.test(email.trim()) ? undefined : 'Enter an email we can reach you at.';
    const nextPasswordError =
      password.length >= PASSWORD_MIN ? undefined : `Use at least ${PASSWORD_MIN} characters.`;
    const nextAgreedError = agreed ? undefined : 'Agree to the terms to continue.';
    setNameError(nextNameError);
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    setAgreedError(nextAgreedError);
    if (nextNameError || nextEmailError || nextPasswordError || nextAgreedError) return;
    // Hand { name, email, password } to your auth provider here.
  };

  /* The Create account button is the form's submit button, so a click and
     Enter in a field both arrive here. */
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    signUp();
  };

  return (
    <div className={styles.page}>
      <main className={styles.card}>
        <div className={styles.intro}>
          <span className={styles.product}>{PRODUCT_NAME}</span>
          <h1 className={styles.title}>Create your account</h1>
          <p className={styles.subhead}>Free for your first five people. No card needed.</p>
        </div>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <Input
            label="Name"
            name="name"
            autoComplete="name"
            value={name}
            onValueChange={setName}
            error={Boolean(nameError)}
            helperText={nameError}
          />
          <Input
            label="Work email"
            type="email"
            name="email"
            autoComplete="email"
            value={email}
            onValueChange={setEmail}
            error={Boolean(emailError)}
            helperText={emailError}
          />
          <Input
            label="Password"
            type="password"
            name="password"
            autoComplete="new-password"
            value={password}
            onValueChange={setPassword}
            error={Boolean(passwordError)}
            helperText={passwordError ?? `At least ${PASSWORD_MIN} characters.`}
          />
          <Checkbox
            label="I agree to the terms and the privacy policy"
            checked={agreed}
            onCheckedChange={setAgreed}
            error={Boolean(agreedError)}
            helperText={agreedError}
          />
          <Button type="submit" variant="primary" label="Create account" className={styles.full} />
        </form>

        <Divider label="or" labelPosition="center" spacing="none" />

        <Button
          variant="secondary"
          tone="neutral"
          label="Continue with single sign-on"
          iconLeft="key"
          className={styles.full}
        />

        <p className={styles.footer}>
          Have an account? <Button variant="tertiary" size="compact" label="Sign in" href={SIGN_IN_ROUTE} />
        </p>
      </main>
    </div>
  );
}
