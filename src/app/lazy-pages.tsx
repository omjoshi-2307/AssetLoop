import { lazy } from 'react'
import { LandingPage } from '@/features/landing/LandingPage'
import { OverviewPage } from '@/features/dashboard/OverviewPage'
export { LandingPage, OverviewPage }

export const AssetsPage = lazy(() => import('@/features/assets/AssetsPage').then((module) => ({ default: module.AssetsPage })))
export const AssetManagementPage = lazy(() => import('@/features/assets/AssetManagementPage').then((module) => ({ default: module.AssetManagementPage })))
export const MarketplacePage = lazy(() => import('@/features/marketplace/MarketplacePage').then((module) => ({ default: module.MarketplacePage })))
export const SmartMatchPage = lazy(() => import('@/features/smartmatch/SmartMatchPage').then((module) => ({ default: module.SmartMatchPage })))
export const AnalyticsPage = lazy(() => import('@/features/analytics/AnalyticsPage').then((module) => ({ default: module.AnalyticsPage })))
export const SettingsPage = lazy(() => import('@/features/workspace/WorkspacePages').then((module) => ({ default: module.SettingsPage })))
export const RequestsPage = lazy(() => import('@/features/requests/RequestsPage').then((module) => ({ default: module.RequestsPage })))
export const BookingsPage = lazy(() => import('@/features/bookings/BookingsPage').then((module) => ({ default: module.BookingsPage })))

export function PageLoader() {
  return (
    <div role="status" aria-live="polite" className="surface-panel flex min-h-48 items-center justify-center p-8 text-sm text-muted-foreground">
      <h1 className="sr-only">Loading workspace</h1>
      Loading workspace…
    </div>
  )
}
