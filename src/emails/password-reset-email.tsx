import { EmailLayout, emailStyles } from './email-layout';

interface PasswordResetEmailProps {
  name: string | null;
  code: string;
  resetUrl: string;
}

export function PasswordResetEmail({ name, code, resetUrl }: PasswordResetEmailProps) {
  return (
    <EmailLayout preview="Your Janut Simulator password reset code">
      <p style={emailStyles.label}>Account security</p>
      <h1 style={emailStyles.heading}>Reset your password</h1>
      <p style={emailStyles.paragraph}>Hello{name ? ` ${name}` : ''},</p>
      <p style={emailStyles.paragraph}>
        Use the verification code below to choose a new password. For your security, it expires in
        15 minutes.
      </p>
      <p
        style={{
          backgroundColor: '#f4f4f5',
          border: '1px solid #e4e4e7',
          borderRadius: '8px',
          color: '#18181b',
          fontFamily: 'Arial, Helvetica, sans-serif',
          fontSize: '30px',
          fontWeight: 700,
          letterSpacing: '10px',
          lineHeight: '40px',
          margin: '24px 0',
          padding: '18px 16px 18px 26px',
          textAlign: 'center',
        }}
      >
        {code}
      </p>
      <p style={emailStyles.paragraph}>
        You can also use the button below to open the reset form with your code filled in.
      </p>
      <p style={{ margin: '24px 0' }}>
        <a href={resetUrl} style={emailStyles.button}>
          Reset password
        </a>
      </p>
      <p
        style={{
          backgroundColor: '#fafafa',
          borderLeft: '3px solid #d4d4d8',
          color: '#71717a',
          fontSize: '13px',
          lineHeight: '21px',
          margin: '28px 0 0',
          padding: '12px 16px',
        }}
      >
        If you didn’t request a password reset, you can safely ignore this email. Your password
        won’t change unless you complete the reset.
      </p>
    </EmailLayout>
  );
}
