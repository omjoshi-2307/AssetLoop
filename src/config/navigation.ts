import {
  BarChart3,
  Boxes,
  CalendarClock,
  Inbox,
  LayoutDashboard,
  KeyRound,
  Settings,
  Sparkles,
  Store,
} from 'lucide-react'
import type { AppRouteDefinition, NavigationGroup } from '@/types/navigation'

/**
 * Central navigation and route metadata for AssetLoop.
 */
export const APP_ROUTES: readonly AppRouteDefinition[] = [
  {
    id: 'overview',
    label: 'Overview',
    path: '/app',
    description: 'Fleet utilization, idle capacity recovery, and workflow activity.',
    module: 'features/dashboard',
    group: 'operations',
    icon: LayoutDashboard,
  },
  {
    id: 'marketplace',
    label: 'Marketplace',
    path: '/app/marketplace',
    description: 'Browse verified B2B equipment listings across RENT, SELL, and REUSE.',
    module: 'features/marketplace',
    group: 'operations',
    icon: Store,
  },
  {
    id: 'assets',
    label: 'Published Assets',
    path: '/app/assets',
    description: 'Manage owned inventory, availability windows, and listing visibility.',
    module: 'features/assets',
    group: 'operations',
    icon: Boxes,
  },
  {
    id: 'manage-assets',
    label: 'Manage listing',
    path: '/app/manage-assets',
    description: 'Edit listing details, control visibility, rotate owner access and inspect history.',
    module: 'features/assets',
    group: 'operations',
    icon: KeyRound,
  },
  {
    id: 'bookings',
    label: 'Bookings',
    path: '/app/bookings',
    description: 'Track active rental reservations, handovers, and return schedules.',
    module: 'features/bookings',
    group: 'operations',
    icon: CalendarClock,
  },
  {
    id: 'requests',
    label: 'Requests',
    path: '/app/requests',
    description: 'Review inbound and outbound requests across RENT, SELL, and REUSE.',
    module: 'features/requests',
    group: 'operations',
    icon: Inbox,
  },
  {
    id: 'smartmatch',
    label: 'SmartMatch',
    path: '/app/smartmatch',
    description: 'Automated matching between idle supply and operational demand.',
    module: 'features/matching',
    group: 'intelligence',
    icon: Sparkles,
  },
  {
    id: 'analytics',
    label: 'Analytics',
    path: '/app/analytics',
    description: 'Utilization efficiency, capital recovery, and circular reuse impact.',
    module: 'features/analytics',
    group: 'intelligence',
    icon: BarChart3,
  },
  {
    id: 'settings',
    label: 'Settings',
    path: '/app/settings',
    description: 'Workspace preferences, member roles, and platform defaults.',
    module: 'app/settings',
    group: 'workspace',
    icon: Settings,
  },
] as const

export const NAVIGATION_GROUP_LABELS: Record<NavigationGroup, string> = {
  operations: 'Operations',
  intelligence: 'Intelligence',
  workspace: 'Workspace',
}

export function findRouteByPath(pathname: string): AppRouteDefinition | undefined {
  return APP_ROUTES.find((route) =>
    route.path === '/app' ? pathname === '/app' : pathname.startsWith(route.path),
  )
}
