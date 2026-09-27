import { create } from 'zustand';
import { Scene } from '../types/flow';

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: string;
  avatarColor: string;
  createdAt: string;
}

const DEFAULT_USERS: User[] = [
  {
    id: 'user-ivan',
    name: 'Ivan Tomdieu',
    email: 'ivan.tomdieu@facsciences-uy1.cm',
    password: 'password123',
    role: 'Lead Architect & Creator',
    avatarColor: '#0284c7', // sky-600
    createdAt: '2026-09-01T00:00:00.000Z',
  },
  {
    id: 'user-sarah',
    name: 'Sarah Miller',
    email: 'sarah@fintech.dev',
    password: 'password123',
    role: 'FinTech Escrow Specialist',
    avatarColor: '#10b981', // emerald-500
    createdAt: '2026-09-10T00:00:00.000Z',
  },
  {
    id: 'user-alex',
    name: 'Alex Rivera',
    email: 'alex@cloudsys.net',
    password: 'password123',
    role: 'Cloud Infrastructure Engineer',
    avatarColor: '#8b5cf6', // violet-500
    createdAt: '2026-09-15T00:00:00.000Z',
  },
];

const STORAGE_USERS_KEY = 'janut_simulator_users';
const STORAGE_CURRENT_USER_KEY = 'janut_simulator_current_user';

function getStoredUsers(): User[] {
  try {
    const raw = localStorage.getItem(STORAGE_USERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback
  }
  return DEFAULT_USERS;
}

function getStoredCurrentUser(): User | null {
  try {
    const raw = localStorage.getItem(STORAGE_CURRENT_USER_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // fallback
  }
  return null;
}

interface AuthState {
  currentUser: User | null;
  users: User[];
  isAuthenticated: boolean;
  login: (email: string, password?: string) => { success: boolean; error?: string };
  signup: (name: string, email: string, password?: string, role?: string) => { success: boolean; error?: string };
  logout: () => void;
  switchUser: (userId: string) => void;
  canModifySimulation: (scene: Scene) => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => {
  const initialUsers = getStoredUsers();
  const initialUser = getStoredCurrentUser();

  return {
    currentUser: initialUser,
    users: initialUsers,
    isAuthenticated: initialUser !== null,

    login: (email: string, password?: string) => {
      const users = get().users;
      const normalizedEmail = email.trim().toLowerCase();
      const user = users.find((u) => u.email.toLowerCase() === normalizedEmail);

      if (!user) {
        return { success: false, error: 'No user account found with this email address.' };
      }

      if (password && user.password && user.password !== password) {
        return { success: false, error: 'Incorrect password entered.' };
      }

      try {
        localStorage.setItem(STORAGE_CURRENT_USER_KEY, JSON.stringify(user));
      } catch {
        // ignore
      }

      set({ currentUser: user, isAuthenticated: true });
      return { success: true };
    },

    signup: (name: string, email: string, password: string = 'password123', role: string = 'Workflow Designer') => {
      const users = get().users;
      const normalizedEmail = email.trim().toLowerCase();
      const existing = users.find((u) => u.email.toLowerCase() === normalizedEmail);

      if (existing) {
        return { success: false, error: 'An account with this email already exists. Please sign in.' };
      }

      const colors = ['#0284c7', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#06b6d4'];
      const avatarColor = colors[Math.floor(Math.random() * colors.length)];

      const newUser: User = {
        id: `user-${Date.now()}`,
        name: name.trim() || 'New Designer',
        email: normalizedEmail,
        password: password || 'password123',
        role: role.trim() || 'Workflow Designer',
        avatarColor,
        createdAt: new Date().toISOString(),
      };

      const updatedUsers = [...users, newUser];

      try {
        localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(updatedUsers));
        localStorage.setItem(STORAGE_CURRENT_USER_KEY, JSON.stringify(newUser));
      } catch {
        // ignore
      }

      set({
        users: updatedUsers,
        currentUser: newUser,
        isAuthenticated: true,
      });

      return { success: true };
    },

    logout: () => {
      try {
        localStorage.removeItem(STORAGE_CURRENT_USER_KEY);
      } catch {
        // ignore
      }
      set({ currentUser: null, isAuthenticated: false });
    },

    switchUser: (userId: string) => {
      const user = get().users.find((u) => u.id === userId);
      if (user) {
        try {
          localStorage.setItem(STORAGE_CURRENT_USER_KEY, JSON.stringify(user));
        } catch {
          // ignore
        }
        set({ currentUser: user, isAuthenticated: true });
      }
    },

    canModifySimulation: (scene: Scene) => {
      const user = get().currentUser;
      if (!user) return false;

      // If user owns this simulation explicitly
      if (scene.ownerId && scene.ownerId === user.id) return true;

      // If user is lead creator Ivan, they can edit canonical templates or custom scenes
      if (user.id === 'user-ivan') return true;

      // If it's a freshly created blank canvas or custom scene by this session
      if (scene.id === 'blank' || scene.category === 'Custom') return true;

      // Public templates are read-only for other users (prompting them to Fork)
      if (scene.isPublicTemplate) return false;

      // Default fallback
      return false;
    },
  };
});
