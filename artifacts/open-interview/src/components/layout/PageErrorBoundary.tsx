import { Component, type ReactNode } from "react";

interface PageErrorBoundaryProps {
  children: ReactNode;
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

  handleTryAgain = () => {
    this.setState({ hasError: false, error: null });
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
            An error occurred while loading this page. Please try again.
          </p>
          {this.state.error && (
            <p className="text-sm text-red-500 mt-2 max-w-[400px] text-center">
              {this.state.error.message}
            </p>
          )}
          <button
            onClick={this.handleTryAgain}
            className="px-6 py-2 rounded-lg bg-[var(--color-brand)] text-white border-none cursor-pointer font-semibold hover:opacity-90 transition-opacity"
          >
            Try again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
