import { ArrowRight, Boxes, Info, Sparkles } from 'lucide-react'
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

/** AssetLoop workspace overview with concise metrics and operational shortcuts. */
export function OverviewPage() {
  const { searchQuery, setSearchQuery } = useOutletContext<RootOutletContext>()

  return (
    <div className="space-y-7">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2b2b2b]">
            Workspace / Overview
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#0d0d0d] sm:text-3xl">
            Workspace overview
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#2b2b2b]">
            A clear view of your assets, active workflows and utilization.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/app/smartmatch"
            className={buttonVariants({
              variant: 'outline',
              size: 'lg',
              className: 'h-10 border-[#2b2b2b]/25 bg-transparent text-[#0d0d0d] hover:bg-[#2b2b2b]/10',
            })}
          >
            <Sparkles className="size-4" aria-hidden="true" />
            SmartMatch
          </Link>
          <Link
            to="/app/assets"
            className={buttonVariants({
              size: 'lg',
              className: 'h-10 bg-[#0d0d0d] text-[#e6e6e6] hover:bg-[#2b2b2b]',
            })}
          >
            <Boxes className="size-4" aria-hidden="true" />
            Manage assets
          </Link>
        </div>
      </section>

      <section className="flex flex-col justify-between gap-3 rounded-xl border border-[#2b2b2b]/20 bg-[#e6e6e6] px-4 py-3 sm:flex-row sm:items-center sm:px-5">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 size-4 shrink-0 text-[#2b2b2b]" aria-hidden="true" />
          <p className="text-xs leading-5 text-[#2b2b2b] sm:text-sm">
            <span className="font-semibold text-[#0d0d0d]">Preview workspace.</span>{' '}
            Dashboard figures and records are illustrative sample data, not live business information.
          </p>
        </div>
        <Link
          to="/app/marketplace"
          className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#0d0d0d] hover:underline"
        >
          Explore marketplace <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </section>

      <KpiSummaryGrid items={DEMO_OVERVIEW_KPIS} />

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-7">
          <AssetUtilizationChart
            seriesByRange={DEMO_UTILIZATION_SERIES}
            categories={DEMO_CATEGORY_UTILIZATION}
          />
        </div>
        <div className="min-w-0 xl:col-span-5">
          <RecentActivityFeed
            items={DEMO_RECENT_ACTIVITY}
            searchQuery={searchQuery}
          />
        </div>
      </section>

      <RecentAssetListings
        listings={DEMO_RECENT_LISTINGS}
        searchQuery={searchQuery}
        onClearSearch={() => setSearchQuery('')}
      />
    </div>
  )
}
