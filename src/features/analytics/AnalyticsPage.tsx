import { BarChart3, Boxes, CalendarClock, Layers3, PackageCheck, type LucideIcon } from 'lucide-react'
import { PageHeading, Status } from '@/components/workspace/WorkspacePrimitives'
import { useWorkspaceState } from '@/features/workspace/store'
import type { AssetCategory, UtilizationPath } from '@/features/workspace/domain'

const PATHS: UtilizationPath[] = ['RENT', 'SELL', 'REUSE']

function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(value)
}

function BreakdownRow({
  label,
  count,
  total,
}: {
  label: string
  count: number
  total: number
}) {
  const percentage = total > 0 ? Math.round((count / total) * 100) : 0

  return (
    <div className="space-y-2 py-3">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="font-medium text-foreground">{label}</span>
        <span className="shrink-0 tabular-nums text-muted-foreground">
          {formatNumber(count)} <span className="text-muted-foreground/70">· {percentage}%</span>
        </span>
      </div>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-secondary"
        role="img"
        aria-label={`${label}: ${count} of ${total}, ${percentage} percent`}
      >
        <div className="h-full rounded-full bg-foreground/75 transition-[width] duration-300" style={{ width: `${percentage}%` }} />
      </div>
    </div>
  )
}

function Metric({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string
  value: string
  detail: string
  icon: LucideIcon
}) {
  return (
    <article className="surface-panel min-h-36 p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">{label}</p>
        <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
      </div>
      <p className="mt-5 text-3xl font-semibold tracking-[-0.055em] text-foreground tabular-nums">{value}</p>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">{detail}</p>
    </article>
  )
}

