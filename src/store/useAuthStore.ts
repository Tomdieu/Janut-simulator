import { create } from 'zustand';
import { Scene } from '../types/flow';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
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
}

const AVATAR_COLORS = ['#0284c7', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#06b6d4'];

interface ProfileRow {
  id: string;
  name: string | null;
  role: string | null;
  avatar_color: string | null;
  is_admin?: boolean | null;
}

/** The parts of the Clerk user object that this app needs. */
export interface ClerkUserLike {
  id: string;
  fullName?: string | null;
  firstName?: string | null;
  username?: string | null;
  createdAt?: Date | string | null;
  primaryEmailAddress?: { emailAddress?: string | null } | null;
  emailAddresses?: Array<{ emailAddress?: string | null }> | null;
}

interface AuthState {
  currentUser: User | null;
  isAuthenticated: boolean;
  /** True until the first Clerk session check finishes. */
  initializing: boolean;
  logout: () => Promise<void>;
  canModifySimulation: (scene: Scene) => boolean;
  /** Called by the Clerk bridge when the Clerk user changes. */
  applyClerkUser: (clerkUser: ClerkUserLike | null) => Promise<void>;
  /** Called by the Clerk bridge to store Clerk's sign-out function. */
  bindSignOut: (signOut: (() => Promise<void>) | null) => void;
}

function emailOf(clerkUser: ClerkUserLike): string {
  return (
    clerkUser.primaryEmailAddress?.emailAddress ||
    clerkUser.emailAddresses?.find((item) => item.emailAddress)?.emailAddress ||
    ''
  );
}

function mapClerkUser(clerkUser: ClerkUserLike, profile: ProfileRow | null): User {
  const email = emailOf(clerkUser);
  const fallbackName = email
    ? email.split('@')[0]
    : clerkUser.username || 'New Designer';
  const created = clerkUser.createdAt
    ? new Date(clerkUser.createdAt).toISOString()
    : new Date().toISOString();
  return {
    id: clerkUser.id,
    email,
    name: profile?.name || clerkUser.fullName || clerkUser.firstName || fallbackName,
    role: profile?.role || 'Workflow Designer',
    avatarColor: profile?.avatar_color || AVATAR_COLORS[0],
    createdAt: created,
    isAdmin: Boolean(profile?.is_admin),
  };
}

async function fetchProfile(userId: string): Promise<ProfileRow | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase
    .from('profiles')
    // select * keeps this working before the is_admin migration runs.
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (error) {
    console.warn('Could not load profile:', error.message);
    if (isPostHogConfigured) posthog.captureException(error, { context: 'fetch_profile', user_id: userId });
    return null;
  }
  return (data as ProfileRow | null) ?? null;
}

async function createProfile(clerkUser: ClerkUserLike, name: string): Promise<ProfileRow | null> {
  if (!isSupabaseConfigured) return null;
  const avatarColor = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
  const { data, error } = await supabase
    .from('profiles')
    .insert({
      id: clerkUser.id,
      name,
      role: 'Workflow Designer',
      avatar_color: avatarColor,
    })
    .select('id, name, role, avatar_color')
    .maybeSingle();
  if (error) {
    console.warn('Could not create profile:', error.message);
    if (isPostHogConfigured) posthog.captureException(error, { context: 'create_profile', user_id: clerkUser.id });
    return null;
  }
  return (data as ProfileRow | null) ?? null;
}

let clerkSignOut: (() => Promise<void>) | null = null;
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

export const useAuthStore = create<AuthState>((set, get) => ({
  currentUser: null,
  isAuthenticated: false,
  initializing: true,

  bindSignOut: (signOut) => {
    clerkSignOut = signOut;
  },

  applyClerkUser: async (clerkUser) => {
    if (!clerkUser) {
      resetIdentity();
      set({ currentUser: null, isAuthenticated: false, initializing: false });
      useSimulationsStore.getState().syncForUser(null);
      return;
    }

    const wasAuthenticated = get().isAuthenticated;
    const currentId = get().currentUser?.id ?? null;
    if (currentId === clerkUser.id && get().isAuthenticated) {
      set({ initializing: false });
      return;
    }

    const initial = mapClerkUser(clerkUser, null);
    let profile = await fetchProfile(clerkUser.id);
    const isNewUser = !profile;
    if (!profile) {
      profile = await createProfile(clerkUser, initial.name);
    }
    const user = mapClerkUser(clerkUser, profile);
    identifyUser(user);
    set({ currentUser: user, isAuthenticated: true, initializing: false });
    if (!wasAuthenticated && isPostHogConfigured) {
      if (isNewUser) {
        posthog.capture('user_signed_up', { user_id: user.id, email: user.email, method: 'clerk' });
      } else {
        posthog.capture('user_signed_in', { user_id: user.id, email: user.email, method: 'clerk' });
      }
    }
    void useSimulationsStore.getState().loadForUser(user.id);
  },

  logout: async () => {
    // Capture before signOut: the Clerk bridge clears the user while signOut runs.
    if (isPostHogConfigured) posthog.capture('user_logged_out');
    try {
      if (clerkSignOut) {
        await clerkSignOut();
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
