import { createHash } from 'crypto';

// Generate a hash of the PAT secret + token for storage
export function hashToken(secret: string, token: string): string {
  return createHash('sha256').update(secret + token).digest('hex');
}

// Verify a token by comparing its hash
// storedHash is the hash stored in the database for this token
export async function verifyToken(
  secret: string,
  token: string,
  storedHash: string
): Promise<{ valid: boolean; ownerId: string | null }> {
  const hash = hashToken(secret, token);
  if (hash === storedHash) {
    // Derive ownerId from the token hash pattern
    // In production, this would query a database of valid tokens
    return { valid: true, ownerId: `user-${hash.slice(0, 8)}` };
  }
  return { valid: false, ownerId: null };
}
