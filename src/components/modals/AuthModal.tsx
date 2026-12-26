import React, { useEffect, useState } from 'react';
import { SignIn, SignUp, useAuth } from '@clerk/react';
import { X } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'signin' | 'signup';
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

const isClerkConfigured = Boolean(import.meta.env.VITE_CLERK_PUBLISHABLE_KEY);

const ClerkAuthContent: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  mode: 'signin' | 'signup';
}> = ({ isOpen, onClose, mode }) => {
  const { isSignedIn } = useAuth();

  // Close the modal as soon as Clerk reports a signed-in user.
  useEffect(() => {
    if (isOpen && isSignedIn) {
      onClose();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isSignedIn]);

  // After sign-in, Clerk returns to the current page. The app then runs the
  // pending action (open the simulator, or fork the current model).
  const returnUrl =
    typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/';

  return mode === 'signin' ? (
    <SignIn
      routing="hash"
      fallbackRedirectUrl={returnUrl}
      appearance={CLERK_APPEARANCE}
    />
  ) : (
    <SignUp
      routing="hash"
      fallbackRedirectUrl={returnUrl}
      appearance={CLERK_APPEARANCE}
    />
  );
};

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'signin',
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      // Clear leftover Clerk step hashes (for example #/factor-one) from an earlier open.
      if (window.location.hash.startsWith('#/')) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm flex items-start sm:items-center justify-center p-4 overflow-y-auto">
      <div className="relative my-auto">
        <button
          onClick={onClose}
          className="ds-icon-btn w-8 h-8 absolute -top-3 -right-3 z-10 bg-panel border border-line rounded-full shadow-md"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
        {isClerkConfigured ? (
          <ClerkAuthContent isOpen={isOpen} onClose={onClose} mode={mode} />
        ) : (
          <div className="ds-card bg-panel p-6 max-w-sm shadow-lg space-y-3">
            <h3 className="text-[15px] font-semibold text-ink">
              Authentication not configured
            </h3>
            <p className="text-[13px] text-muted leading-relaxed">
              Sign-in requires a Clerk publishable key (<code>VITE_CLERK_PUBLISHABLE_KEY</code>). You can continue exploring and simulating flows in guest mode.
            </p>
            <button onClick={onClose} className="ds-btn ds-btn-primary w-full">
              Continue as guest
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
