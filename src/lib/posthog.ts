import posthog from 'posthog-js';

const posthogToken = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const posthogHost = process.env.NEXT_PUBLIC_POSTHOG_HOST;

export const isPostHogConfigured = Boolean(posthogToken && posthogHost);

if (typeof window !== 'undefined' && isPostHogConfigured) {
  posthog.init(posthogToken as string, {
    api_host: posthogHost,
    defaults: '2026-01-30',
    save_campaign_params: true,
    // Global handler: captures uncaught errors and unhandled promise rejections as $exception events
    capture_exceptions: true,
    // Structured logs via posthog.logger (console autocapture stays off: only lines added through lib/logger are exported)
    logs: {
      serviceName: 'janut-simulator-web',
      environment: process.env.NODE_ENV,
    },
  });
} else if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  const missing = [
    !posthogToken && 'NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN',
    !posthogHost && 'NEXT_PUBLIC_POSTHOG_HOST',
  ].filter(Boolean);
  console.warn(
    `PostHog is not configured (${missing.join(', ')} missing). Analytics events will be skipped until configured.`
  );
}

export default posthog;
