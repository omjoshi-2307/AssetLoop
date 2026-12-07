import { ArrowRight, Info, Sparkles } from 'lucide-react'
import { Link, useOutletContext } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button'
import { AssetUtilizationChart } from '@/features/dashboard/components/AssetUtilizationChart'
import { KpiSummaryGrid } from '@/features/dashboard/components/KpiSummaryGrid'
import { RecentActivityFeed } from '@/features/dashboard/components/RecentActivityFeed'
import { RecentAssetListings } from '@/features/dashboard/components/RecentAssetListings'
import {
  DEMO_CATEGORY_UTILIZATION,
  DEMO_OVERVIEW_KPIS,
  DEMO_RECENT_ACTIVITY,
  DEMO_RECENT_LISTINGS,
  DEMO_UTILIZATION_SERIES,
} from '@/features/dashboard/data/overviewDemoData'
import type { RootOutletContext } from '@/types/navigation'

/**
 * Primary AssetLoop Overview dashboard displaying demo fleet KPIs, utilization charts, activity, and recent listings.
 */
export function OverviewPage() {
  const { searchQuery, setSearchQuery } = useOutletContext<RootOutletContext>()

  return (
    <div className="space-y-6">
      {/* Demo Dataset Banner & Quick Navigation */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 sm:flex-row sm:items-center sm:px-5">
        <div className="flex items-start gap-2.5 sm:items-center">
          <Info
            className="mt-0.5 size-4 shrink-0 text-primary sm:mt-0"
            aria-hidden="true"
          />
          <p className="text-xs text-muted-foreground sm:text-sm">
            <span className="font-semibold text-foreground">
              Demo Workspace View:
            </span>{' '}
            Metrics and listings shown below use realistic frontend sample data
            for Meridian Industrial Group.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Link
            to="/app/smartmatch"
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            <Sparkles className="size-3.5 text-teal" aria-hidden="true" />
            SmartMatch (4)
          </Link>
          <Link
            to="/app/marketplace"
            className={buttonVariants({ variant: 'default', size: 'sm' })}
          >
            Explore Marketplace
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* KPI Metrics Row */}
      <KpiSummaryGrid items={DEMO_OVERVIEW_KPIS} />

      {/* Utilization Visualization + Recent Activity */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <AssetUtilizationChart
            seriesByRange={DEMO_UTILIZATION_SERIES}
            categories={DEMO_CATEGORY_UTILIZATION}
          />
        </div>
        <div className="xl:col-span-5">
          <RecentActivityFeed
            items={DEMO_RECENT_ACTIVITY}
            searchQuery={searchQuery}
          />
        </div>
      </div>

      {/* Recent Asset Listings */}
      <RecentAssetListings
        listings={DEMO_RECENT_LISTINGS}
        searchQuery={searchQuery}
        onClearSearch={() => setSearchQuery('')}
      />
    </div>
  )
}
