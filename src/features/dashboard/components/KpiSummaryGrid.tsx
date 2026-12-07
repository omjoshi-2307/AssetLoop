import {
  ArrowUpRight,
  Boxes,
  CalendarClock,
  CheckCircle2,
  Clock3,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card, CardContent } from '@/components/ui/card'
import type { OverviewKpi } from '@/features/dashboard/types'

interface KpiSummaryGridProps {
  items: readonly OverviewKpi[]
}

const KPI_ICONS: Record<OverviewKpi['id'], LucideIcon> = {
  'total-assets': Boxes,
  'available-assets': CheckCircle2,
  'active-rentals': CalendarClock,
  'pending-requests': Clock3,
}

/** Compact KPI cards with consistent monochrome hierarchy and clear destinations. */
export function KpiSummaryGrid({ items }: KpiSummaryGridProps) {
  return (
    <section aria-label="Key workspace metrics">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item) => {
          const Icon = KPI_ICONS[item.id]
          const targetPath = item.targetPath.startsWith('/app')
            ? item.targetPath
            : '/app' + item.targetPath

          return (
            <Card
              key={item.id}
              className="h-full border border-[#2b2b2b]/20 bg-[#e6e6e6] py-0 shadow-none transition-colors hover:border-[#2b2b2b]/50"
            >
              <CardContent className="flex h-full flex-col p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-[#2b2b2b]">{item.label}</p>
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#2b2b2b]/[0.08] text-[#0d0d0d]">
                    <Icon className="size-[18px]" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 text-3xl font-semibold tracking-tight text-[#0d0d0d] tabular-nums">
                  {item.value}
                </p>
                <p className="mt-1 min-h-8 text-xs leading-5 text-[#2b2b2b]">
                  {item.subtext}
                </p>
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#2b2b2b]/15 pt-3 text-xs">
                  <span className="truncate font-medium text-[#2b2b2b]">{item.trend}</span>
                  <Link
                    to={targetPath}
                    className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#0d0d0d] hover:underline"
                  >
                    {item.actionLabel}
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </section>
  )
}
