import assert from 'node:assert/strict';
import { test } from 'node:test';
import { render, toPlainText } from '@react-email/render';
import { PasswordResetEmail } from '../src/emails/password-reset-email';
import { WelcomeEmail } from '../src/emails/welcome-email';

test('welcome email renders escaped recipient text and a plain-text alternative', async () => {
  const html = await render(<WelcomeEmail name="<Alex>" />);
  const text = toPlainText(html);

  assert.match(html, /&lt;Alex&gt;/);
  assert.match(html, /favicon-192x192\.png/);
  assert.match(html, /Visit Janut Simulator/);
  assert.match(text, /WELCOME, <ALEX>!/);
});

test('password reset email includes the code and reset link', async () => {
  const html = await render(
    <PasswordResetEmail
      name="Alex"
      code="001234"
      resetUrl="https://example.com/reset-password?code=001234"
    />,
  );
  const text = toPlainText(html);

  assert.match(html, /001234/);
  assert.match(html, /https:\/\/example\.com\/reset-password\?code=001234/);
  assert.match(text, /expires in 15 minutes/i);
});
