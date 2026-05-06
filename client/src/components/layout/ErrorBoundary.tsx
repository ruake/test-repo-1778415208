import { Component, ErrorInfo, ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo)
  }

  reset = () => {
    this.setState({ hasError: false, error: null })
  }

  render() {
    if (this.state.hasError) {
      const isDev = (import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV ?? false
      return (
        <div
          role="alert"
          aria-live="assertive"
          style={{
            background: 'var(--bg-elevated)',
            border: '1px solid var(--error)',
            borderRadius: 12,
            padding: 32,
            textAlign: 'center',
            maxWidth: 480,
            margin: '40px auto',
          }}
        >
          <h2 style={{ color: 'var(--error)', fontSize: 18, fontWeight: 600, marginBottom: 8 }}>
            Something went wrong
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 20 }}>
            {isDev && this.state.error
              ? this.state.error.message
              : 'An unexpected error occurred. Please try again.'}
          </p>
          <button
            onClick={this.reset}
            aria-label="Try again"
            style={{
              background: 'var(--brand)',
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              padding: '10px 24px',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
              touchAction: 'manipulation',
            }}
          >
            Try Again
          </button>
        </div>
      )
    }

    return this.props.children
  }
}
