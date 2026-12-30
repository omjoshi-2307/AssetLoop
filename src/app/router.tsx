import { lazy, Suspense, type ReactNode } from 'react'
import { HelpCircle } from 'lucide-react'
import { createBrowserRouter } from 'react-router-dom'
import { RootLayout } from '@/components/layout/RootLayout'
import { RoutePlaceholder } from '@/components/layout/RoutePlaceholder'
import { RouteErrorBoundary } from '@/components/layout/RouteErrorBoundary'
import { APP_ROUTES } from '@/config/navigation'

const LandingPage = lazy(() => import('@/features/landing/LandingPage').then((module) => ({ default: module.LandingPage })))
const OverviewPage = lazy(() => import('@/features/dashboard/OverviewPage').then((module) => ({ default: module.OverviewPage })))
const AssetsPage = lazy(() => import('@/features/assets/AssetsPage').then((module) => ({ default: module.AssetsPage })))
const AssetManagementPage = lazy(() => import('@/features/assets/AssetManagementPage').then((module) => ({ default: module.AssetManagementPage })))
const MarketplacePage = lazy(() => import('@/features/marketplace/MarketplacePage').then((module) => ({ default: module.MarketplacePage })))
const SmartMatchPage = lazy(() => import('@/features/smartmatch/SmartMatchPage').then((module) => ({ default: module.SmartMatchPage })))
const AnalyticsPage = lazy(() => import('@/features/analytics/AnalyticsPage').then((module) => ({ default: module.AnalyticsPage })))
const SettingsPage = lazy(() => import('@/features/workspace/WorkspacePages').then((module) => ({ default: module.SettingsPage })))
const RequestsPage = lazy(() => import('@/features/requests/RequestsPage').then((module) => ({ default: module.RequestsPage })))
const BookingsPage = lazy(() => import('@/features/bookings/BookingsPage').then((module) => ({ default: module.BookingsPage })))

function PageLoader() {
  return (
    <div role="status" aria-live="polite" className="surface-panel flex min-h-48 items-center justify-center p-8 text-sm text-muted-foreground">
      Loading workspace…
    </div>
  )
}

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
