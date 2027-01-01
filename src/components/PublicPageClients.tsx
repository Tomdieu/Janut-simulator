'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AboutPage,
  AdminPage,
  ContactPage,
  DashboardPage,
  DocumentationPage,
  FaqPage,
  LandingPage,
  McpPage,
  PrivacyPage,
  ProfilePage,
  TermsPage,
} from '../screens';
import { AuthModal } from './modals/AuthModal';
import { SimulationsManagerModal } from './modals/SimulationsManagerModal';
import { useAuthModal } from '../hooks/useAuthModal';
import { useAuthStore } from '../store/useAuthStore';
import { useSimulationsStore } from '../store/useSimulationsStore';
import type { Scene } from '../types/flow';

const PENDING_ACTION_KEY = 'janut_pending_auth_action';

/** Shared auth modal, simulator launcher and simulations manager for public pages. */
function usePublicPageState() {
  const router = useRouter();
  const auth = useAuthModal();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const currentUser = useAuthStore((state) => state.currentUser);
  const createBlankSimulation = useSimulationsStore((state) => state.createBlankSimulation);
  const [managerOpen, setManagerOpen] = useState(false);

  // After OAuth sign-in the page reloads. Run the pending "open simulator" action.
  useEffect(() => {
    if (!isAuthenticated || !currentUser) return;
    let action: string | null = null;
    try {
      action = sessionStorage.getItem(PENDING_ACTION_KEY);
    } catch {
      action = null;
    }
    if (action === 'open_simulator') {
      try {
        sessionStorage.removeItem(PENDING_ACTION_KEY);
      } catch {
        // sessionStorage can be blocked in some browsers.
      }
      router.push('/simulator');
    }
  }, [isAuthenticated, currentUser, router]);

  const openSimulator = useCallback(
    (templateId?: string) => {
      if (templateId) {
        router.push(`/simulator/${encodeURIComponent(templateId)}`);
        return;
      }
      if (isAuthenticated) {
        router.push('/simulator');
        return;
      }
      try {
        sessionStorage.setItem(PENDING_ACTION_KEY, 'open_simulator');
      } catch {
        // sessionStorage can be blocked in some browsers.
      }
      auth.open('signup');
    },
    [isAuthenticated, router, auth]
  );

  const openManager = useCallback(() => setManagerOpen(true), []);
  const closeManager = useCallback(() => setManagerOpen(false), []);

  const handleSelectSimulation = useCallback(
    (selected: Scene) => {
      router.push(`/simulator/${encodeURIComponent(selected.id)}`);
    },
    [router]
  );

  const handleCreateNewSimulation = useCallback(() => {
    if (!isAuthenticated || !currentUser) {
      auth.open('signup');
      return;
    }
    const blank = createBlankSimulation(currentUser, 'My New Flowchart Simulation', 'process');
    router.push(`/simulator/${encodeURIComponent(blank.id)}`);
  }, [isAuthenticated, currentUser, auth, createBlankSimulation, router]);

  const renderManager = () => (
    <SimulationsManagerModal
      isOpen={managerOpen}
      activeSceneId=""
      onClose={closeManager}
      onSelectSimulation={handleSelectSimulation}
      onCreateNewSimulation={handleCreateNewSimulation}
      onSimulationDeleted={() => undefined}
    />
  );

  return {
    router,
    auth,
    openSimulator,
    openManager,
    renderManager,
  };
}

function AuthHost({
  auth,
}: {
  auth: { isOpen: boolean; mode: 'signin' | 'signup'; close: () => void };
}) {
  return <AuthModal isOpen={auth.isOpen} initialMode={auth.mode} onClose={auth.close} />;
}

export function LandingClient() {
  const { router, auth, openSimulator, openManager, renderManager } = usePublicPageState();
  return (
    <>
      <LandingPage
        onOpenSimulator={openSimulator}
        onOpenAuthModal={auth.open}
        onOpenSimulationsManager={openManager}
        onNavigateDocs={() => router.push('/docs')}
        onNavigateAbout={() => router.push('/about')}
      />
      <AuthHost auth={auth} />
      {renderManager()}
    </>
  );
}

export function DocsClient() {
  const { router, auth, openSimulator, openManager, renderManager } = usePublicPageState();
  return (
    <>
      <DocumentationPage
        onNavigateHome={() => router.push('/')}
        onOpenSimulator={openSimulator}
        onOpenAuthModal={auth.open}
        onOpenSimulationsManager={openManager}
      />
      <AuthHost auth={auth} />
      {renderManager()}
    </>
  );
}

export function AboutClient() {
  const { router, auth, openSimulator, openManager, renderManager } = usePublicPageState();
  return (
    <>
      <AboutPage
        onOpenSimulator={() => openSimulator()}
        onOpenAuthModal={auth.open}
        onNavigateDocs={() => router.push('/docs')}
        onNavigateHome={() => router.push('/')}
      />
      <AuthHost auth={auth} />
      {renderManager()}
    </>
  );
}

export function FaqClient() {
  const { router, auth, openSimulator } = usePublicPageState();
  return (
    <>
      <FaqPage
        onOpenSimulator={() => openSimulator()}
        onOpenAuthModal={auth.open}
        onNavigateDocs={() => router.push('/docs')}
      />
      <AuthHost auth={auth} />
    </>
  );
}

export function McpClient() {
  const { auth } = usePublicPageState();
  return (
    <>
      <McpPage onOpenAuthModal={auth.open} />
      <AuthHost auth={auth} />
    </>
  );
}

export function ContactClient() {
  const { auth } = usePublicPageState();
  return (
    <>
      <ContactPage onOpenAuthModal={auth.open} />
      <AuthHost auth={auth} />
    </>
  );
}

export function PrivacyClient() {
  const { auth } = usePublicPageState();
  return (
    <>
      <PrivacyPage onOpenAuthModal={auth.open} />
      <AuthHost auth={auth} />
    </>
  );
}

export function TermsClient() {
  const { auth } = usePublicPageState();
  return (
    <>
      <TermsPage onOpenAuthModal={auth.open} />
      <AuthHost auth={auth} />
    </>
  );
}

export function DashboardClient() {
  const auth = useAuthModal();
  return (
    <>
      <DashboardPage onOpenAuthModal={auth.open} />
      <AuthHost auth={auth} />
    </>
  );
}

export function AdminClient() {
  const auth = useAuthModal();
  return (
    <>
      <AdminPage onOpenAuthModal={auth.open} />
      <AuthHost auth={auth} />
    </>
  );
}

export function ProfileClient() {
  const auth = useAuthModal();
  return (
    <>
      <ProfilePage onOpenAuthModal={auth.open} />
      <AuthHost auth={auth} />
    </>
  );
}
