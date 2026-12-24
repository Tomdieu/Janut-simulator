import posthog, { isPostHogConfigured } from './posthog';

type LogAttributes = Record<string, string | number | boolean>;

// Dedicated PostHog logger. Only lines written through `appLogger` are exported to PostHog Logs;
// the app's console output and other logging are untouched. Never pass secrets, request bodies or
// user data (emails, names, titles) as attributes.
function safeLog(level: 'info' | 'warn' | 'error', message: string, attributes?: LogAttributes) {
  if (!isPostHogConfigured) return;
  try {
    posthog.logger[level](message, attributes);
  } catch {
    // Logging must never affect the app's own work.
  }
}

export const appLogger = {
  info: (message: string, attributes?: LogAttributes) => safeLog('info', message, attributes),
  warn: (message: string, attributes?: LogAttributes) => safeLog('warn', message, attributes),
  error: (message: string, attributes?: LogAttributes) => safeLog('error', message, attributes),
};
