import { Component, type ErrorInfo, type ReactNode } from 'react'
import { captureException } from '@/core/observability/sentry'

interface Props {
  fallback: ReactNode
  children: ReactNode
}

/** App-level error boundary; reports to Sentry when it is configured. */
export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    captureException(Object.assign(error, { componentStack: info.componentStack }))
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
