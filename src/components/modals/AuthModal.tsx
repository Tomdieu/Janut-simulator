import React, { useEffect, useState } from 'react';
import { SignIn, SignUp, useAuth } from '@clerk/react';
import { X, LogIn, UserPlus } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'signin' | 'signup';
  onSuccess?: () => void;
}

const CLERK_APPEARANCE = {
  variables: {
    colorPrimary: '#18181b',
    colorBackground: '#ffffff',
    colorText: '#18181b',
    colorTextSecondary: '#66666e',
    colorInputBackground: '#ffffff',
    colorInputText: '#18181b',
    borderRadius: '6px',
    fontFamily: 'inherit',
  },
};

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'signin',
  onSuccess,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const { isSignedIn } = useAuth();

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      // Clear leftover Clerk step hashes (for example #/factor-one) from an earlier open.
      if (window.location.hash.startsWith('#/')) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    }
  }, [isOpen, initialMode]);

  // Close the modal as soon as Clerk reports a signed-in user.
  useEffect(() => {
    if (isOpen && isSignedIn) {
      onSuccess?.();
      onClose();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isSignedIn]);

  if (!isOpen) return null;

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
              onClick={() => setMode('signin')}
              data-active={mode === 'signin'}
              className="ds-tab flex-1 justify-center"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign in</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('signup')}
              data-active={mode === 'signup'}
              className="ds-tab flex-1 justify-center"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Create account</span>
            </button>
          </div>
        </div>

        {/* Clerk form */}
        <div className="p-4 overflow-y-auto flex justify-center">
          {mode === 'signin' ? (
            <SignIn
              routing="hash"
              fallbackRedirectUrl="/"
              appearance={CLERK_APPEARANCE}
            />
          ) : (
            <SignUp
              routing="hash"
              fallbackRedirectUrl="/"
              appearance={CLERK_APPEARANCE}
            />
          )}
        </div>
      </div>
    </div>
  );
};
