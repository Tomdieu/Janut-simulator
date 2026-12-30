'use client';

import { useCallback, useState } from 'react';

export function useAuthModal(initialMode: 'signin' | 'signup' = 'signin') {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);

  const open = useCallback(
    (nextMode?: 'signin' | 'signup') => {
      setMode(nextMode || initialMode);
      setIsOpen(true);
    },
    [initialMode]
  );

  const close = useCallback(() => setIsOpen(false), []);

  return { isOpen, mode, open, close };
}
