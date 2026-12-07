import { HelpCircle } from 'lucide-react'
import { createBrowserRouter } from 'react-router-dom'
import { RootLayout } from '@/components/layout/RootLayout'
import { RoutePlaceholder } from '@/components/layout/RoutePlaceholder'
import { APP_ROUTES } from '@/config/navigation'
import { OverviewPage } from '@/features/dashboard/OverviewPage'

/**
 * Central application router configuration.
 */
export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      ...APP_ROUTES.map((route) =>
        route.path === '/'
          ? {
              index: true,
              element: <OverviewPage />,
            }
          : {
              path: route.path.slice(1),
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
                'The requested route is not defined in the AssetLoop router.',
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
