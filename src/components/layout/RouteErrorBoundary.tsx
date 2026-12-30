import { Component, type ReactNode } from 'react'

interface RouteErrorBoundaryProps {
  children: ReactNode
}

interface RouteErrorBoundaryState {
  hasError: boolean
}

export class RouteErrorBoundary extends Component<RouteErrorBoundaryProps, RouteErrorBoundaryState> {
  state: RouteErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): RouteErrorBoundaryState {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return (
        <section role="alert" className="surface-panel mx-auto flex min-h-64 max-w-2xl flex-col items-start justify-center gap-3 p-6 sm:p-8">
          <p className="editorial-eyebrow">Application recovery</p>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">This page could not be displayed</h1>
          <p className="text-sm leading-6 text-muted-foreground">A page-level error interrupted this view. Reload the page to retry; your server-side records are not changed by this error.</p>
          <button
            type="button"
            className="inline-flex min-h-10 items-center justify-center rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
            onClick={() => window.location.reload()}
          >
            Reload page
          </button>
        </section>
      )
    }

    return this.props.children
  }
}
