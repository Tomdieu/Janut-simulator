'use client';

import React from 'react';
import posthog, { isPostHogConfigured } from '../lib/posthog';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Unhandled render error:', error, info);
    if (isPostHogConfigured) {
      posthog.captureException(error, { context: 'react_render', component_stack: info.componentStack });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-panel text-ink p-6">
          <div className="max-w-md text-center">
            <h1 className="text-[20px] font-semibold mb-2">Something went wrong</h1>
            <p className="text-[13.5px] text-muted">
              The error was reported. Reload the page to try again.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 ds-btn ds-btn-primary"
            >
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
