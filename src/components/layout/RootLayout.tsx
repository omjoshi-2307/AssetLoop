import { Outlet, useLocation } from 'react-router-dom'
import { AppHeader } from '@/components/layout/AppHeader'
import { AppFooter } from '@/components/layout/AppFooter'
import { RouteErrorBoundary } from '@/components/layout/RouteErrorBoundary'

/**
 * Shared editorial workspace frame.
 * Route-keyed content gives page changes a restrained entrance without changing routing.
 */
export function RootLayout() {
  const location = useLocation()

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <AppHeader />
      <main
        key={location.pathname}
        id="main-content"
        className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12 xl:px-10"
      >
        <div className="page-enter">
          <RouteErrorBoundary>
            <Outlet />
          </RouteErrorBoundary>
        </div>
      </main>
      <AppFooter />
    </div>
  )
}
