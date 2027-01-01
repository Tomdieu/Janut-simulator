'use client';

import { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';

export default function ResetPasswordPage() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setEmail(params.get('email') ?? '');
    setCode(params.get('code') ?? '');
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);

    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code, password }),
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        const detail =
          typeof payload === 'object' &&
          payload !== null &&
          'error' in payload &&
          typeof payload.error === 'string'
            ? payload.error
            : 'Could not reset your password. Try again.';
        toast.error(detail);
        return;
      }

      toast.success('Your password has been updated. You can now sign in.');
      setPassword('');
    } catch (requestError) {
      toast.error(requestError instanceof Error ? requestError.message : 'Could not send request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-panel px-4">
      <section className="ds-card w-full max-w-md space-y-5 p-6">
        <div>
          <h1 className="text-xl font-semibold text-ink">Choose a new password</h1>
          <p className="mt-2 text-sm text-muted">
            Enter the six-digit code from your email and choose a new password.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1 text-sm font-medium text-ink" htmlFor="reset-email">
            Email
            <input
              id="reset-email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="ds-input w-full"
            />
          </label>
          <label className="block space-y-1 text-sm font-medium text-ink" htmlFor="reset-code">
            Six-digit code
            <input
              id="reset-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              value={code}
              onChange={(event) => setCode(event.target.value)}
              className="ds-input w-full"
            />
          </label>
          <label className="block space-y-1 text-sm font-medium text-ink" htmlFor="new-password">
            New password
            <span className="relative block">
              <input
                id="new-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="ds-input w-full pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-ink p-1"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </span>
          </label>
          <button type="submit" disabled={submitting} className="ds-btn ds-btn-primary w-full justify-center disabled:opacity-60">
            {submitting ? 'Updating…' : 'Reset password'}
          </button>
        </form>
        <a href="/" className="block text-center text-sm text-muted underline underline-offset-2">
          Back to Janut Simulator
        </a>
      </section>
    </main>
  );
}
