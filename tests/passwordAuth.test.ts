import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  hashPassword,
  passwordResetSchema,
  registrationSchema,
  verifyPassword,
} from '../src/lib/passwordAuth';

test('password hashes verify without storing the original password', async () => {
  const password = 'correct horse battery staple';
  const hash = await hashPassword(password);

  assert.notEqual(hash, password);
  assert.equal(await verifyPassword(password, hash), true);
  assert.equal(await verifyPassword('wrong password', hash), false);
});

test('registration normalizes email and enforces password length', () => {
  const valid = registrationSchema.safeParse({
    email: '  Test@Example.com ',
    password: 'long-enough-password',
  });
  const invalid = registrationSchema.safeParse({
    email: 'test@example.com',
    password: 'short',
  });

  assert.equal(valid.success, true);
  if (valid.success) assert.equal(valid.data.email, 'test@example.com');
  assert.equal(invalid.success, false);
});

test('password reset requires a six-digit code and a valid new password', () => {
  const valid = passwordResetSchema.safeParse({
    email: '  Test@Example.com ',
    code: '001234',
    password: 'long-enough-password',
  });
  const invalidCode = passwordResetSchema.safeParse({
    email: 'test@example.com',
    code: '12345',
    password: 'long-enough-password',
  });

  assert.equal(valid.success, true);
  if (valid.success) assert.equal(valid.data.email, 'test@example.com');
  assert.equal(invalidCode.success, false);
});

test('malformed or missing password hashes never authenticate', async () => {
  assert.equal(await verifyPassword('some password', null), false);
  assert.equal(await verifyPassword('some password', 'invalid'), false);
});
