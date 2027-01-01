import { EmailLayout, emailStyles } from './email-layout';

interface PasswordResetEmailProps {
  name: string | null;
  code: string;
  resetUrl: string;
}

export function PasswordResetEmail({ name, code, resetUrl }: PasswordResetEmailProps) {
  return (
    <EmailLayout preview="Your Janut Simulator password reset code">
      <h1 style={emailStyles.heading}>Reset your password</h1>
      <p style={emailStyles.paragraph}>Hello{name ? ` ${name}` : ''},</p>
      <p style={emailStyles.paragraph}>
        Use this six-digit code to choose a new password. It expires in 15 minutes.
      </p>
      <p
        style={{
          backgroundColor: '#f4f6f8',
          borderRadius: 8,
          fontSize: 28,
          fontWeight: 700,
          letterSpacing: 8,
          margin: '24px 0',
          padding: '16px',
          textAlign: 'center',
        }}
      >
        {code}
      </p>
      <p style={emailStyles.paragraph}>
        Or use the link below to open the reset form with your code filled in.
      </p>
      <p style={{ margin: '24px 0' }}>
        <a
          href={resetUrl}
          style={{
            backgroundColor: '#2563eb',
            borderRadius: 8,
            color: '#ffffff',
            display: 'inline-block',
            fontSize: 15,
            fontWeight: 700,
            padding: '12px 20px',
            textDecoration: 'none',
          }}
        >
          Reset password
        </a>
      </p>
      <p style={{ ...emailStyles.paragraph, color: '#64748b', fontSize: 13 }}>
        If you didn’t request a reset, you can ignore this email.
      </p>
    </EmailLayout>
  );
}
