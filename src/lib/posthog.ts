import posthog from 'posthog-js';

const posthogToken = import.meta.env.VITE_POSTHOG_PROJECT_TOKEN as string | undefined;
const posthogHost = import.meta.env.VITE_POSTHOG_HOST as string | undefined;

export const isPostHogConfigured = Boolean(posthogToken && posthogHost);

if (isPostHogConfigured) {
  posthog.init(posthogToken as string, {
    api_host: posthogHost,
    defaults: '2026-01-30',
    // Global handler: captures uncaught errors and unhandled promise rejections as $exception events
    capture_exceptions: true,
    // Structured logs via posthog.logger (console autocapture stays off: only lines added through lib/logger are exported)
    logs: {
      serviceName: 'janut-simulator-web',
      environment: import.meta.env.MODE,
    },
  });
} else if (import.meta.env.DEV) {
  const missing = [
    !posthogToken && 'VITE_POSTHOG_PROJECT_TOKEN',
    !posthogHost && 'VITE_POSTHOG_HOST',
  ].filter(Boolean);
  for (const name of missing) {
    console.error(
      `${name} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${name} is configured`
    );
  }
}

export default posthog;
