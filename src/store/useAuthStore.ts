import { create } from 'zustand';
import { Scene } from '../types/flow';
import { apiFetch } from '../lib/apiClient';
import { useSimulationsStore } from './useSimulationsStore';
import posthog, { isPostHogConfigured } from '../lib/posthog';

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarColor: string;
  createdAt: string;
  /** True when this user can open the admin dashboard. */
  isAdmin: boolean;
  /** True when the account can sign in with an email and password. */
  hasPassword?: boolean;
}

/** The parts of the NextAuth session user object that this app needs. */
export interface SessionUserLike {
  id: string;
  name?: string | null;
  email?: string | null;
}

interface ProfileResponse {
  user: User;
}

interface AuthState {
  currentUser: User | null;
  isAuthenticated: boolean;
  /** True until the first session check finishes. */
  initializing: boolean;
  logout: () => Promise<void>;
  canModifySimulation: (scene: Scene) => boolean;
  /** Called by the session bridge when the signed-in user changes. */
  applySessionUser: (sessionUser: SessionUserLike | null) => Promise<void>;
  /** Update the signed-in user after a profile edit. */
  updateCurrentUser: (user: User) => void;
  /** Called by the session bridge to store NextAuth's sign-out function. */
  bindSignOut: (signOut: (() => Promise<void>) | null) => void;
}

let nextAuthSignOut: (() => Promise<void>) | null = null;
let identifiedUserId: string | null = null;

function identifyUser(user: User) {
  if (!isPostHogConfigured) return;
  // Switching directly between accounts: start clean before identifying the new one.
  if (identifiedUserId && identifiedUserId !== user.id) posthog.reset();
  posthog.identify(user.id, {
    email: user.email,
    name: user.name,
    role: user.role,
  });
  identifiedUserId = user.id;
}

function resetIdentity() {
  if (!isPostHogConfigured || !identifiedUserId) return;
  posthog.reset();
  identifiedUserId = null;
}

async function fetchProfile(sessionUser: SessionUserLike): Promise<User | null> {
  try {
    const result = await apiFetch<ProfileResponse>('/api/profile');
    return result.user ?? null;
  } catch (err) {
    console.warn('Could not load profile:', err);
    if (isPostHogConfigured) {
      posthog.captureException(err, { context: 'fetch_profile', user_id: sessionUser.id });
    }
    return null;
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  currentUser: null,
  isAuthenticated: false,
  initializing: true,

  bindSignOut: (signOut) => {
    nextAuthSignOut = signOut;
  },

  applySessionUser: async (sessionUser) => {
    if (!sessionUser) {
      resetIdentity();
      set({ currentUser: null, isAuthenticated: false, initializing: false });
      useSimulationsStore.getState().syncForUser(null);
      return;
    }

    const wasAuthenticated = get().isAuthenticated;
    const currentId = get().currentUser?.id ?? null;
    if (currentId === sessionUser.id && wasAuthenticated) {
      set({ initializing: false });
      return;
    }

    const email = sessionUser.email || '';
    const fallbackName = sessionUser.name || (email ? email.split('@')[0] : 'New Designer');
    const profile = await fetchProfile(sessionUser);
    const user: User = profile ?? {
      id: sessionUser.id,
      email,
      name: fallbackName,
      role: 'Workflow Designer',
      avatarColor: '#0284c7',
      createdAt: new Date().toISOString(),
      isAdmin: false,
      hasPassword: false,
    };

    identifyUser(user);
    set({ currentUser: user, isAuthenticated: true, initializing: false });
    if (!wasAuthenticated && isPostHogConfigured) {
      posthog.capture('user_signed_in', {
        user_id: user.id,
        email: user.email,
        method: 'oauth',
      });
    }
    useSimulationsStore.getState().syncForUser(user.id);
  },

  updateCurrentUser: (user) => {
    identifyUser(user);
    set({ currentUser: user });
  },

  logout: async () => {
    // Capture before signOut: the session bridge clears the user while signOut runs.
    if (isPostHogConfigured) posthog.capture('user_logged_out');
    try {
      if (nextAuthSignOut) {
        await nextAuthSignOut();
      }
    } catch (err) {
      console.warn('Sign out request failed:', err);
    }
    resetIdentity();
    set({ currentUser: null, isAuthenticated: false });
    useSimulationsStore.getState().syncForUser(null);
  },

  canModifySimulation: (scene: Scene) => {
    const user = get().currentUser;
    if (!user) return false;

    // The owner can always edit their own simulation.
    if (scene.ownerId && scene.ownerId === user.id) return true;

    // A fresh custom scene that has no owner yet belongs to the signed-in user.
    if (!scene.ownerId && (scene.id === 'blank' || scene.category === 'Custom')) return true;

    // Public templates and shared models from other people are read-only (fork to edit).
    return false;
  },
}));
