import { EmailLayout, emailStyles } from './email-layout';

interface WelcomeEmailProps {
  name: string | null;
}

export function WelcomeEmail({ name }: WelcomeEmailProps) {
  return (
    <EmailLayout preview="Welcome to Janut Simulator">
      <h1 style={emailStyles.heading}>Welcome{name ? `, ${name}` : ''}!</h1>
      <p style={emailStyles.paragraph}>Your Janut Simulator account is ready.</p>
      <p style={emailStyles.paragraph}>
        We’re glad you’re here. Sign in to create, simulate, and share workflows.
      </p>
    </EmailLayout>
  );
}
