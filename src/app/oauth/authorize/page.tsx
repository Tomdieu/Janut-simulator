import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { auth } from '@/auth';
import { loadAuthorizeClient } from '@/lib/mcp/authorize';
import { isAllowedResource, normalizeScope } from '@/lib/mcp/oauth';
import { OAuthSignInButtons } from './OAuthSignInButtons';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Authorize access — Janut Simulator',
  robots: { index: false, follow: false },
};

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-panel text-ink flex items-center justify-center px-5 py-10 font-sans">
      <main className="w-full max-w-[420px]">
        <Link href="/" className="mb-5 inline-flex items-center gap-2 text-[13px] font-semibold text-ink">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-accent text-[11px] font-bold text-white">
            J
          </span>
          Janut Simulator
        </Link>
        <div className="ds-card bg-panel p-6 shadow-lg">{children}</div>
        <p className="mt-4 text-center text-[11.5px] text-muted">
          Janut shares access only to your saved flows. You can remove access at any time.
        </p>
      </main>
    </div>
  );
}

function ErrorCard({ title, detail }: { title: string; detail: string }) {
  return (
    <Card>
      <h1 className="text-[18px] font-semibold text-ink">{title}</h1>
      <p className="mt-2 text-[13px] leading-relaxed text-muted">{detail}</p>
      <Link href="/" className="ds-btn mt-5 w-full justify-center">
        Go to Janut
      </Link>
    </Card>
  );
}

export default async function AuthorizePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const pick = (key: string) => {
    const value = params[key];
    return typeof value === 'string' ? value : '';
  };

  const clientId = pick('client_id');
  const redirectUri = pick('redirect_uri');
  const state = pick('state');
  const responseType = pick('response_type') || 'code';
  const scope = normalizeScope(pick('scope'));
  const codeChallenge = pick('code_challenge');
  const codeChallengeMethod = pick('code_challenge_method') || 'S256';
  const resource = pick('resource');

  const client = await loadAuthorizeClient(clientId, redirectUri);
  if (!client) {
    return (
      <ErrorCard
        title="Invalid authorization request"
        detail="The app or the redirect address is not registered with Janut. Start the connection again from your AI app."
      />
    );
  }
  if (responseType !== 'code' || !codeChallenge || codeChallengeMethod !== 'S256' || !isAllowedResource(resource)) {
    return (
      <ErrorCard
        title="Unsupported authorization request"
        detail="This app did not send a valid sign-in request. Janut needs PKCE (S256) and the code response type."
      />
    );
  }

  const session = await auth();
  if (!session?.user?.id) {
    const query = new URLSearchParams();
    for (const key of [
      'response_type', 'client_id', 'redirect_uri', 'scope', 'state',
      'code_challenge', 'code_challenge_method', 'resource',
    ]) {
      const value = pick(key);
      if (value) query.set(key, value);
    }
    return (
      <Card>
        <p className="ds-eyebrow mb-2">Connect an AI app</p>
        <h1 className="text-[19px] font-semibold leading-snug text-ink">
          Sign in to connect {client.name}
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          {client.name} asked to access your Janut flows. Sign in to choose what to allow.
        </p>
        <div className="mt-5">
          <OAuthSignInButtons returnTo={`/oauth/authorize?${query.toString()}`} />
        </div>
      </Card>
    );
  }

  const redirectHost = (() => {
    try {
      return new URL(redirectUri).host;
    } catch {
      return redirectUri;
    }
  })();

  return (
    <Card>
      <div className="flex items-center gap-2 text-accent">
        <ShieldCheck className="h-4 w-4" />
        <p className="ds-eyebrow text-accent">Authorize access</p>
      </div>
      <h1 className="mt-2 text-[19px] font-semibold leading-snug text-ink">
        Allow {client.name} to use your Janut flows?
      </h1>
      <p className="mt-2 text-[13px] leading-relaxed text-muted">
        Signed in as <strong className="text-ink">{session.user.email || session.user.name || 'your account'}</strong>.
        Only allow this if you started the connection from your AI app.
      </p>

      <dl className="mt-4 space-y-2 rounded-md border border-line bg-subtle p-3 text-[12px]">
        <div className="flex justify-between gap-3">
          <dt className="text-muted">App</dt>
          <dd className="text-right font-medium text-ink">{client.name}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted">Returns to</dt>
          <dd className="break-all text-right font-medium text-ink">{redirectHost}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted">Access</dt>
          <dd className="text-right font-medium text-ink">
            {scope === 'mcp' ? 'Read and change your saved flows' : scope}
          </dd>
        </div>
      </dl>

      <form action="/api/oauth/authorize" method="post" className="mt-5 space-y-2">
        <input type="hidden" name="response_type" value={responseType} />
        <input type="hidden" name="client_id" value={clientId} />
        <input type="hidden" name="redirect_uri" value={redirectUri} />
        <input type="hidden" name="scope" value={scope} />
        <input type="hidden" name="state" value={state} />
        <input type="hidden" name="code_challenge" value={codeChallenge} />
        <input type="hidden" name="code_challenge_method" value={codeChallengeMethod} />
        <input type="hidden" name="resource" value={resource} />
        <button type="submit" name="decision" value="allow" className="ds-btn ds-btn-primary w-full justify-center">
          Allow access
        </button>
        <button type="submit" name="decision" value="deny" className="ds-btn w-full justify-center">
          Deny
        </button>
      </form>
    </Card>
  );
}
