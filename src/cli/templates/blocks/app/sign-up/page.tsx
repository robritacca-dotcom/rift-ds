'use client';

/**
 * The sign-in block's second page: a new account, on the same card as
 * sign in. Connect `signUp` and `singleSignOn` to your auth provider;
 * until then the page says what it was handed.
 */

import { useState } from 'react';
import { SignUpCard } from '../../components/blocks/AuthCard';

/** Where "Sign in" goes, relative to this page. Make it absolute ('/sign-in') if your pages nest. */
const SIGN_IN_ROUTE = 'sign-in';

export default function SignUpPage() {
  const [notice, setNotice] = useState<string>();

  // Hand these to your auth provider, then take the reader into the app.
  const signUp = ({ email }: { email: string }) => setNotice(`The form is ready to create an account for ${email}. Connect it to your auth provider.`);
  const singleSignOn = () => setNotice('Single sign-on starts here. Connect it to your auth provider.');

  return (
    <SignUpCard
      product="Acme"
      notice={notice}
      onSubmit={signUp}
      onSingleSignOn={singleSignOn}
      signInHref={SIGN_IN_ROUTE}
    />
  );
}
