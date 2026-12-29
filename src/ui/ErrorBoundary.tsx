import { Component, type ReactNode } from 'react';
import { Button } from './controls.tsx';

/** The last resort, for example when part of the app could not be downloaded. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="mx-auto max-w-md p-6">
        <h1 className="text-2xl">Something went wrong</h1>
        <p className="my-3">Your progress is safe. Check your connection if this is your first visit, then try again.</p>
        <Button
          onClick={() => {
            location.hash = '#/';
            location.reload();
          }}
        >
          Reload
        </Button>
      </main>
    );
  }
}
