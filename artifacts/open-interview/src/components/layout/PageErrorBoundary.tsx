import { Component, type ReactNode } from "react";

interface PageErrorBoundaryProps {
  children: ReactNode;
  resetKey?: string;
}

interface PageErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class PageErrorBoundary extends Component<PageErrorBoundaryProps, PageErrorBoundaryState> {
  state: PageErrorBoundaryState = {
    hasError: false,
    error: null,
  };

  static getDerivedStateFromError(error: Error): PageErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("PageErrorBoundary caught error:", error, errorInfo);
  }

  componentDidUpdate(prevProps: PageErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, error: null });
    }
  }

  handleTryAgain = () => {
    this.setState({ hasError: false, error: null });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="min-h-[400px] flex items-center justify-center flex-col gap-4 p-6"
          style={{
            background: "var(--color-bg-base)",
            color: "var(--color-text-primary)",
          }}
        >
          <h2 className="text-2xl font-bold">Something went wrong</h2>
          <p className="text-[var(--color-text-secondary)] max-w-[400px] text-center">
            An unexpected error occurred while loading this page. You can try again or reload the page.
          </p>
          <div className="flex gap-3">
            <button
              onClick={this.handleTryAgain}
              className="px-6 py-2 rounded-lg bg-[var(--color-brand)] text-white border-none cursor-pointer font-semibold hover:opacity-90 transition-opacity"
            >
              Try again
            </button>
            <button
              onClick={this.handleReload}
              className="px-6 py-2 rounded-lg bg-transparent text-[var(--color-text-secondary)] border border-[var(--border)] cursor-pointer font-semibold hover:opacity-90 transition-opacity"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
