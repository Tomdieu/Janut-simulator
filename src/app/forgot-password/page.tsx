'use client';

import { useState } from 'react';
import { toast } from 'sonner';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);

    try {
      const response = await fetch('/api/auth/request-password-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        const detail =
          typeof payload === 'object' &&
          payload !== null &&
          'error' in payload &&
          typeof payload.error === 'string'
            ? payload.error
            : 'Could not request a reset code. Try again.';
        toast.error(detail);
        return;
      }

      toast.success(
        'If an account exists for that email, a reset code will be sent shortly.',
      );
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
          <h1 className="text-xl font-semibold text-ink">Reset your password</h1>
          <p className="mt-2 text-sm text-muted">
            Enter your account email and we’ll send you a six-digit reset code.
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
          <button type="submit" disabled={submitting} className="ds-btn ds-btn-primary w-full justify-center disabled:opacity-60">
            {submitting ? 'Sending…' : 'Send reset code'}
          </button>
        </form>
        <a href="/" className="block text-center text-sm text-muted underline underline-offset-2">
          Back to Janut Simulator
        </a>
      </section>
    </main>
  );
}
