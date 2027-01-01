import React, { useEffect, useState } from 'react';
import { signIn } from 'next-auth/react';
import { Github, Mail, X } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'signin' | 'signup';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'signin',
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [busyProvider, setBusyProvider] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError(null);
      setBusyProvider(null);
      setEmail('');
      setPassword('');
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  // After sign-in, NextAuth returns to the current page. The app then runs the
  // pending action (open the simulator, or fork the current model).
  const returnUrl =
    typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/';

  const handleProviderSignIn = async (provider: 'google' | 'github') => {
    setError(null);
    setBusyProvider(provider);
    try {
      await signIn(provider, { redirectTo: returnUrl });
    } catch (err) {
      setBusyProvider(null);
      setError(err instanceof Error ? err.message : 'Could not start sign-in. Try again.');
    }
  };

  const handleEmailSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setBusyProvider('email');

    try {
      if (mode === 'signup') {
        const response = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const payload: unknown = await response.json();
        if (!response.ok) {
          const message =
            typeof payload === 'object' &&
            payload !== null &&
            'error' in payload &&
            typeof payload.error === 'string'
              ? payload.error
              : 'Could not create your account. Try again.';
          setError(message);
          return;
        }
      }

      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
        redirectTo: returnUrl,
      });
      if (!result?.ok || result.error) {
        setError('Email or password is incorrect.');
        return;
      }

      window.location.assign(result.url ?? returnUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in. Try again.');
    } finally {
      setBusyProvider(null);
    }
  };

  return (
    <div className="fixed inset-0 z-100 bg-black/40 backdrop-blur-sm flex items-start sm:items-center justify-center p-4 overflow-y-auto">
      <div className="relative my-auto">
        <button
          onClick={onClose}
          className="ds-icon-btn w-8 h-8 absolute -top-3 -right-3 z-10 bg-panel border border-line rounded-full shadow-md"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
        <div className="ds-card bg-panel p-6 w-[min(92vw,380px)] shadow-lg space-y-4" role="dialog" aria-modal="true">
          <div>
            <h3 className="text-[17px] font-semibold text-ink">
              {mode === 'signup' ? 'Create your account' : 'Sign in to Janut'}
            </h3>
            <p className="text-[13px] text-muted mt-1 leading-relaxed">
              Use your email and password, or continue with Google or GitHub.
            </p>
          </div>

          <form onSubmit={handleEmailSubmit} className="space-y-3">
            <div className="space-y-1">
              <label htmlFor="auth-email" className="text-[12px] font-medium text-ink">
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="ds-input w-full"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="auth-password" className="text-[12px] font-medium text-ink">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                required
                minLength={mode === 'signup' ? 8 : undefined}
                maxLength={128}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="ds-input w-full"
              />
            </div>
            {mode === 'signin' && (
              <a
                href="/forgot-password"
                className="block text-right text-[12px] text-muted underline underline-offset-2"
              >
                Forgot password?
              </a>
            )}
            <button
              type="submit"
              disabled={busyProvider !== null}
              className="ds-btn ds-btn-primary w-full justify-center disabled:opacity-60"
            >
              {busyProvider === 'email'
                ? mode === 'signup'
                  ? 'Creating account…'
                  : 'Signing in…'
                : mode === 'signup'
                  ? 'Create account with email'
                  : 'Sign in with email'}
            </button>
          </form>

          <div className="flex items-center gap-3 text-[11px] text-muted">
            <span className="h-px flex-1 bg-line" />
            <span>or continue with</span>
            <span className="h-px flex-1 bg-line" />
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => handleProviderSignIn('google')}
              disabled={busyProvider !== null}
              className="ds-btn w-full justify-center disabled:opacity-60"
            >
              <Mail className="w-4 h-4" />
              <span>{busyProvider === 'google' ? 'Opening Google…' : 'Continue with Gmail'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleProviderSignIn('github')}
              disabled={busyProvider !== null}
              className="ds-btn w-full justify-center disabled:opacity-60"
            >
              <Github className="w-4 h-4" />
              <span>{busyProvider === 'github' ? 'Opening GitHub…' : 'Continue with GitHub'}</span>
            </button>
          </div>

          {error && (
            <p className="text-[12px] text-danger" role="alert">
              {error}
            </p>
          )}

          <p className="text-[12px] text-muted leading-relaxed">
            You can still explore and simulate flows in guest mode without an account.
          </p>
          <p className="text-center text-[12px] text-muted">
            {mode === 'signup' ? 'Already have an account?' : 'New to Janut?'}{' '}
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'signup' ? 'signin' : 'signup');
                setError(null);
              }}
              disabled={busyProvider !== null}
              className="font-medium text-ink underline underline-offset-2 disabled:opacity-60"
            >
              {mode === 'signup' ? 'Sign in' : 'Create an account'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};
