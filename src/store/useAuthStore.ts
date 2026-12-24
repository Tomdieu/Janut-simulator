import { create } from 'zustand';
import { Scene } from '../types/flow';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useSimulationsStore } from './useSimulationsStore';
import posthog, { isPostHogConfigured } from '../lib/posthog';
import { appLogger } from '../lib/logger';

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarColor: string;
  createdAt: string;
}

const AVATAR_COLORS = ['#0284c7', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#06b6d4'];

interface ProfileRow {
  id: string;
  name: string | null;
  role: string | null;
  avatar_color: string | null;
}

interface AuthResult {
  success: boolean;
  error?: string;
  needsConfirmation?: boolean;
}

export type OAuthProvider = 'google' | 'github';

interface AuthState {
  currentUser: User | null;
  isAuthenticated: boolean;
  /** True until the first session check finishes. */
  initializing: boolean;
  login: (email: string, password?: string) => Promise<AuthResult>;
  loginWithOAuth: (provider: OAuthProvider) => Promise<AuthResult>;
  signup: (
    name: string,
    email: string,
    password?: string,
    role?: string
  ) => Promise<AuthResult>;
  logout: () => Promise<void>;
  canModifySimulation: (scene: Scene) => boolean;
  initialize: () => Promise<void>;
}

function friendlyAuthError(message?: string): string {
  const lower = (message || '').toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Wrong email or password. Try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Confirm your email first. Check your inbox for the link.';
  }
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return 'An account with this email already exists. Please sign in.';
  }
  if (lower.includes('password should be at least')) {
    return 'Use a password with at least 6 characters.';
  }
  if (lower.includes('rate limit') || lower.includes('too many')) {
    return 'Too many tries. Wait a minute and try again.';
  }
  if (lower.includes('provider is not enabled') || lower.includes('unsupported provider')) {
    return 'This sign-in option is not set up yet. Use email and password for now.';
  }
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Cannot reach the server. Check your internet connection.';
  }
  return message || 'Something went wrong. Try again.';
}

function mapAuthUser(
  authUser: {
    id: string;
    email?: string | null;
    created_at?: string;
    user_metadata?: Record<string, any>;
  },
  profile: ProfileRow | null
): User {
  const meta = authUser.user_metadata || {};
  const email = authUser.email || '';
  const fallbackName = email ? email.split('@')[0] : 'New Designer';
  return {
    id: authUser.id,
    email,
    name: profile?.name || meta.name || fallbackName,
    role: profile?.role || meta.role || 'Workflow Designer',
    avatarColor: profile?.avatar_color || meta.avatar_color || '#0284c7',
    createdAt: authUser.created_at || new Date().toISOString(),
  };
}

async function fetchProfile(userId: string): Promise<ProfileRow | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, name, role, avatar_color')
    .eq('id', userId)
    .maybeSingle();
  if (error) {
    console.warn('Could not load profile:', error.message);
    return null;
  }
  return (data as ProfileRow | null) ?? null;
}

let listenerAttached = false;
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

