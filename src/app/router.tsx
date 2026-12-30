import { HelpCircle } from 'lucide-react'
import { createBrowserRouter } from 'react-router-dom'
import { RootLayout } from '@/components/layout/RootLayout'
import { RoutePlaceholder } from '@/components/layout/RoutePlaceholder'
import { APP_ROUTES } from '@/config/navigation'
import { LandingPage } from '@/features/landing/LandingPage'
import { OverviewPage } from '@/features/dashboard/OverviewPage'
import { AssetsPage } from '@/features/assets/AssetsPage'
import { AssetManagementPage } from '@/features/assets/AssetManagementPage'
import { MarketplacePage } from '@/features/marketplace/MarketplacePage'
import { SmartMatchPage } from '@/features/smartmatch/SmartMatchPage'
import { AnalyticsPage } from '@/features/analytics/AnalyticsPage'
import { SettingsPage } from '@/features/workspace/WorkspacePages'
import { RequestsPage } from '@/features/requests/RequestsPage'
import { BookingsPage } from '@/features/bookings/BookingsPage'

/**
 * Public landing experience and functional browser-local workspace.
 * Operational records currently remain in the active browser.
 */
const workspacePages = {
  marketplace: <MarketplacePage />,
  assets: <AssetsPage />,
  'manage-assets': <AssetManagementPage />,
  bookings: <BookingsPage />,
  requests: <RequestsPage />,
  smartmatch: <SmartMatchPage />,
  analytics: <AnalyticsPage />,
  settings: <SettingsPage />,
} as const

export const router = createBrowserRouter([
  {
    path: '/',
    element: <LandingPage />,
  },
  {
    path: '/app',
    element: <RootLayout />,
    children: [
      ...APP_ROUTES.map((route) =>
        route.path === '/app'
          ? {
              index: true,
              element: <OverviewPage />,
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
