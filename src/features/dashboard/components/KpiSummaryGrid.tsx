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
import type { KpiAccent, OverviewKpi } from '@/features/dashboard/types'
import { cn } from '@/lib/utils'

interface KpiSummaryGridProps {
  items: readonly OverviewKpi[]
}

const KPI_ICONS: Record<OverviewKpi['id'], LucideIcon> = {
  'total-assets': Boxes,
  'available-assets': CheckCircle2,
  'active-rentals': CalendarClock,
  'pending-requests': Clock3,
}

const ACCENT_STYLES: Record<
  KpiAccent,
  { iconWrap: string; trendBadge: string; topBar: string }
> = {
  primary: {
    iconWrap: 'bg-[#1e2f4f]/[0.08] text-[#1e2f4f] border-[#0f1e3a]',
    trendBadge: 'text-primary',
    topBar: 'bg-primary',
  },
  success: {
    iconWrap: 'bg-[#1e2f4f]/[0.08] text-[#1e2f4f] border-[#0f1e3a]',
    trendBadge: 'text-[#1e2f4f]',
    topBar: 'bg-success',
  },
  teal: {
    iconWrap: 'bg-[#1e2f4f]/[0.08] text-[#1e2f4f] border-[#0f1e3a]',
    trendBadge: 'text-teal',
    topBar: 'bg-teal',
  },
  warning: {
    iconWrap: 'bg-white text-[#1e2f4f] border-[#1e2f4f]/[0.16]',
    trendBadge: 'text-[#1e2f4f]',
    topBar: 'bg-warning',
  },
}

/**
 * Responsive 4-card executive KPI grid for fleet scale, availability, rentals, and pending queue.
 */
export function KpiSummaryGrid({ items }: KpiSummaryGridProps) {
  return (
    <section aria-label="Key asset metrics">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item) => {
          const Icon = KPI_ICONS[item.id]
          const style = ACCENT_STYLES[item.accent]

          return (
            <Card
              key={item.id}
              className="relative gap-0 overflow-hidden border border-border bg-card py-0 shadow-xs ring-0 transition-colors hover:border-[#0f1e3a]"
            >
              <div className={cn('h-1 w-full', style.topBar)} aria-hidden="true" />
              <CardContent className="flex flex-1 flex-col justify-between p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      {item.label}
                    </p>
                    <p className="mt-2 text-3xl font-semibold tracking-tight text-foreground tabular-nums">
                      {item.value}
                    </p>
                  </div>
                  <div
                    className={cn(
                      'flex size-10 shrink-0 items-center justify-center rounded-lg border',
                      style.iconWrap,
                    )}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                </div>

                <p className="mt-3 text-xs text-muted-foreground">{item.subtext}</p>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3 text-xs">
                  <span className={cn('truncate font-medium', style.trendBadge)}>
                    {item.trend}
                  </span>
                  <Link
                    to={item.targetPath}
                    className="inline-flex shrink-0 items-center gap-1 font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-primary"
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
