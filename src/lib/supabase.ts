import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

if (!isSupabaseConfigured) {
  console.warn(
    'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local.'
  );
}

// Sign-in is handled by Clerk. This function returns the current Clerk session
// token. The bridge component in main.tsx sets it after Clerk loads.
type TokenGetter = () => Promise<string | null>;

let clerkTokenGetter: TokenGetter | null = null;

export function setSupabaseTokenGetter(getter: TokenGetter | null) {
  clerkTokenGetter = getter;
}

export async function getClerkSessionToken(): Promise<string | null> {
  return clerkTokenGetter ? clerkTokenGetter() : null;
}

// Supabase checks the Clerk token on every request and reads the user ID from
// it. Row Level Security protects the data on the database side. The
// publishable key is safe to send to the browser.
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseKey || 'sb_publishable_placeholder',
  {
    accessToken: async () => {
      if (!clerkTokenGetter) return null;
      try {
        return await clerkTokenGetter();
      } catch {
        return null;
      }
    },
  }
);
