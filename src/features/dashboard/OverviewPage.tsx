import {
  ArrowUpRight,
  Boxes,
  CalendarClock,
  ChartNoAxesCombined,
  ClipboardList,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router-dom'

const workspaceAreas = [
  {
    title: 'Assets',
    description: 'Your organization’s listed equipment and available quantities will appear here.',
    icon: Boxes,
    path: '/app/assets',
  },
  {
    title: 'Requests & bookings',
    description: 'Incoming requirements, owner decisions and confirmed bookings will be shown here.',
    icon: ClipboardList,
    path: '/app/requests',
  },
  {
    title: 'Utilization',
    description: 'Performance insights will be calculated from your actual asset and booking records.',
    icon: ChartNoAxesCombined,
    path: '/app/analytics',
  },
] as const

/** A truthful workspace landing page until authenticated, persisted workflows are connected. */
export function OverviewPage() {
  return (
    <div className="space-y-9">
      <section className="grid gap-6 border-b border-[#2b2b2b]/20 pb-8 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#2b2b2b]">
            AssetLoop / Workspace
          </p>
          <h1 className="mt-3 text-4xl font-semibold leading-[1.02] tracking-[-0.055em] text-[#0d0d0d] sm:text-5xl">
            Your resources,<br className="hidden sm:block" /> in motion.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[#2b2b2b] sm:text-base">
            Manage business assets, respond to requirements and make better use of resources across RENT, SELL and REUSE.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 lg:justify-end">
          <Link to="/app/smartmatch" className="inline-flex h-11 items-center gap-2 rounded-md border border-[#2b2b2b]/25 px-4 text-sm font-semibold text-[#0d0d0d] transition-colors hover:bg-[#2b2b2b]/10">
            <Sparkles className="size-4" aria-hidden="true" />
            SmartMatch
          </Link>
          <Link to="/app/assets" className="inline-flex h-11 items-center gap-2 rounded-md bg-[#0d0d0d] px-4 text-sm font-semibold text-[#e6e6e6] transition-colors hover:bg-[#2b2b2b]">
            <Boxes className="size-4" aria-hidden="true" />
            Asset management
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="border border-[#2b2b2b]/20 bg-[#2b2b2b]/[0.035] px-5 py-7 sm:px-8 sm:py-9" aria-labelledby="connection-status-title">
        <div className="mx-auto max-w-2xl text-center">
          <span className="mx-auto flex size-12 items-center justify-center border border-[#2b2b2b]/20 bg-[#e6e6e6] text-[#0d0d0d]">
            <CalendarClock className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#2b2b2b]">
            Workspace data
          </p>
          <h2 id="connection-status-title" className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-[#0d0d0d] sm:text-3xl">
            Live data is not connected yet.
          </h2>
          <p className="mt-3 text-sm leading-7 text-[#2b2b2b]">
            This workspace currently has no connected asset, request or booking records. Sample data has been removed. Once the backend workflows are connected, this overview will display information from your organization.
          </p>
          <p className="mt-4 text-xs font-medium text-[#2b2b2b]">
            No sample records · No fabricated metrics · No simulated activity
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2b2b2b]">Workspace areas</p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#0d0d0d]">Your operations, in one place</h2>
        </div>
        <div className="grid gap-0 border-y border-[#2b2b2b]/20 md:grid-cols-3">
          {workspaceAreas.map((area, index) => {
            const Icon = area.icon
            return (
              <Link
                key={area.title}
                to={area.path}
                className="group flex min-h-44 flex-col border-b border-[#2b2b2b]/15 px-4 py-5 transition-colors hover:bg-[#2b2b2b]/[0.04] sm:px-6 md:border-b-0 md:border-r md:last:border-r-0"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold tracking-[0.16em] text-[#2b2b2b]">0{index + 1}</span>
                  <Icon className="size-4 text-[#2b2b2b]" aria-hidden="true" />
                </div>
                <h3 className="mt-5 text-base font-semibold text-[#0d0d0d]">{area.title}</h3>
                <p className="mt-2 text-xs leading-6 text-[#2b2b2b]">{area.description}</p>
                <span className="mt-auto inline-flex items-center gap-1 pt-4 text-xs font-semibold text-[#0d0d0d]">
                  View module <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="flex flex-col gap-3 border-t border-[#2b2b2b]/20 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#0d0d0d]">Building a more useful asset lifecycle</p>
          <p className="mt-1 text-xs text-[#2b2b2b]">RENT for temporary access · SELL for capital recovery · REUSE for longer asset life</p>
        </div>
        <Link to="/app/smartmatch" className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-[#2b2b2b]/25 px-4 text-xs font-semibold text-[#0d0d0d] hover:bg-[#2b2b2b]/10">
          Explore SmartMatch <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      </section>
    </div>
  )
}
