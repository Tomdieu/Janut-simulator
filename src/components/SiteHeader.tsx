'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight, LogIn, UserPlus } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { UserMenu } from './UserMenu';

type Section = 'home' | 'docs' | 'mcp' | 'about' | 'faq' | 'dashboard' | 'admin' | 'contact' | 'privacy' | 'terms';

interface SiteHeaderProps {
  active?: Section;
  onOpenAuthModal?: (mode?: 'signin' | 'signup') => void;
}

const NAV_LINKS: Array<{ id: Section; label: string; to: string }> = [
  { id: 'home', label: 'Home', to: '/' },
  { id: 'docs', label: 'Documentation', to: '/docs' },
  { id: 'mcp', label: 'MCP setup', to: '/mcp' },
  { id: 'about', label: 'About', to: '/about' },
  { id: 'faq', label: 'FAQ', to: '/faq' },
  // { id: 'dashboard', label: 'Dashboard', to: '/dashboard' },
];

/** Shared header for all public pages. The simulator workspace has its own toolbar. */
export const SiteHeader: React.FC<SiteHeaderProps> = ({ active = 'home', onOpenAuthModal }) => {
  const { currentUser, isAuthenticated } = useAuthStore();
  const pathname = usePathname();
  const router = useRouter();

  const handleExamples = () => {
    const scrollToExamples = () => {
      document.getElementById('examples')?.scrollIntoView({ behavior: 'smooth' });
    };
    if (pathname === '/') {
      scrollToExamples();
    } else {
      router.push('/');
      setTimeout(scrollToExamples, 150);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-panel/90 backdrop-blur-md border-b border-line">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 text-left shrink-0">
          <span className="w-6 h-6 rounded-[6px] bg-ink text-white flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <rect x="1" y="1.5" width="4" height="4" rx="0.75" fill="currentColor" />
              <rect x="7" y="1.5" width="4" height="4" rx="0.75" stroke="currentColor" strokeWidth="1.1" />
              <rect x="4" y="7" width="4" height="3.5" rx="0.75" stroke="currentColor" strokeWidth="1.1" />
            </svg>
          </span>
          <span className="text-[15px] font-semibold tracking-tight">Janut</span>
          <span className="text-[10px] font-mono text-faint border border-line rounded px-1.5 py-0.5 leading-none">
            v4.0
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-[13px] text-muted">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.id}
              href={item.to}
              className={`hover:text-ink transition-colors ${
                active === item.id ? 'text-ink font-medium' : ''
              }`}
            >
              {item.label}
            </Link>
          ))}
          <button onClick={handleExamples} className="hover:text-ink transition-colors">
            Examples
          </button>
        </nav>

        <div className="flex items-center gap-2">
          {isAuthenticated && currentUser ? (
            <>
              <Link href="/simulator" className="ds-btn ds-btn-primary ds-btn-sm">
                Open workspace
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <UserMenu />
            </>
          ) : (
            <>
              <button
                onClick={() => onOpenAuthModal?.('signin')}
                className="ds-btn ds-btn-ghost ds-btn-sm"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign in</span>
              </button>
              <button
                onClick={() => onOpenAuthModal?.('signup')}
                className="ds-btn ds-btn-primary ds-btn-sm"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Create account</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
