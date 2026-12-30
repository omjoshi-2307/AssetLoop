import {
  ArrowRight,
  ArrowUpRight,
  Boxes,
  CalendarClock,
  ChartNoAxesCombined,
  ClipboardList,
  Plus,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Empty, MetricCard, Status } from '@/components/workspace/WorkspacePrimitives'
import { useWorkspaceBackendStatus, useWorkspaceState } from '@/features/workspace/store'
import type { UtilizationPath } from '@/features/workspace/domain'

const utilizationPaths: UtilizationPath[] = ['RENT', 'SELL', 'REUSE']

export function OverviewPage() {
  const state = useWorkspaceState()
  const backendStatus = useWorkspaceBackendStatus()

  const pendingRequests = state.requests.filter((request) => request.status === 'Pending').length
  const reservedUnits = state.bookings
    .filter((booking) => booking.status === 'Upcoming' || booking.status === 'Active')
    .reduce((sum, booking) => sum + booking.quantity, 0)

  const metrics = [
    {
      label: 'Marketplace listings',
      value: state.assets.length,
      description: 'Shared listings and browser records',
      href: '/app/marketplace',
      icon: Boxes,
    },
    {
      label: 'Pending requests',
      value: pendingRequests,
      description: 'Requests saved in this browser',
      href: '/app/requests',
      icon: ClipboardList,
    },
    {
      label: 'Reserved units',
      value: reservedUnits,
      description: 'Upcoming and active local bookings',
      href: '/app/bookings',
      icon: CalendarClock,
    },
    {
      label: 'Saved requirements',
      value: state.requirements.length,
      description: 'Requirements saved in this browser',
      href: '/app/smartmatch',
      icon: ChartNoAxesCombined,
    },
  ] as const

  const pathCounts = utilizationPaths.map((path) => ({
    path,
    count: state.assets.filter((asset) => asset.path === path).length,
  }))
  const recentAssets = [...state.assets]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 4)

  return (
    <div className="space-y-10">
      <section className="grid gap-7 border-b border-border pb-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div className="max-w-3xl">
          <p className="editorial-eyebrow">AssetLoop / Workspace overview</p>
          <h1 className="editorial-display mt-4 text-5xl leading-[0.98] text-foreground sm:text-6xl lg:text-7xl">
            Make idle capacity useful.
          </h1>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
            A clear view of available resources, saved requirements and the operational work happening in this browser.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/app/smartmatch"
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Sparkles className="size-4" aria-hidden="true" />
            Build a requirement
          </Link>
          <Link
            to="/app/assets"
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Plus className="size-4" aria-hidden="true" />
            List an asset
          </Link>
        </div>
      </section>

      {backendStatus === 'error' ? (
        <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-xs leading-6 text-foreground">
          The shared marketplace could not be refreshed. Browser-cached workspace records remain available; check the server-side database configuration before relying on shared inventory.
        </div>
      ) : backendStatus === 'loading' ? (
        <div role="status" className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
          <span className="size-2 animate-pulse rounded-full bg-foreground/60" aria-hidden="true" />
          Connecting to the shared marketplace…
        </div>
      ) : backendStatus === 'ready' ? (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="size-2 rounded-full bg-emerald-700" aria-hidden="true" />
          Shared marketplace connection ready
        </div>
      ) : null}

      <section aria-labelledby="workspace-snapshot">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="editorial-eyebrow">Current workspace</p>
            <h2 id="workspace-snapshot" className="mt-1 text-xl font-semibold tracking-tight text-foreground">
              Your snapshot
            </h2>
          </div>
          <p className="text-[11px] text-muted-foreground">Counts reflect the records currently loaded.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((metric) => (
            <MetricCard key={metric.label} {...metric} />
          ))}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="surface-panel p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="editorial-eyebrow">Supply distribution</p>
              <h2 className="mt-1 text-lg font-semibold tracking-tight text-foreground">Utilization paths</h2>
            </div>
            <Status>{state.assets.length} listings</Status>
          </div>
          <div className="mt-7 space-y-5">
            {pathCounts.map(({ path, count }) => {
              const percentage = state.assets.length ? (count / state.assets.length) * 100 : 0
              return (
                <div key={path}>
                  <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                    <span className="font-semibold text-foreground">{path}</span>
                    <span className="tabular-nums text-muted-foreground">{count}</span>
                  </div>
                  <div
                    className="h-2 overflow-hidden rounded-full bg-secondary"
                    role="progressbar"
                    aria-label={`${path} listing share`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(percentage)}
                  >
                    <div
                      className="h-full rounded-full bg-foreground transition-[width] duration-500"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
          <p className="mt-6 border-t border-border pt-4 text-[11px] leading-5 text-muted-foreground">
            Distribution is calculated from the listings currently loaded—not from historical utilization or completed transactions.
          </p>
        </div>

        <div className="surface-panel p-5 sm:p-6">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="editorial-eyebrow">Marketplace inventory</p>
              <h2 className="mt-1 text-lg font-semibold tracking-tight text-foreground">Recently added resources</h2>
            </div>
            <Link to="/app/marketplace" className="inline-flex items-center gap-1 text-xs font-semibold text-foreground hover:underline">
              Browse all <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          {recentAssets.length === 0 ? (
            <div className="mt-5">
              <Empty
                title="No resources loaded yet"
                detail="When marketplace listings are available, the latest resources will appear here."
              />
            </div>
          ) : (
            <div className="mt-4 divide-y divide-border">
              {recentAssets.map((asset) => (
                <article key={asset.id} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-1 last:pb-1">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-foreground">{asset.title}</h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {asset.category} <span aria-hidden="true">·</span> {asset.location}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <Status>{asset.path}</Status>
                    <span className="text-[10px] text-muted-foreground">
                      {asset.storageScope === 'shared' ? 'Shared listing' : 'Browser record'}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="next-actions">
        <div className="mb-4">
          <p className="editorial-eyebrow">Keep things moving</p>
          <h2 id="next-actions" className="mt-1 text-xl font-semibold tracking-tight text-foreground">Next steps</h2>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {[
            {
              number: '01',
              title: 'Publish available assets',
              description: 'Add equipment, infrastructure or furniture with clear availability and pricing.',
              href: '/app/assets',
              icon: Boxes,
            },
            {
              number: '02',
              title: 'Describe what you need',
              description: 'Create a structured requirement and compare it with matching listings.',
              href: '/app/smartmatch',
              icon: Sparkles,
            },
            {
              number: '03',
              title: 'Review requests and bookings',
              description: 'Use listing access keys to review owner requests and manage confirmed bookings.',
              href: '/app/requests',
              icon: ClipboardList,
            },
          ].map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.number}
                to={item.href}
                className="group rounded-lg border border-border bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/25 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold tracking-[0.16em] text-muted-foreground">{item.number}</span>
                  <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
                </div>
                <h3 className="mt-5 text-sm font-semibold text-foreground">{item.title}</h3>
                <p className="mt-2 min-h-12 text-xs leading-6 text-muted-foreground">{item.description}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-foreground">
                  Open module <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      <p className="border-t border-border pt-5 text-[10px] leading-5 text-muted-foreground">
        Shared marketplace listings load from the database. Requirements, requests and booking details shown here are browser-cached records; the dashboard does not imply organization-level accounts or historical analytics.
      </p>
    </div>
  )
}