export function AnalyticsPage() {
  const state = useWorkspaceState()
  const today = (() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  })()
  const sharedAssets = state.assets.filter((asset) => asset.storageScope === 'shared')
  const localDrafts = state.assets.filter((asset) => asset.storageScope !== 'shared')
  const totalUnits = state.assets.reduce((sum, asset) => sum + asset.quantity, 0)
  const currentAvailableUnits = state.assets.reduce((sum, asset) => {
    const inWindow = asset.availableFrom <= today && asset.availableTo >= today
    const availableToday = asset.storageScope === 'shared'
      ? (asset.availableNowQuantity ?? asset.availableQuantity)
      : asset.availableQuantity
    return sum + (inWindow ? Math.min(asset.quantity, Math.max(0, availableToday)) : 0)
  }, 0)
  const availabilityRate = totalUnits > 0 ? Math.round((currentAvailableUnits / totalUnits) * 100) : 0
  const upcomingListings = state.assets.filter((asset) => asset.availableFrom > today && asset.availableTo >= today).length
  const fullyAllocatedToday = state.assets.filter((asset) =>
    asset.availableFrom <= today && asset.availableTo >= today &&
    (asset.storageScope === 'shared' ? (asset.availableNowQuantity ?? asset.availableQuantity) : asset.availableQuantity) <= 0
  ).length
  const sharedUnits = sharedAssets.reduce((sum, asset) => sum + asset.quantity, 0)
  const localUnits = localDrafts.reduce((sum, asset) => sum + asset.quantity, 0)
  const pathCounts = PATHS.map((path) => ({
    path,
    count: state.assets.filter((asset) => asset.path === path).length,
    units: state.assets.filter((asset) => asset.path === path).reduce((sum, asset) => sum + asset.quantity, 0),
  }))
  const categories = [...new Set(state.assets.map((asset) => asset.category))].sort() as AssetCategory[]
  const categoryCounts = categories.map((category) => ({
    category,
    count: state.assets.filter((asset) => asset.category === category).length,
  }))
  const bookingStatuses = ['Upcoming', 'Active', 'Completed', 'Cancelled'] as const
  const requestStatuses = ['Pending', 'Approved', 'Declined', 'Cancelled'] as const

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow="AssetLoop / Intelligence"
        title="Analytics"
        description="A current snapshot of listed inventory and workflow activity. Every figure is calculated from records available to this workspace; no historical or estimated business metrics are shown."
      />

      <section aria-label="Inventory overview" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Shared listings" value={formatNumber(sharedAssets.length)} detail={`${formatNumber(sharedUnits)} published units`} icon={Boxes} />
        <Metric label="Local drafts" value={formatNumber(localDrafts.length)} detail={`${formatNumber(localUnits)} browser-only units`} icon={Layers3} />
        <Metric label="Available today" value={formatNumber(currentAvailableUnits)} detail="Current-day quantity, not a future projection" icon={PackageCheck} />
        <Metric label="Upcoming listings" value={formatNumber(upcomingListings)} detail={`${fullyAllocatedToday} fully allocated today`} icon={CalendarClock} />
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="surface-panel p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
            <div>
              <p className="editorial-eyebrow">Supply composition</p>
              <h2 className="mt-2 text-lg font-semibold tracking-tight text-foreground">Utilization paths</h2>
              <p className="mt-1 text-xs text-muted-foreground">Listing count by RENT, SELL, and REUSE across shared inventory and local drafts.</p>
            </div>
            <Status>{formatNumber(state.assets.length)} listings</Status>
          </div>
          {state.assets.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No asset listings are available to analyze yet.</p>
          ) : (
            <div className="divide-y divide-border">
              {pathCounts.map(({ path, count }) => (
                <BreakdownRow key={path} label={path} count={count} total={state.assets.length} />
              ))}
            </div>
          )}
        </div>

        <div className="surface-panel p-5 sm:p-6">
          <div className="border-b border-border pb-4">
            <p className="editorial-eyebrow">Inventory profile</p>
            <h2 className="mt-2 text-lg font-semibold tracking-tight text-foreground">By category</h2>
            <p className="mt-1 text-xs text-muted-foreground">Share of loaded listings in each category.</p>
          </div>
          {categoryCounts.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Category distribution appears when listings are available.</p>
          ) : (
            <div className="divide-y divide-border">
              {categoryCounts.map(({ category, count }) => (
                <BreakdownRow key={category} label={category} count={count} total={state.assets.length} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="surface-panel space-y-4 p-5 sm:p-6">
        <div className="border-b border-border pb-4">
          <p className="editorial-eyebrow">Availability snapshot</p>
          <h2 className="mt-2 text-lg font-semibold tracking-tight text-foreground">Current versus future supply</h2>
          <p className="mt-1 text-xs text-muted-foreground">Current-day quantities are calculated separately from future date-range checks.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-border p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Available today</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">{formatNumber(currentAvailableUnits)}</p>
            <p className="mt-1 text-[11px] text-muted-foreground">Across loaded records</p>
          </div>
          <div className="rounded-lg border border-border p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Scheduled to start</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">{formatNumber(upcomingListings)}</p>
            <p className="mt-1 text-[11px] text-muted-foreground">Listing windows begin after today</p>
          </div>
          <div className="rounded-lg border border-border p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Fully allocated today</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">{formatNumber(fullyAllocatedToday)}</p>
            <p className="mt-1 text-[11px] text-muted-foreground">No current-day units available</p>
          </div>
        </div>
        <p className="text-[11px] leading-5 text-muted-foreground">Future availability is not inferred from today’s quantity. Use Marketplace date-range search to retrieve server-calculated availability for a specific future period.</p>
      </section>

      <section className="surface-panel p-5 sm:p-6">
        <div className="flex items-center gap-3 border-b border-border pb-4">
          <CalendarClock className="size-4 text-muted-foreground" aria-hidden="true" />
          <div>
            <p className="editorial-eyebrow">Workflow activity</p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-foreground">Local request and booking records</h2>
          </div>
        </div>
        <div className="grid gap-6 pt-5 md:grid-cols-2">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-foreground">Requests</h3>
              <span className="text-xs tabular-nums text-muted-foreground">{formatNumber(state.requests.length)} total</span>
            </div>
            {requestStatuses.map((status) => {
              const count = state.requests.filter((request) => request.status === status).length
              return (
                <div key={status} className="flex items-center justify-between border-b border-border py-2.5 text-xs last:border-0">
                  <span className="text-muted-foreground">{status}</span>
                  <span className="font-medium tabular-nums text-foreground">{formatNumber(count)}</span>
                </div>
              )
            })}
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-foreground">Bookings</h3>
              <span className="text-xs tabular-nums text-muted-foreground">{formatNumber(state.bookings.length)} total</span>
            </div>
            {bookingStatuses.map((status) => {
              const count = state.bookings.filter((booking) => booking.status === status).length
              return (
                <div key={status} className="flex items-center justify-between border-b border-border py-2.5 text-xs last:border-0">
                  <span className="text-muted-foreground">{status}</span>
                  <span className="font-medium tabular-nums text-foreground">{formatNumber(count)}</span>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      <p className="text-[10px] leading-5 text-muted-foreground">
        Data scope: shared inventory and browser-local drafts are reported separately above. Request and booking summaries are browser-cached workflow records, not organization-wide totals. Historical trends, revenue, savings and environmental impact are not calculated because reliable event history is not yet available.
      </p>
    </div>
  )
}
