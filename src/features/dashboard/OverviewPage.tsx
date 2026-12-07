import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  CalendarClock,
  CircleHelp,
  Clock3,
  Sparkles,
} from 'lucide-react'
import { Link, useOutletContext } from 'react-router-dom'
import { AssetUtilizationChart } from '@/features/dashboard/components/AssetUtilizationChart'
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

/** Operational overview with an editorial hierarchy rather than a grid of dashboard cards. */
export function OverviewPage() {
  const { searchQuery, setSearchQuery } = useOutletContext<RootOutletContext>()

  return (
    <div className="space-y-9">
      <section className="grid gap-6 border-b border-[#2b2b2b]/20 pb-8 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#2b2b2b]">
            AssetLoop / Operations
          </p>
          <h1 className="mt-3 text-4xl font-semibold leading-[1.02] tracking-[-0.055em] text-[#0d0d0d] sm:text-5xl">
            Your resources,<br className="hidden sm:block" /> in motion.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[#2b2b2b] sm:text-base">
            Monitor asset availability, review active workflows and identify where idle capacity can create value.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 lg:justify-end">
          <Link to="/app/smartmatch" className="inline-flex h-11 items-center gap-2 rounded-md border border-[#2b2b2b]/25 px-4 text-sm font-semibold text-[#0d0d0d] transition-colors hover:bg-[#2b2b2b]/10">
            <Sparkles className="size-4" aria-hidden="true" />
            Open SmartMatch
          </Link>
          <Link to="/app/assets" className="inline-flex h-11 items-center gap-2 rounded-md bg-[#0d0d0d] px-4 text-sm font-semibold text-[#e6e6e6] transition-colors hover:bg-[#2b2b2b]">
            <Boxes className="size-4" aria-hidden="true" />
            Add an asset
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section aria-label="Preview data notice" className="flex flex-col gap-2 border-l-2 border-[#2b2b2b] bg-[#2b2b2b]/[0.06] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-5 text-[#2b2b2b] sm:text-sm">
          <span className="font-semibold text-[#0d0d0d]">Demonstration workspace.</span>{' '}
          Figures and activity below are illustrative sample data, not live business records.
        </p>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#2b2b2b]">
          <CircleHelp className="size-3.5" aria-hidden="true" />
          Preview only
        </span>
      </section>

      <section aria-label="Workspace snapshot" className="grid grid-cols-2 border-y border-[#2b2b2b]/20 md:grid-cols-4">
        {DEMO_OVERVIEW_KPIS.map((item, index) => {
          const icons = [Boxes, ArrowUpRight, CalendarClock, Clock3]
          const Icon = icons[index] ?? Boxes
          const targetPath = item.targetPath.startsWith('/app') ? item.targetPath : '/app' + item.targetPath
          return (
            <Link
              key={item.id}
              to={targetPath}
              className="group min-h-36 border-b border-r border-[#2b2b2b]/15 px-4 py-5 transition-colors hover:bg-[#2b2b2b]/[0.05] sm:px-6 md:border-b-0 md:py-6"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-[#2b2b2b]">{item.label}</p>
                <Icon className="size-4 text-[#2b2b2b]/70" aria-hidden="true" />
              </div>
              <p className="mt-4 text-3xl font-semibold tracking-[-0.04em] tabular-nums text-[#0d0d0d] sm:text-4xl">{item.value}</p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <p className="truncate text-[10px] leading-4 text-[#2b2b2b] sm:text-xs">{item.trend}</p>
                <ArrowUpRight className="size-3.5 shrink-0 text-[#2b2b2b] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
              </div>
            </Link>
          )
        })}
      </section>

      <section className="grid gap-8 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.65fr)]">
        <div className="min-w-0">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2b2b2b]">Performance</p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#0d0d0d]">Utilization overview</h2>
            </div>
            <Link to="/app/analytics" className="inline-flex items-center gap-1 text-xs font-semibold text-[#0d0d0d] hover:underline">
              Full analytics <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
          <AssetUtilizationChart
            seriesByRange={DEMO_UTILIZATION_SERIES}
            categories={DEMO_CATEGORY_UTILIZATION}
          />
        </div>
        <div className="min-w-0">
          <div className="mb-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2b2b2b]">Work queue</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#0d0d0d]">Recent activity</h2>
          </div>
          <RecentActivityFeed items={DEMO_RECENT_ACTIVITY} searchQuery={searchQuery} />
        </div>
      </section>

      <section className="border-t border-[#2b2b2b]/20 pt-7">
        <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2b2b2b]">Inventory</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#0d0d0d]">Recently updated assets</h2>
            <p className="mt-1 text-xs text-[#2b2b2b]">A quick look at assets moving through your workspace.</p>
          </div>
          <Link to="/app/assets" className="inline-flex items-center gap-1 text-xs font-semibold text-[#0d0d0d] hover:underline">
            View inventory <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
        <RecentAssetListings
          listings={DEMO_RECENT_LISTINGS}
          searchQuery={searchQuery}
          onClearSearch={() => setSearchQuery('')}
        />
      </section>

      <section className="flex flex-col gap-4 border-t border-[#2b2b2b]/20 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#0d0d0d]">Have a requirement to fulfil?</p>
          <p className="mt-1 text-xs text-[#2b2b2b]">Describe the resources you need and discover relevant supply.</p>
        </div>
        <Link to="/app/smartmatch" className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#0d0d0d] px-4 text-xs font-semibold text-[#e6e6e6] hover:bg-[#2b2b2b]">
          Start a SmartMatch <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      </section>
    </div>
  )
}