export const useAuthStore = create<AuthState>((set, get) => {
  const applySessionUser = async (
    authUser: { id: string; email?: string | null; created_at?: string; user_metadata?: Record<string, any> } | null
  ) => {
    if (!authUser) {
      resetIdentity();
      set({ currentUser: null, isAuthenticated: false, initializing: false });
      useSimulationsStore.getState().syncForUser(null);
      return;
    }

    const profile = await fetchProfile(authUser.id);
    const user = mapAuthUser(authUser, profile);
    identifyUser(user);
    set({ currentUser: user, isAuthenticated: true, initializing: false });
    void useSimulationsStore.getState().loadForUser(user.id);
  };

  return {
    currentUser: null,
    isAuthenticated: false,
    initializing: true,

    initialize: async () => {
      if (listenerAttached) return;
      listenerAttached = true;

      if (!isSupabaseConfigured) {
        set({ currentUser: null, isAuthenticated: false, initializing: false });
        return;
      }

      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) {
          console.warn('Could not read the login session:', error.message);
        }
        await applySessionUser(data.session?.user ?? null);
      } catch (err) {
        console.warn('Auth session check failed:', err);
        set({ currentUser: null, isAuthenticated: false, initializing: false });
      }

      supabase.auth.onAuthStateChange((_event, session) => {
        const nextUser = session?.user ?? null;
        const currentId = get().currentUser?.id ?? null;
        if ((nextUser?.id ?? null) === currentId) return;
        // Run outside the callback to avoid blocking the Supabase client.
        setTimeout(() => {
          void applySessionUser(nextUser);
        }, 0);
      });
    },

    login: async (email: string, password?: string) => {
      if (!isSupabaseConfigured) {
        return { success: false, error: 'Supabase is not configured for this build.' };
      }
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail) return { success: false, error: 'Enter your email address.' };
      if (!password) return { success: false, error: 'Enter your password.' };

      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) {
          appLogger.warn('login failed', { auth_flow: 'password' });
          return { success: false, error: friendlyAuthError(error.message) };
        }
        await applySessionUser(data.user);
        appLogger.info('login succeeded', { auth_flow: 'password' });
        if (isPostHogConfigured) posthog.capture('user_logged_in');
        return { success: true };
      } catch (err) {
        return {
          success: false,
          error: friendlyAuthError(err instanceof Error ? err.message : undefined),
        };
      }
    },

    loginWithOAuth: async (provider: OAuthProvider) => {
      if (!isSupabaseConfigured) {
        return { success: false, error: 'Supabase is not configured for this build.' };
      }
      try {
        // The browser leaves the page here. Supabase sends the user back to the
        // site root, and the session listener picks up the new login.
        const { error } = await supabase.auth.signInWithOAuth({
          provider,
          options: { redirectTo: `${window.location.origin}/` },
        });
        if (error) {
          return { success: false, error: friendlyAuthError(error.message) };
        }
        return { success: true };
      } catch (err) {
        return {
          success: false,
          error: friendlyAuthError(err instanceof Error ? err.message : undefined),
        };
      }
    },

    signup: async (
      name: string,
      email: string,
      password: string = '',
      role: string = 'Workflow Designer'
    ) => {
      if (!isSupabaseConfigured) {
        return { success: false, error: 'Supabase is not configured for this build.' };
      }
      const cleanName = name.trim();
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanName) return { success: false, error: 'Enter your full name.' };
      if (!cleanEmail || !cleanEmail.includes('@')) {
        return { success: false, error: 'Enter a valid email address.' };
      }
      if (!password || password.length < 6) {
        return { success: false, error: 'Use a password with at least 6 characters.' };
      }

      const avatarColor = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

      try {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              name: cleanName,
              role: role.trim() || 'Workflow Designer',
              avatar_color: avatarColor,
            },
          },
        });
        if (error) {
          return { success: false, error: friendlyAuthError(error.message) };
        }

        if (!data.session) {
          // Email confirmation is enabled on the project.
          // No identified user yet, so this event is anonymous until they sign in.
          if (isPostHogConfigured) posthog.capture('user_signed_up', { needs_confirmation: true });
          return { success: true, needsConfirmation: true };
        }

        await applySessionUser(data.user);
        if (isPostHogConfigured) posthog.capture('user_signed_up', { needs_confirmation: false });
        return { success: true };
      } catch (err) {
        return {
          success: false,
          error: friendlyAuthError(err instanceof Error ? err.message : undefined),
        };
      }
    },

    logout: async () => {
      // Capture before signOut/reset: the auth listener can reset identity while signOut is awaited.
      if (isPostHogConfigured) posthog.capture('user_logged_out');
      try {
        if (isSupabaseConfigured) {
          await supabase.auth.signOut();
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
  };
});
