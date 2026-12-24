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

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'signin',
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
      onClose();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isSignedIn]);

  if (!isOpen) return null;

  // After sign-in, Clerk returns to the current page. The app then runs the
  // pending action (open the simulator, or fork the current model).
  const returnUrl =
    typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/';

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
        {mode === 'signin' ? (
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
        )}
      </div>
    </div>
  );
};
