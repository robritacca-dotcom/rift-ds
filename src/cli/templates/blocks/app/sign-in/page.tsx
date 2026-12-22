'use client';

/**
 * The sign-in block's first page: the card (components/blocks/AuthCard.tsx)
 * centred on the page. Connect `signIn` and `singleSignOn` to your auth
 * provider; until then the page says what it was handed. It links to the
 * sign-up page the block writes beside it.
 */

import { useState } from 'react';
import { SignInCard } from '../../components/blocks/AuthCard';

/**
 * Where "Create an account" goes. Relative, so it resolves beside this page
 * (`sign-up` from /sign-in is /sign-up). Make it absolute ('/sign-up') if
 * your pages nest.
 */
const SIGN_UP_ROUTE = 'sign-up';

export default function SignInPage() {
  const [notice, setNotice] = useState<string>();

  // Hand these to your auth provider, then take the reader into the app.
  const signIn = ({ email }: { email: string }) => setNotice(`The form is ready to sign in ${email}. Connect it to your auth provider.`);
  const singleSignOn = () => setNotice('Single sign-on starts here. Connect it to your auth provider.');

  return (
    <SignInCard
      product="Acme"
      notice={notice}
      onSubmit={signIn}
      onSingleSignOn={singleSignOn}
      signUpHref={SIGN_UP_ROUTE}
    />
  );
}
