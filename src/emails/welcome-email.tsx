import { EmailLayout, emailStyles } from './email-layout';

const siteUrl = (process.env.SITE_URL?.trim() || 'https://janut.vercel.app').replace(/\/+$/, '');

interface WelcomeEmailProps {
  name: string | null;
}

export function WelcomeEmail({ name }: WelcomeEmailProps) {
  return (
    <EmailLayout preview="Welcome to Janut Simulator">
      <p style={emailStyles.label}>Your workspace is ready</p>
      <h1 style={emailStyles.heading}>Welcome{name ? `, ${name}` : ''}!</h1>
      <p style={emailStyles.paragraph}>
        Your Janut Simulator account is ready. Turn your process ideas into workflows you can
        explore, test, and share.
      </p>
      <p style={emailStyles.paragraph}>
        Build a flow, run it step by step, and see how each decision changes the outcome.
      </p>
      <p style={{ margin: '28px 0 0' }}>
        <a href={siteUrl} style={emailStyles.button}>
          Open Janut Simulator
        </a>
      </p>
    </EmailLayout>
  );
}
