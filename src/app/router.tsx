import { Suspense, type ReactNode } from 'react'
import { HelpCircle } from 'lucide-react'
import { createBrowserRouter } from 'react-router-dom'
import { RootLayout } from '@/components/layout/RootLayout'
import { RoutePlaceholder } from '@/components/layout/RoutePlaceholder'
import { RouteErrorBoundary } from '@/components/layout/RouteErrorBoundary'
import { APP_ROUTES } from '@/config/navigation'
import {
  AnalyticsPage,
  AssetManagementPage,
  AssetsPage,
  BookingsPage,
  LandingPage,
  MarketplacePage,
  OverviewPage,
  PageLoader,
  RequestsPage,
  SettingsPage,
  SmartMatchPage,
} from '@/app/lazy-pages'

function withSuspense(element: ReactNode) {
  return <Suspense fallback={<PageLoader />}>{element}</Suspense>
}

/**
 * Public landing experience and feature-split workspace routes.
 * Route modules load on demand to keep the initial application bundle smaller.
 */
const workspacePages = {
  marketplace: withSuspense(<MarketplacePage />),
  assets: withSuspense(<AssetsPage />),
  'manage-assets': withSuspense(<AssetManagementPage />),
  bookings: withSuspense(<BookingsPage />),
  requests: withSuspense(<RequestsPage />),
  smartmatch: withSuspense(<SmartMatchPage />),
  analytics: withSuspense(<AnalyticsPage />),
  settings: withSuspense(<SettingsPage />),
} as const

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RouteErrorBoundary>{withSuspense(<LandingPage />)}</RouteErrorBoundary>,
  },
  {
    path: '/app',
    element: <RootLayout />,
    children: [
      ...APP_ROUTES.map((route) =>
        route.path === '/app'
          ? {
              index: true,
              element: withSuspense(<OverviewPage />),
            }
          : {
              path: route.path.slice('/app/'.length),
              element: workspacePages[route.id as keyof typeof workspacePages],
            },
      ),
      {
        path: '*',
        element: (
          <RoutePlaceholder
            route={{
              id: 'not-found',
              label: 'Page Not Found',
              path: '*',
              description: 'The requested route is not defined in the AssetLoop workspace.',
              module: 'app/router',
              group: 'workspace',
              icon: HelpCircle,
            }}
            isNotFound
          />
        ),
      },
    ],
  },
])
