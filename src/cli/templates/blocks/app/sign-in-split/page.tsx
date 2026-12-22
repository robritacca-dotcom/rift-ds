'use client';

/**
 * Sign in on a split page: the ways in on one half, a slow field of the
 * theme's own colours on the other, which drops out on a phone. Connect
 * `signIn` and `signInWith` to your auth provider; until then the page says
 * what it was handed. Rename the folder to `sign-in` to make it the page your
 * app signs in at.
 */

import { useState } from 'react';
import { ShaderField, type ShaderBlob } from 'rift-ds/components/ShaderField/ShaderField';
import { SignInCard } from '../../components/blocks/AuthCard';
import { PROVIDER_MARKS } from '../../components/blocks/ProviderMarks';

/** Where "Create an account" goes, relative to this page. Make it absolute ('/sign-up') if your pages nest. */
const SIGN_UP_ROUTE = 'sign-up';

/** The providers your app takes, in the order the buttons stack. */
const PROVIDERS = [
  { id: 'google', label: 'Google', mark: PROVIDER_MARKS.google },
  { id: 'apple', label: 'Apple', mark: PROVIDER_MARKS.apple },
  { id: 'facebook', label: 'Facebook', mark: PROVIDER_MARKS.facebook },
];

/** The field, laid out down a tall panel and slowed, so it stays behind the form. */
const FIELD = { intensity: 1, crop: 1, warp: 0.26, scale: 2.2, speed: 1.1, streak: 0.5, grain: 0.11 };
const FIELD_COLOURS: readonly ShaderBlob[] = [
  { token: '--color-core-accent-violet', size: 0.95, cx: -0.14, cy: -0.5, period: 22, phase: 0.5, weight: 1 },
  { token: '--color-core-accent-cobalt', size: 0.85, cx: 0.3, cy: -0.28, period: 17, phase: 0.8, weight: 1 },
  { token: '--color-core-accent-mint', size: 0.7, cx: -0.32, cy: -0.04, period: 16, phase: 1, weight: 1 },
  { token: '--color-core-accent-coral', size: 0.8, cx: 0.26, cy: 0.14, period: 19, phase: 0.3, weight: 1 },
  { token: '--color-core-accent-gold', size: 0.62, cx: -0.06, cy: 0.36, period: 18, phase: 0, weight: 1 },
  { token: '--color-core-accent-amber', size: 0.55, cx: 0.33, cy: 0.5, period: 15, phase: 1.2, weight: 1 },
  { token: '--color-bg-container-secondary', size: 0.68, cx: -0.34, cy: 0.56, period: 14, phase: 1.5, weight: 1 },
  { token: '--color-core-ui-secondary', size: 0.8, cx: 0.04, cy: -0.02, period: 20, phase: 0.7, weight: 1 },
];

export default function SignInSplitPage() {
  const [notice, setNotice] = useState<string>();

  // Hand these to your auth provider, then take the reader into the app.
  const signIn = ({ email }: { email: string }) => setNotice(`The form is ready to sign in ${email}. Connect it to your auth provider.`);
  const signInWith = (id: string) => setNotice(`Signing in with ${PROVIDERS.find((provider) => provider.id === id)?.label} starts here. Connect it to your auth provider.`);

  return (
    <SignInCard
      product="Acme"
      panel={<ShaderField params={FIELD} blobs={FIELD_COLOURS} />}
      notice={notice}
      providers={PROVIDERS}
      onProvider={signInWith}
      onSubmit={signIn}
      signUpHref={SIGN_UP_ROUTE}
    />
  );
}
