import { lazy } from 'react'

export const LandingPage = lazy(() => import('@/features/landing/LandingPage').then((module) => ({ default: module.LandingPage })))
export const OverviewPage = lazy(() => import('@/features/dashboard/OverviewPage').then((module) => ({ default: module.OverviewPage })))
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
      Loading workspace…
    </div>
  )
}
