/**
 * Browser-only store for API secrets used by HTTP request nodes.
 *
 * A scene only holds a credential reference (a name). The secret itself lives
 * in sessionStorage, so it never enters the scene JSON, localStorage, a share
 * link, the database, or execution logs.
 */

const STORAGE_PREFIX = 'janut.http_credential.';

function sessionStore(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return null;
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function isCredentialRefName(ref: string): boolean {
  return /^[A-Za-z0-9_.-]{1,64}$/.test(ref.trim());
}

export function setHttpCredential(ref: string, secret: string): void {
  const store = sessionStore();
  const key = ref.trim();
  if (!store || !isCredentialRefName(key)) return;
  if (!secret) {
    store.removeItem(STORAGE_PREFIX + key);
    return;
  }
  store.setItem(STORAGE_PREFIX + key, secret);
}

export function getHttpCredential(ref: string): string | null {
  const store = sessionStore();
  const key = (ref || '').trim();
  if (!store || !isCredentialRefName(key)) return null;
  return store.getItem(STORAGE_PREFIX + key);
}

export function hasHttpCredential(ref: string): boolean {
  return getHttpCredential(ref) !== null;
}

export function deleteHttpCredential(ref: string): void {
  const store = sessionStore();
  const key = (ref || '').trim();
  if (!store || !isCredentialRefName(key)) return;
  store.removeItem(STORAGE_PREFIX + key);
}

export function listHttpCredentialRefs(): string[] {
  const store = sessionStore();
  if (!store) return [];
  const refs: string[] = [];
  for (let i = 0; i < store.length; i++) {
    const key = store.key(i);
    if (key && key.startsWith(STORAGE_PREFIX)) refs.push(key.slice(STORAGE_PREFIX.length));
  }
  return refs.sort();
}
