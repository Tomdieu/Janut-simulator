import {
  createHmac,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from 'node:crypto';
import { z } from 'zod';

const KEY_LENGTH = 64;
const SALT_LENGTH = 16;
const DUMMY_SALT = Buffer.alloc(SALT_LENGTH);

const emailSchema = z
  .string()
  .trim()
  .max(254)
  .email()
  .transform((email) => email.toLowerCase());

export const credentialsSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});

export const registrationSchema = credentialsSchema.extend({
  password: z.string().min(8).max(128),
});

export const passwordResetRequestSchema = z.object({
  email: emailSchema,
});

export const passwordResetSchema = z.object({
  email: emailSchema,
  code: z.string().regex(/^\d{6}$/),
  password: z.string().min(8).max(128),
});

export function hashPasswordResetCode(userId: string, code: string): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error('AUTH_SECRET is required to hash password reset codes.');
  return createHmac('sha256', secret).update(`${userId}:${code}`).digest('hex');
}

function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, KEY_LENGTH, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_LENGTH);
  const key = await deriveKey(password, salt);
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`;
}

export async function verifyPassword(
  password: string,
  encodedHash: string | null | undefined,
): Promise<boolean> {
  const [, saltHex, keyHex] = encodedHash?.split('$') ?? [];
  const validHash =
    !!saltHex &&
    !!keyHex &&
    /^[a-f0-9]{32}$/i.test(saltHex) &&
    /^[a-f0-9]{128}$/i.test(keyHex);
  const salt = validHash ? Buffer.from(saltHex, 'hex') : DUMMY_SALT;
  const expectedKey = validHash ? Buffer.from(keyHex, 'hex') : Buffer.alloc(KEY_LENGTH);
  const actualKey = await deriveKey(password, salt);

  return validHash && timingSafeEqual(actualKey, expectedKey);
}
