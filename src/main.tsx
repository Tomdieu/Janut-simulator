import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ClerkProvider, useAuth, useClerk, useUser } from '@clerk/react';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';
import './lib/posthog';
import { setSupabaseTokenGetter } from './lib/supabase';
import { useAuthStore } from './store/useAuthStore';
import { loadSharedSceneFromUrl } from './utils/shareUtils';
import { Analytics } from "@vercel/analytics/react"
const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string | undefined;
export const isClerkConfigured = Boolean(clerkPublishableKey);

/** Connects Clerk (sign-in) to Supabase (data) and to the auth store. */
function ClerkSupabaseBridge() {
  const { getToken } = useAuth();
  const { signOut } = useClerk();
  const { user, isLoaded } = useUser();

  useEffect(() => {
    setSupabaseTokenGetter(() => getToken());
    useAuthStore.getState().bindSignOut(() => signOut());
    return () => {
      setSupabaseTokenGetter(null);
    };
  }, [getToken, signOut]);

  useEffect(() => {
    if (!isLoaded) return;
    let cancelled = false;

    if (!user) {
      void useAuthStore.getState().applyClerkUser(null);
      return;
    }

    void (async () => {
      // Wait briefly until Clerk has a session token ready for Supabase.
      for (let attempt = 0; attempt < 15 && !cancelled; attempt += 1) {
        try {
          const token = await getToken();
          if (token) break;
        } catch {
          // Clerk may not have a session yet.
        }
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
      if (cancelled) return;
      await useAuthStore.getState().applyClerkUser({
        id: user.id,
        fullName: user.fullName,
        firstName: user.firstName,
        username: user.username,
        createdAt: user.createdAt,
        primaryEmailAddress: user.primaryEmailAddress
          ? { emailAddress: user.primaryEmailAddress.emailAddress }
          : null,
        emailAddresses: user.emailAddresses?.map((item) => ({
          emailAddress: item.emailAddress,
        })),
      });
    })();

    return () => {
      cancelled = true;
    };
    // Only re-run when the signed-in user changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, user?.id]);

  return null;
}

function GuestAuthInit() {
  useEffect(() => {
    void useAuthStore.getState().applyClerkUser(null);
  }, []);
  return null;
}

const appTree = (
  <BrowserRouter>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </BrowserRouter>
);

function renderApp() {
  createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {clerkPublishableKey ? (
      <ClerkProvider publishableKey={clerkPublishableKey} afterSignOutUrl="/">
        <ClerkSupabaseBridge />
        {appTree}
      </ClerkProvider>
    ) : (
      <>
        <GuestAuthInit />
        {appTree}
      </>
    )}
  </StrictMode>
  );
}

// A compressed share link (?flowz=...) holds the scene. Decode it first so the
// app can read the scene synchronously on its first render.
void loadSharedSceneFromUrl().finally(renderApp);
