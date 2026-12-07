export type AssetWorkflow = 'RENT' | 'SELL' | 'REUSE'

export type AssetStatus = 'Available' | 'Rented' | 'Pending' | 'Maintenance'

export type KpiAccent = 'primary' | 'success' | 'teal' | 'warning'

export type UtilizationRange = '7d' | '30d' | '90d'

export interface OverviewKpi {
  readonly id: 'total-assets' | 'available-assets' | 'active-rentals' | 'pending-requests'
  readonly label: string
  readonly value: string
  readonly subtext: string
  readonly trend: string
  readonly accent: KpiAccent
  readonly targetPath: string
  readonly actionLabel: string
}

export interface UtilizationPoint {
  readonly label: string
  readonly activePct: number
  readonly reusePct: number
  readonly idlePct: number
  readonly activeUnits: number
  readonly recoveredDisplay: string
}

export interface CategoryUtilization {
  readonly category: string
  readonly utilizationPct: number
  readonly activeUnits: number
  readonly totalUnits: number
  readonly primaryWorkflow: AssetWorkflow
}

export interface RecentActivityItem {
  readonly id: string
  readonly title: string
  readonly detail: string
  readonly actor: string
  readonly sku: string
  readonly workflow: AssetWorkflow
  readonly timestamp: string
  readonly statusTone: 'primary' | 'teal' | 'success' | 'warning'
  readonly statusLabel: string
}

export interface RecentAssetListing {
  readonly id: string
  readonly sku: string
  readonly name: string
  readonly category: string
  readonly workflow: AssetWorkflow
  readonly status: AssetStatus
  readonly location: string
  readonly termsDisplay: string
  readonly utilizationPct: number
  readonly condition: string
  readonly ownerUnit: string
  readonly updatedAt: string
}
