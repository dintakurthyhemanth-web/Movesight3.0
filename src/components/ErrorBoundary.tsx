import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('MoveSight ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="mx-auto max-w-xl px-6 py-16 text-center">
          <div className="rounded-2xl border border-[var(--ms-danger-border)] bg-[var(--ms-danger-bg)] p-8 text-[var(--ms-danger-ink)]">
            <AlertTriangle className="mx-auto mb-4 h-10 w-10" aria-hidden="true" />
            <h1 className="text-2xl font-bold">Something went wrong</h1>
            <p className="mt-3 text-sm leading-relaxed">
              MoveSight encountered an unexpected problem. Your data was not lost.
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="mt-6 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-6 py-3 text-sm font-semibold text-[var(--ms-accent-ink)]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reload MoveSight
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
