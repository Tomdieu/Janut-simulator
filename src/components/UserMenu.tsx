'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown, LayoutDashboard, LogOut, ShieldCheck, UserRound } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';

interface UserMenuProps {
  /** Show only the avatar circle. Used in the compact simulator header. */
  compact?: boolean;
}

/** The signed-in user menu. Used in every header of the app. */
export const UserMenu: React.FC<UserMenuProps> = ({ compact = false }) => {
  const { currentUser, isAuthenticated, logout } = useAuthStore();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isAuthenticated) setOpen(false);
  }, [isAuthenticated]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  if (!isAuthenticated || !currentUser) return null;

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        title={`${currentUser.name} (${currentUser.role})`}
        className="inline-flex items-center gap-1.5 h-8 pl-1.5 pr-1.5 rounded-md border border-line hover:bg-inset transition-colors"
      >
        <span
          className="w-6 h-6 rounded-full border border-line flex items-center justify-center text-[11px] font-semibold text-ink shrink-0"
          style={{ backgroundColor: currentUser.avatarColor }}
        >
          {currentUser.name[0]}
        </span>
        {!compact && (
          <span className="hidden sm:inline text-[13px] font-medium max-w-[120px] truncate">
            {currentUser.name}
          </span>
        )}
        <ChevronDown
          className={`w-3.5 h-3.5 text-muted transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-60 ds-card bg-panel shadow-[0_1px_2px_rgba(0,0,0,0.04),0_16px_40px_-12px_rgba(0,0,0,0.22)] p-1.5 z-50"
        >
          <div className="px-2.5 py-2 mb-1">
            <p className="text-[13px] font-medium text-ink truncate">{currentUser.name}</p>
            <p className="text-[11.5px] text-muted truncate">{currentUser.email}</p>
          </div>
          <div className="h-px bg-line my-1" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              router.push('/dashboard');
            }}
            className="w-full flex items-center gap-2.5 px-2.5 h-9 rounded-md text-[13px] text-ink hover:bg-inset transition-colors text-left"
          >
            <LayoutDashboard className="w-3.5 h-3.5 text-muted" />
            <span>Dashboard</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              router.push('/profile');
            }}
            className="w-full flex items-center gap-2.5 px-2.5 h-9 rounded-md text-[13px] text-ink hover:bg-inset transition-colors text-left"
          >
            <UserRound className="w-3.5 h-3.5 text-muted" />
            <span>Profile</span>
          </button>
          {currentUser.isAdmin && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                router.push('/admin');
              }}
              className="w-full flex items-center gap-2.5 px-2.5 h-9 rounded-md text-[13px] text-ink hover:bg-inset transition-colors text-left"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-muted" />
              <span>Admin dashboard</span>
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              router.push('/simulator');
            }}
            className="w-full flex items-center gap-2.5 px-2.5 h-9 rounded-md text-[13px] text-ink hover:bg-inset transition-colors text-left"
          >
            <span className="w-3.5 h-3.5 flex items-center justify-center text-muted">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <rect x="1" y="1.5" width="4" height="4" rx="0.75" fill="currentColor" />
                <rect
                  x="7"
                  y="1.5"
                  width="4"
                  height="4"
                  rx="0.75"
                  stroke="currentColor"
                  strokeWidth="1.1"
                />
                <rect
                  x="4"
                  y="7"
                  width="4"
                  height="3.5"
                  rx="0.75"
                  stroke="currentColor"
                  strokeWidth="1.1"
                />
              </svg>
            </span>
            <span>Open workspace</span>
          </button>
          <div className="h-px bg-line my-1" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              void logout();
            }}
            className="w-full flex items-center gap-2.5 px-2.5 h-9 rounded-md text-[13px] text-ink hover:bg-inset transition-colors text-left"
          >
            <LogOut className="w-3.5 h-3.5 text-muted" />
            <span>Sign out</span>
          </button>
        </div>
      )}
    </div>
  );
};
