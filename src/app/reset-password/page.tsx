'use client';

import { useEffect, useState } from 'react';

export default function ResetPasswordPage() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setEmail(params.get('email') ?? '');
    setCode(params.get('code') ?? '');
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');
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
        setError(detail);
        return;
      }

      setMessage('Your password has been updated. You can now sign in.');
      setPassword('');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not send request.');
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
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="ds-input w-full"
            />
          </label>
          <button type="submit" disabled={submitting} className="ds-btn ds-btn-primary w-full justify-center disabled:opacity-60">
            {submitting ? 'Updating…' : 'Reset password'}
          </button>
        </form>
        {message && <p className="text-sm text-ink" role="status">{message}</p>}
        {error && <p className="text-sm text-danger" role="alert">{error}</p>}
        <a href="/" className="block text-center text-sm text-muted underline underline-offset-2">
          Back to Janut Simulator
        </a>
      </section>
    </main>
  );
}
