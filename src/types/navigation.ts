import type { LucideIcon } from 'lucide-react'

export type NavigationGroup = 'operations' | 'intelligence' | 'workspace'

export interface AppRouteDefinition {
  readonly id: string
  readonly label: string
  readonly path: string
  readonly description: string
  readonly module: string
  readonly group: NavigationGroup
  readonly icon: LucideIcon
  readonly badge?: string
}

export interface RootOutletContext {
  readonly searchQuery: string
  readonly setSearchQuery: (query: string) => void
}
