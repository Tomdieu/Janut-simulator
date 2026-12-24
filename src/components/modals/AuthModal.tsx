import React, { useEffect, useState } from 'react';
import {
  User,
  Lock,
  Mail,
  X,
  LogIn,
  UserPlus,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Github,
} from 'lucide-react';
import { useAuthStore, type OAuthProvider } from '../../store/useAuthStore';

const GoogleIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.86c2.26-2.09 3.56-5.17 3.56-8.87z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A11.99 11.99 0 0 0 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.29A7.2 7.2 0 0 1 4.89 12c0-.79.14-1.56.38-2.29V6.62H1.29A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.76 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.34 2.67 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z"
    />
  </svg>
);

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'signin' | 'signup';
  onSuccess?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'signin',
  onSuccess,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('Workflow Designer');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [oauthProvider, setOauthProvider] = useState<OAuthProvider | null>(null);

  const { login, signup, loginWithOAuth } = useAuthStore();
  const isBusy = submitting || oauthProvider !== null;

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError(null);
      setInfo(null);
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const handleOAuth = async (provider: OAuthProvider) => {
    setError(null);
    setInfo(null);
    setOauthProvider(provider);
    const res = await loginWithOAuth(provider);
    if (!res.success) {
      setError(res.error || 'Could not start the sign-in. Try again.');
      setOauthProvider(null);
    }
    // On success the browser goes to the provider page, so keep the loading state.
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);

    try {
      if (mode === 'signin') {
        if (!email.trim()) {
          setError('Enter your email address.');
          return;
        }
        if (!password) {
          setError('Enter your password.');
          return;
        }
        const res = await login(email, password);
        if (res.success) {
          setPassword('');
          onSuccess?.();
          onClose();
        } else {
          setError(res.error || 'Could not sign in.');
        }
      } else {
        if (!name.trim()) {
          setError('Enter your full name.');
          return;
        }
        if (!email.trim() || !email.includes('@')) {
          setError('Enter a valid email address.');
          return;
        }
        if (password.length < 6) {
          setError('Use a password with at least 6 characters.');
          return;
        }
        const res = await signup(name, email, password, role);
        if (res.success && res.needsConfirmation) {
          setPassword('');
          setInfo('Account created. Check your email for the confirmation link, then sign in.');
          setMode('signin');
        } else if (res.success) {
          setPassword('');
          onSuccess?.();
          onClose();
        } else {
          setError(res.error || 'Could not create account.');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ds-modal-backdrop">
      <div className="ds-modal max-w-[420px] max-h-[90vh]">
        {/* Header */}
        <div className="px-5 h-12 border-b border-line flex items-center justify-between shrink-0">
          <h3 className="text-[14px] font-semibold">
            {mode === 'signin' ? 'Sign in to Janut' : 'Create your account'}
          </h3>
          <button onClick={onClose} className="ds-icon-btn w-7 h-7" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-4">
          <div className="ds-tabs w-full">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
                setInfo(null);
              }}
              data-active={mode === 'signin'}
              className="ds-tab flex-1 justify-center"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign in</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
                setInfo(null);
              }}
              data-active={mode === 'signup'}
              className="ds-tab flex-1 justify-center"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Create account</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {error && (
            <div className="p-2.5 rounded-md bg-danger-soft border border-[#f2c2be] text-danger text-[12px] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {info && (
            <div className="p-2.5 rounded-md bg-ok-soft border border-[#b7e2cc] text-ok text-[12px] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{info}</span>
            </div>
          )}

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => handleOAuth('google')}
              disabled={isBusy}
              className="ds-btn w-full justify-center"
            >
              {oauthProvider === 'google' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <GoogleIcon />
              )}
              <span>
                {oauthProvider === 'google' ? 'Opening Google…' : 'Continue with Google'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => handleOAuth('github')}
              disabled={isBusy}
              className="ds-btn w-full justify-center"
            >
              {oauthProvider === 'github' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Github className="w-4 h-4" />
              )}
              <span>
                {oauthProvider === 'github' ? 'Opening GitHub…' : 'Continue with GitHub'}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-line" />
            <span className="text-[11px] uppercase tracking-wide text-faint">or use email</span>
            <div className="h-px flex-1 bg-line" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <>
                <div>
                  <label className="ds-label">Full name</label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-faint absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      placeholder="Ivan Tomdieu"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="ds-input pl-8"
                    />
                  </div>
                </div>

                <div>
                  <label className="ds-label">Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="ds-select"
                  >
                    <option value="Workflow Designer">Workflow Designer</option>
                    <option value="Lead Creator & Architect">Lead Creator & Architect</option>
                    <option value="FinTech & Escrow Engineer">FinTech & Escrow Engineer</option>
                    <option value="Process & Logistics Specialist">Process & Logistics Specialist</option>
                    <option value="Cloud Systems Engineer">Cloud Systems Engineer</option>
                    <option value="Auditor & Compliance Analyst">Auditor & Compliance Analyst</option>
                  </select>
                </div>
              </>
            )}

            <div>
              <label className="ds-label">Email</label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-faint absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="ds-input pl-8"
                  autoComplete="email"
                />
              </div>
            </div>

            <div>
              <label className="ds-label">Password</label>
              <div className="relative">
                <Lock className="w-3.5 h-3.5 text-faint absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="password"
                  required
                  placeholder={mode === 'signup' ? 'At least 6 characters' : '••••••••'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="ds-input pl-8"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isBusy}
              className="ds-btn ds-btn-primary w-full mt-1 disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : null}
              <span>
                {submitting
                  ? mode === 'signin'
                    ? 'Signing in…'
                    : 'Creating account…'
                  : mode === 'signin'
                  ? 'Sign in'
                  : 'Create account'}
              </span>
              {!submitting && <ArrowRight className="w-3.5 h-3.5" />}
            </button>
          </form>

          <p className="text-[11.5px] text-muted leading-relaxed">
            Your account and saved simulations are stored in your Supabase project, so you can sign
            in from any device.
          </p>
        </div>
      </div>
    </div>
  );
};
