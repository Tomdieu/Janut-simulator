'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight, LogIn, Menu, UserPlus, X } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { UserMenu } from './UserMenu';
import { JanutMark } from './brand/JanutMark';

export type Section =
  | 'home'
  | 'workflow'
  | 'process'
  | 'logic'
  | 'learn'
  | 'use-cases'
  | 'docs'
  | 'mcp'
  | 'about'
  | 'faq'
  | 'dashboard'
  | 'profile'
  | 'admin'
  | 'contact'
  | 'privacy'
  | 'terms';

interface SiteHeaderProps {
  active?: Section;
  onOpenAuthModal?: (mode?: 'signin' | 'signup') => void;
}

const NAV_LINKS: Array<{ id: Section; label: string; to: string }> = [
  { id: 'workflow', label: 'Workflow simulation', to: '/workflow-simulation' },
  { id: 'process', label: 'Process simulation', to: '/process-simulation' },
  { id: 'logic', label: 'System logic', to: '/system-logic-modeling' },
  { id: 'learn', label: 'Guides', to: '/learn' },
  { id: 'docs', label: 'Docs', to: '/docs' },
  { id: 'mcp', label: 'MCP', to: '/mcp' },
];

const MOBILE_EXTRA_LINKS: Array<{ id: Section; label: string; to: string }> = [
  { id: 'home', label: 'Home', to: '/' },
  { id: 'about', label: 'About', to: '/about' },
  { id: 'faq', label: 'FAQ', to: '/faq' },
  { id: 'contact', label: 'Contact', to: '/contact' },
];

/** Shared header for all public pages. The simulator workspace has its own toolbar. */
export const SiteHeader: React.FC<SiteHeaderProps> = ({ active = 'home', onOpenAuthModal }) => {
  const { currentUser, isAuthenticated } = useAuthStore();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const handleExamples = () => {
    setMenuOpen(false);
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

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-40 bg-panel/90 backdrop-blur-md border-b border-line">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 text-left shrink-0">
          <JanutMark />
          <span className="text-[15px] font-semibold tracking-tight">Janut</span>
          <span className="text-[10px] font-mono text-faint border border-line rounded px-1.5 py-0.5 leading-none">
            v4.0
          </span>
        </Link>

        <nav
          aria-label="Primary"
          className="hidden lg:flex items-center gap-5 text-[13px] text-muted"
        >
          {NAV_LINKS.map((item) => (
            <Link
              key={item.id}
              href={item.to}
              className={`hover:text-ink transition-colors whitespace-nowrap ${
                active === item.id ? 'text-ink font-medium' : ''
              }`}
            >
              {item.label}
            </Link>
          ))}
          <button onClick={handleExamples} className="hover:text-ink transition-colors whitespace-nowrap">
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
                <span className="hidden sm:inline">Sign in</span>
              </button>
              <button
                onClick={() => onOpenAuthModal?.('signup')}
                className="ds-btn ds-btn-primary ds-btn-sm"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Create account</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="ds-icon-btn lg:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-site-menu"
          >
            {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="mobile-site-menu" className="lg:hidden border-t border-line bg-panel">
          <nav aria-label="Mobile" className="max-w-6xl mx-auto px-5 sm:px-8 py-4 flex flex-col gap-1">
            {[...MOBILE_EXTRA_LINKS.slice(0, 1), ...NAV_LINKS, ...MOBILE_EXTRA_LINKS.slice(1)].map(
              (item) => (
                <Link
                  key={item.id}
                  href={item.to}
                  onClick={closeMenu}
                  className={`rounded-md px-2 py-2 text-[14px] hover:bg-subtle transition-colors ${
                    active === item.id ? 'text-ink font-medium' : 'text-muted'
                  }`}
                >
                  {item.label}
                </Link>
              )
            )}
            <button
              type="button"
              onClick={handleExamples}
              className="text-left rounded-md px-2 py-2 text-[14px] text-muted hover:bg-subtle transition-colors"
            >
              Examples
            </button>
          </nav>
        </div>
      )}
    </header>
  );
};
