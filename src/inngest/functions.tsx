import { PasswordResetEmail } from '@/emails/password-reset-email';
import { WelcomeEmail } from '@/emails/welcome-email';
import { sendEmail } from '@/lib/email';
import { inngest } from './inngest';

export const sendMailToUserAfterSignUp = inngest.createFunction(
  { id: 'send-welcome-email', triggers: [{ event: 'app/user.signed_up' }] },
  async ({ event }) => {
    const { email, name } = event.data;
    await sendEmail({
      to: email,
      subject: 'Welcome to Janut Simulator',
      react: <WelcomeEmail name={name} />,
    });
  },
);

export const sendPasswordResetCode = inngest.createFunction(
  {
    id: 'send-password-reset-code',
    triggers: [{ event: 'app/user.password_reset_requested' }],
  },
  async ({ event }) => {
    const { email, name, code } = event.data;
    const resetUrl = new URL('/reset-password', process.env.SITE_URL ?? 'http://localhost:3000');
    resetUrl.searchParams.set('email', email);
    resetUrl.searchParams.set('code', code);

    await sendEmail({
      to: email,
      subject: 'Your Janut Simulator password reset code',
      react: <PasswordResetEmail name={name} code={code} resetUrl={resetUrl.toString()} />,
    });
  },
);
