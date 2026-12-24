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
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';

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

  const { login, signup } = useAuthStore();

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError(null);
      setInfo(null);
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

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
              disabled={submitting}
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
