import { HelpCircle } from 'lucide-react'
import { createBrowserRouter } from 'react-router-dom'
import { RootLayout } from '@/components/layout/RootLayout'
import { RoutePlaceholder } from '@/components/layout/RoutePlaceholder'
import { APP_ROUTES } from '@/config/navigation'
import { LandingPage } from '@/features/landing/LandingPage'
import { OverviewPage } from '@/features/dashboard/OverviewPage'

/**
 * Public landing experience and authenticated-workspace shell.
 * Authentication is intentionally deferred; /app is currently a frontend preview.
 */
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
              element: <RoutePlaceholder route={route} />,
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
              description:
                'The requested route is not defined in the AssetLoop workspace.',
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
