'use client';

import React, { useState } from 'react';
import { signIn } from 'next-auth/react';
import { Github, Mail } from 'lucide-react';

interface OAuthSignInButtonsProps {
  returnTo: string;
}

export const OAuthSignInButtons: React.FC<OAuthSignInButtonsProps> = ({ returnTo }) => {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const start = async (provider: 'google' | 'github') => {
    setError(null);
    setBusy(provider);
    try {
      await signIn(provider, { redirectTo: returnTo });
    } catch (err) {
      setBusy(null);
      setError(err instanceof Error ? err.message : 'Could not start sign-in. Try again.');
    }
  };

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => void start('google')}
          disabled={busy !== null}
          className="ds-btn w-full justify-center disabled:opacity-60"
        >
          <Mail className="w-4 h-4" />
          <span>{busy === 'google' ? 'Opening Google…' : 'Continue with Gmail'}</span>
        </button>
        <button
          type="button"
          onClick={() => void start('github')}
          disabled={busy !== null}
          className="ds-btn w-full justify-center disabled:opacity-60"
        >
          <Github className="w-4 h-4" />
          <span>{busy === 'github' ? 'Opening GitHub…' : 'Continue with GitHub'}</span>
        </button>
      </div>
      {error && (
        <p className="text-[12px] text-danger" role="alert">{error}</p>
      )}
    </div>
  );
};
